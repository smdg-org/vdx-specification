# 1. Package Format

A **package** is the unit of exchange: one file, carrying one vessel profile, that a
consumer can identify, validate and read without out-of-band information. This section
defines the container, the layout of its contents, and the rules that let a package written
against a later version of this specification still be read by an older consumer.

## 1.1 Container format

### 1.1.1 The archive

A VDX package MUST be a ZIP archive as defined by the PKWARE `.ZIP` File Format
Specification, version 6.3.x (see also ISO/IEC 21320-1, a restricted profile of it for
document containers). The file extension MUST be `.vdx`.

ZIP is used because it is ubiquitous, allows a single member to be read without
decompressing the rest, and can also be read as a stream. VDX relies on both access modes:
[§1.1.3](#113-the-manifest-is-the-first-entry) requires the manifest to be reachable first
in either one.

A consumer MUST NOT rely on the `.vdx` extension to establish that a file is a VDX package.
The manifest identifies a package and the format version it claims ([§2](02-manifest.md)).

### 1.1.2 Permitted and prohibited ZIP features

ZIP has many optional features that are not portable across implementations. A conforming
package uses the following subset.

| Feature | Rule |
|---|---|
| Compression method | Entries MUST use **Store** (method 0) or **Deflate** (method 8). All other methods MUST NOT be used. |
| Encryption | Packages MUST NOT be encrypted (neither general-purpose bit 0 nor Strong Encryption, bit 6). Confidentiality is a transport concern. |
| Split / spanned archives | MUST NOT be used. A package is exactly one file. |
| ZIP64 | MAY be used, and SHOULD be used only where the format requires it (sizes ≥ 4 GiB, more than 65 535 entries). |
| Entry name encoding | Entry names MUST be UTF-8, with the language encoding flag (general-purpose bit 11) set on every local file header and central directory record. |
| Data descriptors | Sizes and CRC-32 values SHOULD be written in the local file headers (general-purpose bit 3 not set), so a streaming consumer can skip an entry without decompressing it. The central directory MUST carry the correct sizes and CRC-32 in all cases. |
| Extra fields | MAY be present. The Unicode Path (`0x7075`) and Unicode Comment (`0x6375`) extra fields MUST NOT be used; entry names are already UTF-8. |
| Archive comment | SHOULD be empty. |
| Directory entries | MUST NOT be emitted (see [§1.2.5](#125-directory-entries)). |

These are producer requirements. A consumer is not required to inspect ZIP headers to
detect a violation, and MAY reject a package when it does detect one.

A consumer MUST NOT process an entry it cannot decompress, and MUST NOT treat a failed read
as an absent or empty file. It MUST support ZIP64, and MUST ignore extra fields, the
archive comment, and directory entries.

### 1.1.3 The manifest is the first entry

`manifest.json` MUST be the first entry of the archive, in both orderings the ZIP format
exposes: the first local file entry in physical byte order, and the first record in the
central directory. A producer guarantees this by writing `manifest.json` before any other
entry and by emitting central-directory records in the same order as the local entries.

Discovery then costs one read whether the package is opened as a stream or with random
access.

A consumer MUST reject a package that contains no `manifest.json` entry, or whose first
central directory record is not `manifest.json`. A consumer reading the archive as a stream
MUST reject a package whose first local file entry is not `manifest.json`.

### 1.1.4 Determinism

Producers SHOULD write packages deterministically, so that identical inputs give a
byte-identical archive that can be compared and cached by hash. A deterministic producer:

- writes `manifest.json` first, then the remaining entries sorted by entry name compared as
  UTF-8 byte sequences;
- uses a fixed modification timestamp for every entry;
- uses one fixed compression method and level for all entries;
- writes no extra fields beyond those the format requires, and no archive comment.

A package that is not reproducible is still valid; a consumer MUST NOT reject a package for
being non-deterministic.

## 1.2 Folder and file structure

### 1.2.1 Reserved names and required files

The following top-level names are **reserved**. A producer MUST NOT use them for anything
other than the meaning defined here.

| Top-level name | Contents | Required |
|---|---|---|
| `manifest.json` | The package manifest ([§2](02-manifest.md)). | Yes |
| `release-notes.md` | Human-readable notes on this revision (role `release-notes`). | No |
| `vessel/` | The vessel description documents. | No |
| `media/` | Photographs, diagrams and other media describing the vessel. | No |
| `extensions/` | Producer-defined content that this specification does not model ([§1.3.4](#134-the-extensions-folder)). | No |

`manifest.json` is the only file required by name. The manifest's `files` inventory MUST
list at least one entry ([§2.5](02-manifest.md#25-file-inventory)), so a package carries
at least one other file, but the vessel arrangement is optional: a package may, for
example, carry only media or release notes. A package SHOULD carry at least one document
under `vessel/`.

`manifest.json` and every other JSON document this specification defines MUST be encoded in
UTF-8 without a byte-order mark. RFC 8259 [§8.1](https://www.rfc-editor.org/rfc/rfc8259#section-8.1)
only forbids adding one and lets parsers ignore it; here its presence makes the document
invalid ([§5.3](05-conformance.md#53-validation)).

### 1.2.2 Roles and paths

The `role` of a file ([§2.5](02-manifest.md#25-file-inventory)) states what the file is;
its `path` states where it lives.

| Role | Path | Binding |
|---|---|---|
| `vessel-arrangement` | `vessel/arrangement.json` | MUST |
| `release-notes` | `release-notes.md` | RECOMMENDED |
| `media-photo`, `media-diagram` | anywhere under `media/` | SHOULD |
| `extension` | anywhere under `extensions/` | SHOULD |

Vessel documents have fixed paths so that they are findable without parsing the manifest.
A package MUST NOT contain more than one file with role `vessel-arrangement`.

The other roles may hold any number of files, so the manifest is the authority: a consumer
MUST locate those files by their `path` and MUST NOT infer a file's role from its path.

A producer MUST NOT place a file under `vessel/` unless this specification defines that
file; the folder is reserved for documents added by later versions. Producer-defined
content belongs under `extensions/`.

### 1.2.3 Path constraints

Every entry name in the archive — equivalently, every `files[].path` in the manifest — MUST
satisfy all of the following. The `files[].path` pattern in
[`manifest.schema.json`](../schema/manifest.schema.json) enforces every MUST below; the
normative statement is here, and it applies to archive entry names, which no schema sees.

- **Relative.** MUST NOT begin with `/` and MUST NOT contain a drive letter or other
  absolute-path prefix.
- **Forward-slash separated.** `/` is the only path separator; a backslash (`\`) MUST NOT
  appear in an entry name at all.
- **No traversal or self-reference.** A path segment MUST NOT be `.` or `..`.
- **No empty segments.** The name MUST NOT be empty, contain `//`, or end with `/`.
- **No control characters.** Code points U+0000–U+001F and U+007F MUST NOT appear.
- **Normalised.** Names SHOULD be in Unicode Normalization Form C (NFC).

Names SHOULD be restricted to ASCII letters, digits, `.`, `-`, `_` and `/`, and SHOULD
avoid characters that are reserved on common filesystems (`:`, `*`, `?`, `"`, `<`, `>`,
`|`) and the Windows reserved device names (`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`,
`LPT1`–`LPT9`).

A consumer that extracts a package to a filesystem MUST verify each entry name against the
constraints above and MUST NOT write outside its extraction root.

### 1.2.4 Case sensitivity and duplicates

Entry names are **case-sensitive**. Consumers MUST compare entry names, and match manifest
`path` values against them, byte-for-byte after UTF-8 decoding.

A package MUST NOT contain two entries whose names are identical, or whose names differ
only by case or by Unicode normalisation — such entries collide when the package is
extracted on a case-insensitive filesystem. A consumer MUST reject a package in which it
observes such a pair.

### 1.2.5 Directory entries

A producer MUST NOT emit directory entries (zero-length entries whose name ends in `/`).
Folders are implied by the entry names of the files they contain.

A consumer MUST ignore any directory entry it encounters, and MUST NOT treat it as an
undeclared file under
[§1.2.6](#126-correspondence-between-the-archive-and-the-inventory).

### 1.2.6 Correspondence between the archive and the inventory

The manifest's `files` array and the archive contents MUST describe the same set of files:

- Every archive entry other than `manifest.json` MUST appear exactly once in `files`, with
  a `path` equal to its entry name.
- Every `files[].path` MUST resolve to an entry present in the archive.
- `manifest.json` MUST NOT appear in `files`; it cannot carry its own hash.

A consumer MUST reject a package in which a declared file is missing or an undeclared entry
is present. An undeclared entry is not a forward-compatible extension: no `sha256` covers
it. New content is added to a package by adding it to `files`, which is what makes it
visible to [§1.3](#13-forward-compatibility).

## 1.3 Forward compatibility

These rules apply within a major version. A consumer MUST reject a package whose major
`format_version` it does not support ([§4](04-versioning.md)).

### 1.3.1 Unknown files and folders MUST be ignored

A consumer MUST ignore any file it does not recognise — one with a `role` added in a higher
minor version ([§1.3.3](#133-unknown-role-values)), an unknown folder, or a known file it
chooses not to process — and MUST NOT reject the package because of it. Ignoring means:
do not fail, do not report the package as invalid, and preserve the file if the package is
re-emitted.

An ignored file MUST still be declared in the manifest
([§1.2.6](#126-correspondence-between-the-archive-and-the-inventory)).

### 1.3.2 Unknown files are tolerated; unknown manifest members are not

An unknown **file** is ignored; an unknown **member** in the manifest is rejected
([§2.6](02-manifest.md#26-format-version)). The two are not in conflict: the manifest is
validated against the schema version the package declares in `format_version`, and that
schema is closed, so an unrecognised member is a typo or corruption. The set of files is
open by design, constrained only by the reserved names in
[§1.2.1](#121-reserved-names-and-required-files).

Forward compatibility across minor versions is handled by validating against the declared
minor's schema, not by loosening the schema.

### 1.3.3 Unknown `role` values

`role` is a closed enumeration within a given version of the manifest schema, and later
minor versions may add to it.

- A manifest declaring `format_version` 1.n that carries a `role` not defined in 1.n is
  invalid, and a consumer validating against the 1.n schema MUST reject it.
- A consumer built for 1.n that is handed a package declaring 1.m (m > n) SHOULD validate
  against the 1.m schema, MUST NOT validate against the 1.n schema, and MUST ignore any
  file whose `role` it does not recognise
  ([§1.3.1](#131-unknown-files-and-folders-must-be-ignored)).

A producer MUST NOT invent `role` values. Producer-defined content uses the `extension`
role.

### 1.3.4 The `extensions/` folder

`extensions/` holds content this specification does not model: vendor-specific or
application-specific data carried alongside the vessel profile.

- Files under `extensions/` MUST be declared in the manifest with role `extension`.
- Producers SHOULD namespace their content within the folder (for example
  `extensions/EXMPL/stability-notes.json`) so that two producers' extensions cannot
  collide.
- Consumers MUST NOT depend on any file under `extensions/`.
- This specification will never define a file under `extensions/`, so content placed there
  cannot be invalidated by a later VDX version.
