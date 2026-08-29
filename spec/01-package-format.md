# 1. Package Format

A **package** is the unit of exchange defined by this specification: one file, carrying one
vessel profile, that a consumer can identify, validate and read without out-of-band
information. This section defines the container that file uses, the layout of its contents,
and the rules that let a package written against a later version of this specification
still be read by an older consumer.

The rules here are deliberately narrow. A package is produced once and read by many
independent implementations, so every degree of freedom left in the container is a
compatibility risk paid for by every consumer. Where a choice exists, this section takes it
away.

## 1.1 Container format

### 1.1.1 The archive

A VDX package MUST be a ZIP archive as defined by the PKWARE `.ZIP` File Format
Specification, version 6.3.x (equivalently, ISO/IEC 21320-1 document containers). The file
extension MUST be `.vdx`.

ZIP was chosen because it is the only archive format that is simultaneously ubiquitous
(every mainstream language has a reader in its standard library or an established package),
**random-access** (the central directory allows a single member to be located and read
without decompressing the rest), and **streamable** (local file entries can be read in
physical order from a stream). VDX depends on both access modes: §1.1.3 requires the
manifest to be readable first in either one.

A consumer MUST NOT rely on the `.vdx` extension to establish that a file is a VDX package;
the manifest ([§2](02-manifest.md)) is what identifies a package and the format version it
claims.

