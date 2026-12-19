# VDX Vessel Profile Specification

This directory holds the normative specification prose, split into numbered sections.
This file is the master table of contents — GitHub does not provide cross-file navigation,
so use the links below to move between sections.

> **Status: version 1.0.** All sections are normative. Released versions are git tags;
> `main` may carry changes not yet released, which are listed under `Unreleased` in
> [`CHANGELOG.md`](../CHANGELOG.md).

## Table of contents

| # | Section | Contents |
|---|---------|----------|
| 00 | [Introduction](00-introduction.md) | Purpose, scope, terminology, conformance language |
| 01 | [Package format](01-package-format.md) | The `.vdx` ZIP container, folder layout, forward-compatibility rules |
| 02 | [Manifest](02-manifest.md) | `manifest.json`: identifiers, names, provenance, file inventory |
| 03 | [Arrangement](03-arrangement.md) | Bay/row/tier numbering and domain objects (container stack, hatch cover, …) |
| 04 | [Versioning](04-versioning.md) | `format_version` semver rules; producer-scoped revisions; schema identity |
| 05 | [Conformance](05-conformance.md) | Producer and consumer conformance; package validity |

## Conventions

- The key words **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, and
  **MAY** are to be interpreted as described in BCP 14
  ([RFC 2119](https://www.rfc-editor.org/rfc/rfc2119),
  [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)) when, and only when, they appear in
  all capitals, as shown here ([§0.4](00-introduction.md#04-conformance-language)).
- **Naming conventions** (field names in `snake_case`, identifier-system key casing,
  enumerated values) are defined normatively in
  [§0.5 Naming conventions](00-introduction.md#05-naming-conventions) and apply to every
  schema and example in this repository.
- Schemas referenced by this prose live under [`../schema/`](../schema/).
- Examples referenced by this prose live under [`../examples/`](../examples/).
