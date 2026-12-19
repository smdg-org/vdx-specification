# 5. Conformance

Conformance is what makes VDX an exchange format rather than a convention: it is the
promise a producer makes about what it emits, and the promise a consumer makes about what
it will accept. This section states both promises, and defines what it means for a package
to be **valid**.

This section collects obligations; it does not create a second, weaker set of them. Every
**MUST** elsewhere in this specification is equally normative, and a package that violates
one is non-conforming whether or not [§5.3](#53-validation) restates it. What §5 adds is a
single place to look: the requirements a producer is accountable for, the behaviour a
consumer may rely on, and an ordered, checkable definition of validity.

Conformance is defined against this specification and the schemas in
[`../schema/`](../schema/), never against an implementation
([§0.1](00-introduction.md#01-purpose)). The canonical examples that illustrate these
requirements live under [`../examples/`](../examples/). Executable test vectors, where
they are published, test the requirements defined here and carry no authority of their
own.

## 5.1 Producer conformance

A **conforming producer** emits packages that satisfy every requirement in this section.
The producer is the party accountable for a package's contents
([§0.3](00-introduction.md#03-terminology)); no later party can restore a guarantee the
producer did not provide.

### 5.1.1 Schema validity

A conforming producer MUST emit a package in which:

- `manifest.json` validates against the manifest schema for the `format_version` the
  manifest itself declares; and
- every payload file validates against the schema implied by its `role`, for that same
  `format_version`, where this specification defines one.

The declared `format_version` MUST be a version this specification has published. A
producer MUST NOT emit a `format_version` it does not implement in full — declaring a
version is a claim to satisfy all of that version's requirements, not merely those the
producer's own data happens to exercise.

### 5.1.2 Constraints the schemas cannot express

JSON Schema validates one document; it cannot see the archive around it, nor a second
document, nor a rule about the relationship between two fields it cannot compare. The
constraints below are therefore normative prose, and a producer MUST satisfy all of them.
A package that violates one is non-conforming even though every schema passes.

| Where | Constraint |
|---|---|
| [§0.5](00-introduction.md#05-naming-conventions) | Field names are emitted with exactly the casing the schema defines. |
| [§1.1.1](01-package-format.md#111-the-archive) | The package is a ZIP archive with the file extension `.vdx`. |
| [§1.1.2](01-package-format.md#112-permitted-and-prohibited-zip-features) | The ZIP feature subset: Store or Deflate only, no encryption, no split archives, UTF-8 entry names with the language encoding flag set, no Unicode Path/Comment extra fields. |
| [§1.1.3](01-package-format.md#113-the-manifest-is-the-first-entry) | `manifest.json` is the first entry in both the local entry order and the central directory. |
| [§1.2.1](01-package-format.md#121-reserved-names-and-required-files), [§1.2.2](01-package-format.md#122-roles-and-paths) | Reserved top-level names are used only as defined; the fixed `role` → `path` bindings hold; at most one `vessel-arrangement` file; no producer-defined file under `vessel/`; no invented `role` values. |
| [§1.2.1](01-package-format.md#121-reserved-names-and-required-files) | `manifest.json` and every other JSON document this specification defines are encoded in UTF-8 without a byte-order mark. |
| [§1.2.3](01-package-format.md#123-path-constraints) | Entry-name constraints, which apply to archive entry names that no schema sees. |
| [§1.2.4](01-package-format.md#124-case-sensitivity-and-duplicates) | No two entries whose names are identical or differ only by case or Unicode normalisation. |
| [§1.2.5](01-package-format.md#125-directory-entries) | No directory entries. |
| [§1.2.6](01-package-format.md#126-correspondence-between-the-archive-and-the-inventory) | The archive contents and the manifest `files` inventory describe the same set of files. |
| [§1.3.4](01-package-format.md#134-the-extensions-folder) | Every file under `extensions/` is declared with role `extension`. |
| [§2.5](02-manifest.md#25-file-inventory) | Every declared `sha256` matches the bytes of the file it describes. |
| [§3.3.1](03-arrangement.md#331-container-stack) | Container stack validation rules 1–6, 8 and 12. |
| [§3.3.2](03-arrangement.md#332-hatch-cover) | Hatch cover validation rules 1 and 2. |
| [§3.3.3](03-arrangement.md#333-hatch-cover-dependency) | Hatch cover dependency validation rules 1–5. |
| [§4.2](04-versioning.md#42-vessel-description-version) | The same `(producer, vessel_ref, version)` triple is never issued for two packages whose file contents differ. |

The table is a cross-reference, not a restatement: where it summarises, the cited section
is the normative text.

### 5.1.3 Before publishing

A producer SHOULD validate a package against [§5.3](#53-validation) before publishing it.
Consumers are permitted, but not required, to detect most of the violations in
[§5.1.2](#512-constraints-the-schemas-cannot-express) ([§5.2.5](#525-prose-only-rules)), so
a producer that does not check cannot assume its consumers will.

A producer MUST NOT emit a package it knows to be invalid. Where data is unavailable, the
correct expression is absence or `null` — "not available" is representable
([§5.2.4](#524-absent-and-null)) — not a placeholder, a zero, or a guess.

## 5.2 Consumer conformance

A **conforming consumer** satisfies the requirements below. They exist so that a producer
can predict what happens to a package it emits: that a package will not be silently
misread, and that adding data a consumer does not yet understand will not break it.

A consumer is never obliged to *use* everything a package carries. It is obliged not to
misinterpret what it reads, and not to reject a package for carrying more than it needs.

### 5.2.1 Version handling

- A consumer MUST reject a package whose major `format_version` it does not support
  ([§2.6](02-manifest.md#26-format-version), [§4](04-versioning.md)). A major version is
  by definition not backward compatible, so any other behaviour is a guess.
- A consumer handed a *higher minor* version of a major version it supports SHOULD process
  the package, validating the manifest against that minor's schema, and MUST NOT validate
  it against an older minor's schema.
- A consumer MUST reject a manifest that fails validation against the schema for the
  `format_version` the manifest declares, including one carrying an unknown top-level
  member ([§2.1](02-manifest.md#21-top-level-structure)).

### 5.2.2 Ignoring what it does not recognise

The manifest's vocabulary is closed and the set of files is open, so the two are treated
differently ([§1.3.2](01-package-format.md#132-unknown-files-are-tolerated-unknown-manifest-members-are-not)).

- A consumer MUST ignore any file it does not recognise — one with a `role` added in a
  higher minor version ([§1.3.3](01-package-format.md#133-unknown-role-values)), an unknown
  folder, or a known file it chooses not to process — and MUST NOT reject the package
  because of it ([§1.3.1](01-package-format.md#131-unknown-files-and-folders-must-be-ignored)).
- A consumer MUST ignore optional members it does not recognise in a document validated
  against a *higher minor* schema than it was built for, and MUST NOT reject the package
  because of them.
- **Unknown values of a closed enumeration** follow the same split. Within the minor
  version a consumer validates against, an unrecognised value is a schema failure and the
  consumer MUST reject the document. In a higher minor version, an unrecognised value is a
  vocabulary item added after the consumer was built: the consumer MUST NOT reject the
  package, MUST NOT map the value onto a value it does know, and MUST treat the data the
  value governs as not understood — ignoring that data where it is optional, and declining
  to act on it where acting would require knowing what the value means.
- A consumer MUST ignore `$comment` wherever it appears
  ([§3.2.2](03-arrangement.md#322-annotations)).

Ignoring means: do not fail, do not report the package as invalid, and preserve the
ignored content if the package is re-emitted.

### 5.2.3 Opaque values

Several values in a package are deliberately meaningless to anyone but their issuer. A
consumer MUST NOT parse them, derive information from them, or reconstruct one from other
data:

- domain object identifiers — a container stack `id`, a hatch cover `id`
  ([§3.3.1](03-arrangement.md#331-container-stack),
  [§3.3.2](03-arrangement.md#332-hatch-cover));
- `provenance.vessel_ref` and `provenance.version`
  ([§2.4](02-manifest.md#24-provenance));
- every key and value under `identifiers.custom`
  ([§2.2](02-manifest.md#22-vessel-identifiers)).

A stack's position comes from its `iso_bay`, `iso_row` and tier fields, never from its
`id`. Identifiers are compared as case-sensitive literal strings. A consumer MUST NOT use
a hatch cover's `name` to identify or match a cover
([§3.3.2](03-arrangement.md#332-hatch-cover)).

`provenance.version` is comparable only within a single `(producer, vessel_ref)` pair: a
consumer MUST treat the `(producer, vessel_ref, version)` triple as the revision identity
and MUST NOT compare `version` across producers or across `vessel_ref` values
([§2.4](02-manifest.md#24-provenance), [§4.2](04-versioning.md#42-vessel-description-version)).

### 5.2.4 Absent and `null`

A consumer MUST treat an absent or `null` value as **not available**, and MUST NOT
substitute a default, a zero, or a value carried by a different object. A stability or
lashing calculation performed on an invented number is wrong in a way that is invisible to
the party relying on it, which is why this is a MUST and not a SHOULD.

Two exceptions are stated elsewhere in this specification: absence of `mix_stow_allowed`
means `false`, because mixing is opt-in; and a loadable type's absent shared property
takes the stack's value (for `reefer`, clipped to its tier range and filtered by end;
[§3.3.1](03-arrangement.md#331-container-stack)).

`null` is permitted only on the members marked nullable. On a loadable type, absence takes
the stack's value and `null` replaces it.

Absence and `null` are distinct from an empty array. Where the specification gives an
empty array a meaning — `reefer`, `hatch_covers_above`, `hatch_covers_below` and
`dependencies` — it is a positive statement that there is none, and a consumer MUST NOT
read it as "not available".

A consumer MUST NOT depend on any file under `extensions/`
([§1.3.4](01-package-format.md#134-the-extensions-folder)), and MUST NOT rely on the
`.vdx` file extension to establish that a file is a VDX package
([§1.1.1](01-package-format.md#111-the-archive)).

### 5.2.5 Prose-only rules

The constraints in [§5.1.2](#512-constraints-the-schemas-cannot-express) bind producers
absolutely. For consumers the global position is:

- A consumer **MAY** check any of them. Checking is optional because the cost is not
  uniform — verifying every `sha256` means decompressing the whole archive, and checking
  the hatch cover dependency graph for cycles is work a consumer that ignores hatch covers
  has no reason to do.
- A consumer that **relies** on a rule SHOULD check it. A consumer that computes the
  transitive closure of hatch cover dependencies, for example, depends on the relation
  being acyclic, and is the party best placed to detect that it is not.
- A consumer that detects a violation MUST NOT silently repair it. It MUST either reject
  the package or ignore the affected data, and SHOULD report what it found. Repairing
  produces a second, divergent version of the vessel with no record of the divergence.
- Not checking a rule is not licence to assume it holds. Where a consumer's behaviour
  would be unsafe if a rule were violated, it MUST check the rule or MUST NOT perform that
  behaviour.

Two checks are singled out because the failure they detect is a corrupt or tampered
package rather than an authoring mistake: a consumer SHOULD verify each file against its
declared `sha256` ([§2.5](02-manifest.md#25-file-inventory)), and MUST NOT treat a failed
decompression as an absent or empty file
([§1.1.2](01-package-format.md#112-permitted-and-prohibited-zip-features)).

A consumer that extracts a package to a filesystem MUST verify each entry name against the
path constraints of [§1.2.3](01-package-format.md#123-path-constraints) and MUST NOT write
outside its extraction root. This is a MUST for every consumer, checking or not: a path
traversal is an attack, not a data-quality problem.

## 5.3 Validation

A package is **valid** when all of the following hold. The checks are ordered so that each
one is well-defined only if the ones before it passed — there is no point hashing files
listed by a manifest that does not parse — and a validator MAY stop at the first failure.

1. **The archive is a well-formed ZIP** as defined by
   [§1.1.1](01-package-format.md#111-the-archive), using only the feature subset of
   [§1.1.2](01-package-format.md#112-permitted-and-prohibited-zip-features).
2. **`manifest.json` is present and is the first entry**, in both the local entry order
   and the central directory
   ([§1.1.3](01-package-format.md#113-the-manifest-is-the-first-entry)).
3. **The manifest parses.** It is well-formed JSON encoded in UTF-8 and does not begin
   with a byte-order mark; a manifest that begins with one is invalid
   ([§1.2.1](01-package-format.md#121-reserved-names-and-required-files)).
4. **The manifest validates** against the manifest schema for the `format_version` it
   declares ([§2.6](02-manifest.md#26-format-version)).
5. **The archive and the inventory correspond exactly**
   ([§1.2.6](01-package-format.md#126-correspondence-between-the-archive-and-the-inventory)):
   every `files[].path` resolves to an entry present in the archive; every archive entry
   other than `manifest.json` appears exactly once in `files`; `manifest.json` does not
   appear in `files`. Directory entries are ignored rather than treated as undeclared
   ([§1.2.5](01-package-format.md#125-directory-entries)). Entry names satisfy
   [§1.2.3](01-package-format.md#123-path-constraints) and contain no colliding pair
   ([§1.2.4](01-package-format.md#124-case-sensitivity-and-duplicates)).
6. **Every file's SHA-256 matches** its declared `sha256`
   ([§2.5](02-manifest.md#25-file-inventory)).
7. **Every payload file validates** against the schema implied by its `role`, for the
   declared `format_version`. Every JSON document this specification defines (such as
   `vessel/arrangement.json`) is well-formed, UTF-8 and without a byte-order mark, as
   check 3 requires of the manifest. A `role` for which this specification defines no
   schema is not schema-checked; that is a gap in coverage, not a pass. Files with role
   `extension` are not parsed or schema-checked, so their content does not affect validity
   ([§1.3.1](01-package-format.md#131-unknown-files-and-folders-must-be-ignored),
   [§1.3.4](01-package-format.md#134-the-extensions-folder)).
8. **Document-level prose constraints hold**: the MUST-level validation rules of
   [§3.3.1](03-arrangement.md#331-container-stack),
   [§3.3.2](03-arrangement.md#332-hatch-cover) and
   [§3.3.3](03-arrangement.md#333-hatch-cover-dependency). The SHOULD-level consistency
   rules ([§3.3.1](03-arrangement.md#331-container-stack) rule 10,
   [§3.3.2](03-arrangement.md#332-hatch-cover) rule 4) do not affect validity.
9. **Referential integrity holds across the package.** Every `hatch_covers_above` and
   `hatch_covers_below` entry resolves to a cover in `hatch_covers.covers`; every
   `hatch_cover_id` and `blocked_by_hatch_cover_id` resolves to such a cover; identifiers
   are unique within their namespace; the dependency relation is acyclic.

An undeclared archive entry makes a package invalid (check 5) and is **not** a
forward-compatible extension: no `sha256` covers it, so nothing about it can be trusted.
New content is added by adding it to `files`, which is exactly what brings it under the
ignore-what-you-do-not-recognise rule of [§1.3](01-package-format.md#13-forward-compatibility).

**Validity is a property of the package, not of a transaction.** A package may be valid
and still be one a given consumer refuses — most obviously when its major `format_version`
is one the consumer does not support ([§5.2.1](#521-version-handling)). Such a rejection
says the consumer cannot process the package, not that the package is malformed, and a
consumer SHOULD distinguish the two in what it reports. Equally, a consumer that performs
only some of the checks above has not established that a package is valid; it has
established that the checks it ran passed.

## 5.4 Conformance levels

**VDX defines no conformance levels.** There is one bar: a package is valid or it is not,
and an implementation conforms or it does not.

A vessel profile carrying only the grid arrangement — no geometry, no weight limits — is a
valid package, not a lesser class of one. Optionality is already expressed where it
belongs: `manifest.json` is the only file required by name, the arrangement document is optional ([§1.2.1](01-package-format.md#121-reserved-names-and-required-files)),
and the properties a basic profile omits are optional in the schemas
([§3.3.1](03-arrangement.md#331-container-stack)). Naming a level would restate those
schema facts in prose that could drift from them, and would make "conforming" ambiguous —
the word would no longer answer the question it exists to answer.

The word "basic" in [§3.3.1](03-arrangement.md#331-container-stack) describes how much
data a profile carries. It is not a conformance level and carries no normative weight.

What varies between implementations is *capability*, and capability is stated directly:
which `role` values a consumer processes, which documents it reads, which optional fields
it acts upon. A consumer SHOULD document its capabilities so that a producer can tell
whether a given profile will be usable. That statement is a description of an
implementation, and this specification does not standardise it — doing so would make
conformance a claim about implementations, which
[§0.1](00-introduction.md#01-purpose) rules out.

A producer whose data cannot fill a field states that with absence or `null`
([§5.2.4](#524-absent-and-null)). A consumer that cannot use a field ignores it
([§5.2.2](#522-ignoring-what-it-does-not-recognise)). Between them, the two rules cover
every case a conformance level would have been introduced to describe.