> The registration of a media type (`application/vnd.smdg.vdx+zip` or similar) is an open
> question and is not settled by this specification. How a package is transported is out of
> scope ([§0.2](00-introduction.md#02-scope)).

### 1.1.2 Permitted and prohibited ZIP features

ZIP is a large format with many optional features, most of which are not portable across
implementations. A conforming package uses the following subset.

| Feature | Rule |
|---|---|
| Compression method | Entries MUST use either **Store** (method 0) or **Deflate** (method 8). All other methods (BZIP2, LZMA, XZ, Zstandard, …) MUST NOT be used. |
| Encryption | Packages MUST NOT be encrypted. Neither traditional PKWARE encryption (general-purpose bit 0) nor Strong Encryption (bit 6) is permitted. Confidentiality is a transport concern. |
| Split / spanned archives | MUST NOT be used. A package is exactly one file. |
| ZIP64 | MAY be used. Producers SHOULD emit ZIP64 records only where the format requires them (sizes ≥ 4 GiB, more than 65 535 entries); consumers MUST support ZIP64. |
| Entry name encoding | Entry names MUST be encoded as UTF-8, and the language encoding flag (general-purpose bit 11) MUST be set on every local file header and central directory record. |
| Data descriptors | Producers SHOULD write correct compressed and uncompressed sizes and CRC-32 values in the local file headers (that is, SHOULD NOT set general-purpose bit 3), so that a streaming consumer can skip an entry without decompressing it. Where a data descriptor is used, the central directory MUST still carry the correct sizes and CRC-32. |
| Extra fields | MAY be present. Consumers MUST ignore extra fields they do not recognise, and MUST honour the ZIP64 extended information extra field. The Unicode Path (`0x7075`) and Unicode Comment (`0x6375`) extra fields MUST NOT be emitted and MUST be ignored: entry names are already UTF-8 (see the row above), so the header name is the only name, and a second, potentially conflicting source of it would make entry identity ambiguous. |
| Archive comment | SHOULD be empty. Consumers MUST ignore it. |
| Directory entries | Producers MUST NOT emit them; consumers MUST ignore them rather than reject the package (see [§1.2.5](#125-directory-entries)). |

A consumer MUST reject a package that uses a prohibited feature, with one exception: a
directory entry is ignored rather than rejected, because ignoring it loses no information
and costs nothing to recover from. Every other prohibited feature is fatal. Rejecting is
preferable to best-effort recovery there: an encrypted or LZMA-compressed member cannot be
hashed against its declared `sha256`, so the package cannot be validated at all.

### 1.1.3 The manifest is the first entry

`manifest.json` MUST be the first entry of the archive, in both orderings the ZIP format
exposes:

1. the **first local file entry** in physical byte order, and
2. the **first record in the central directory**.

A producer guarantees this by writing `manifest.json` before any other entry and by
emitting central-directory records in the same order as the local entries.

The rule exists so that discovery costs one read regardless of how a consumer opens the
package. A consumer reading a stream (an HTTP response body, a pipe) reaches the manifest
after the first local file header and can decide whether to continue before any vessel data
arrives. A consumer with random access reads the central directory and finds the manifest
in its first record. Without the rule, one of those two consumers would have to buffer or
scan the whole archive to answer "which vessel is this, and can I read this version?".

A consumer MUST reject a package whose first central directory record is not
`manifest.json`, and MUST reject a package that contains no `manifest.json` entry. A
consumer that reads the archive as a stream MUST reject a package whose first local file
entry is not `manifest.json`. A consumer with random access MAY additionally verify the
physical ordering; it is not required to, because it does not depend on it.

### 1.1.4 Determinism

Producers SHOULD write packages **deterministically**: given identical inputs, the
byte-for-byte identical archive. This makes packages comparable and cacheable by hash, and
lets a repository or CI system verify that a committed package matches its sources.

A deterministic producer:

- writes `manifest.json` first, then the remaining entries sorted by their entry name
  compared as byte sequences (UTF-8, code-unit order);
- uses a fixed modification timestamp for every entry rather than the current time or the
  source file's mtime;
- uses one fixed compression method and level for all entries;
- writes no extra fields beyond those the format requires, and no archive comment.

Determinism is a `SHOULD`, not a `MUST`: a package that is well-formed but not reproducible
is still valid, and a consumer MUST NOT reject a package for being non-deterministic. Two
packages that differ only in these respects carry the same vessel profile.

## 1.2 Folder and file structure

### 1.2.1 Reserved names and required files

The following top-level names are **reserved** by this specification. A producer MUST NOT
use them for anything other than the meaning defined here.

| Top-level name | Contents | Required |
|---|---|---|
| `manifest.json` | The package manifest ([§2](02-manifest.md)). | Yes |
| `vessel/` | The vessel description documents. | No |
| `media/` | Photographs, diagrams and other media describing the vessel. | No |
| `extensions/` | Producer-defined content that this specification does not model ([§1.3.4](#134-the-extensions-folder)). | No |

`manifest.json` is the **only** required file. Every other file is optional, including the
vessel documents: a producer may publish hydrostatics without an arrangement, or an
arrangement without hydrostatics, and each is a conforming package.

A package SHOULD carry at least one document under `vessel/` — a package with neither an
arrangement nor hydrostatics describes no vessel — but this specification does not require
one. The requirement is deliberately left off: making a document mandatory later is an
additive constraint a producer can meet, whereas removing one is a breaking change that
would cost a major version, so the conservative choice is to require the minimum now.

### 1.2.2 Roles and paths

The `role` of a file ([§2.5](02-manifest.md#25-file-inventory)) states what the file *is*;
its `path` states where it lives. The binding between the two is fixed for the two vessel
documents and advisory for everything else:

| Role | Path | Binding |
|---|---|---|
| `vessel-arrangement` | `vessel/arrangement.json` | MUST |
| `vessel-hydrostatics` | `vessel/hydrostatics.json` | MUST |
| `release-notes` | `release-notes.md` | RECOMMENDED |
| `media-photo`, `media-diagram` | anywhere under `media/` | SHOULD |
| `extension` | anywhere under `extensions/` | SHOULD |

The two vessel documents are pinned because they are the payload consumers look for, and a
fixed path makes them findable by a tool that has not parsed the manifest — a person with an
unzip command, a diff, a smoke test. Both are optional
([§1.2.1](#121-reserved-names-and-required-files)), but a package MUST NOT contain more than
one file with role `vessel-arrangement`, nor more than one with role `vessel-hydrostatics`.

The remaining roles are not pinned because they are open-ended: a package may carry any
number of photographs and any number of extension files, and inventing a naming scheme for
them here would constrain producers without helping consumers. For those files the manifest
is the authority, and a consumer MUST locate them by their `path` rather than by guessing a
conventional location.

Regardless of role, a producer MUST NOT place a file under `vessel/` unless this
specification defines that file, and a consumer MUST NOT infer a file's role from its path.
The `vessel/` folder is reserved so that a later version of this specification can add a
document there without colliding with producer-defined content; `extensions/` exists
precisely so that producers never need to.

### 1.2.3 Path constraints

Every entry name in the archive — equivalently, every `files[].path` in the manifest — MUST
satisfy all of the following. These constraints are partly enforced by the
`files[].path` pattern in [`manifest.schema.json`](../schema/manifest.schema.json); the
normative statement is here, and it applies to archive entry names too, which no schema
sees.

- **Relative.** MUST NOT begin with `/` and MUST NOT contain a drive letter or any other
  absolute-path prefix.
- **Forward-slash separated.** `/` is the only path separator. A backslash (`\`) MUST NOT
  appear in an entry name, in any role — not as a separator and not as part of a name.
- **No traversal or self-reference.** No path segment may be `.` or `..`.
- **No empty segments.** The name MUST NOT be empty, MUST NOT contain `//`, and MUST NOT
  end with `/` (see [§1.2.5](#125-directory-entries)).
- **No control characters.** Code points U+0000–U+001F and U+007F MUST NOT appear.
- **Normalised.** Names SHOULD be in Unicode Normalization Form C (NFC).

In addition, entry names SHOULD be restricted to a portable subset — ASCII letters, digits,
`.`, `-`, `_` and `/` — and SHOULD avoid characters that are illegal or reserved on common
filesystems (`:`, `*`, `?`, `"`, `<`, `>`, `|`) as well as the Windows reserved device names
(`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`, `LPT1`–`LPT9`). A consumer that extracts a
package to a filesystem MUST NOT trust entry names: it MUST verify each name against the
constraints above and MUST NOT write outside its chosen extraction root, whatever the
archive claims.

### 1.2.4 Case sensitivity and duplicates

Entry names are **case-sensitive**: `vessel/arrangement.json` and
`Vessel/Arrangement.json` are different names, and only the first is the canonical
arrangement path. Consumers MUST compare entry names, and match manifest `path` values
against them, as case-sensitive byte-for-byte comparisons after UTF-8 decoding.

A package MUST NOT contain two entries whose names are identical, and MUST NOT contain two
entries whose names differ only by case or by Unicode normalisation. A consumer MUST reject
a package that does. The stricter rule follows from where packages end up: on a
case-insensitive filesystem, two such entries collide on extraction and one silently
overwrites the other, which is exactly the situation an integrity-checked format must not
allow.

### 1.2.5 Directory entries

A producer MUST NOT emit directory entries (zero-length entries whose name ends in `/`).
Folders in a package are implied by the entry names of the files they contain; a directory
entry carries no information, is not a file, and cannot be listed in the manifest
inventory.

For robustness against producers that do not follow this rule, a consumer MUST ignore any
directory entry it encounters, and MUST NOT treat it as an undeclared file under
[§1.2.6](#126-correspondence-between-the-archive-and-the-inventory).

### 1.2.6 Correspondence between the archive and the inventory

The manifest's `files` array and the archive contents MUST describe exactly the same set of
files:

- Every archive entry other than `manifest.json` MUST appear exactly once in `files`, with
  a `path` equal to its entry name.
- Every `files[].path` MUST resolve to an entry that is present in the archive.
- `manifest.json` MUST NOT appear in `files` (it cannot carry its own hash).

A consumer MUST reject a package in which a declared file is missing, and MUST reject a
package that contains an undeclared entry. An undeclared entry is not a forward-compatible
extension — it is content that no `sha256` covers, so accepting it would mean accepting
unverifiable data into a format whose whole point is that its contents are checkable. A
producer adding new content to a package always adds a `files` entry for it; that is what
makes the file visible to [§1.3](#13-forward-compatibility).

## 1.3 Forward compatibility

VDX packages will outlive the consumers that read them, and a consumer built against
version 1.0 will be handed packages built against 1.3. The rules below define what such a
consumer must tolerate. They apply within a major version; a consumer MUST reject a package
whose major `format_version` it does not support ([§4](04-versioning.md)).

### 1.3.1 Unknown files and folders MUST be ignored

A consumer MUST ignore any file it does not recognise, and MUST NOT reject a package
because it contains one. This covers a file whose `role` it does not know, a file in a
folder it does not know, and a file it knows the role of but chooses not to process.
"Ignore" means: do not fail, do not warn as if the package were invalid, and preserve the
file if the package is being re-emitted.

Ignoring an unknown file does not relax [§1.2.6](#126-correspondence-between-the-archive-and-the-inventory):
the file must still be declared in the manifest. A consumer SHOULD still verify its
`sha256`, since integrity checking requires no understanding of the contents.

### 1.3.2 Unknown files are tolerated; unknown manifest members are not

These two rules read as contradictory and are not:

| | Rule | Why |
|---|---|---|
| An unknown **file** in the package | Ignored ([§1.3.1](#131-unknown-files-and-folders-must-be-ignored)) | The set of files is open by design. A file is a self-contained unit described by its inventory entry; not understanding it costs the consumer nothing. |
| An unknown **member** in the manifest | Rejected ([§2.6](02-manifest.md#26-format-version)) | The manifest is validated against **one specific schema version — the one the package declares in `format_version`** — and that schema is closed. Relative to that version, an unrecognised member is a typo or corruption, not an extension. |

The distinction is which document defines the vocabulary. Manifest members are defined by
the schema the package itself names, so anything outside that set is an error in the
package. Files are defined by the producer, within a folder layout that reserves only the
names in [§1.2.1](#121-reserved-names-and-required-files), so anything outside the set a
given consumer knows is simply content for someone else.

Forward compatibility across minor versions is therefore handled by validating against the
declared minor's schema, not by loosening the schema — see
[§2.6](02-manifest.md#26-format-version).

### 1.3.3 Unknown `role` values

`role` is a closed enumeration in a given version of the manifest schema, and later minor
versions may add to it. The two rules follow from that:

- A manifest declaring `format_version` **1.n** that carries a `role` value not defined in
  1.n is invalid, and a consumer validating against the 1.n schema MUST reject it.
- A consumer built for 1.n that is handed a package declaring 1.m (m > n) validates against
  the 1.m schema, and MUST ignore, per
  [§1.3.1](#131-unknown-files-and-folders-must-be-ignored), any file whose `role` it does
  not recognise.

A producer MUST NOT invent `role` values. Producer-defined content uses the `extension`
role.

### 1.3.4 The `extensions/` folder

`extensions/` is the sanctioned place for content this specification does not model:
vendor-specific data, application-specific data, anything a producer needs to carry
alongside the vessel profile.

- Files under `extensions/` MUST be declared in the manifest like any other file, with role
  `extension`.
- Producers SHOULD namespace their content within the folder (for example
  `extensions/EXMPL/stability-notes.json`), so that two producers' extensions cannot
  collide in a package assembled from more than one source.
- Consumers MUST NOT depend on any file under `extensions/`, and MUST behave correctly when
  the folder is absent — which it usually will be.
- This specification will never define a file under `extensions/`. That is the guarantee
  that makes the folder safe to use: content placed there can never be invalidated by a
  later VDX version, which is precisely why producer-defined content does not belong under
  `vessel/`, `media/` or the package root.
