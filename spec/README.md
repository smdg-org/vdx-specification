# VDX VesselProfile Specification

This directory holds the normative specification prose, split into numbered sections.
This file is the master table of contents — GitHub does not provide cross-file navigation,
so use the links below to move between sections.

> **Status: early development.** Sections 00–03 are drafted; sections 04 and 05 are still
> stubs, as marked in the table below. The version this describes is the current
> `Unreleased` working version.

## Table of contents

| # | Section | Status | Contents |
|---|---------|--------|----------|
| 00 | [Introduction](00-introduction.md) | Drafted | Purpose, scope, terminology, conformance language |
| 01 | [Package format](01-package-format.md) | Drafted | The `.vdx` ZIP container, folder layout, forward-compatibility rules |
| 02 | [Manifest](02-manifest.md) | Drafted | `manifest.json`: identifiers, names, provenance, file inventory |
| 03 | [Arrangement](03-arrangement.md) | Drafted | Bay/row/tier numbering and domain objects (container stack, hatch cover, …) |
| 04 | [Versioning](04-versioning.md) | Drafted | `format_version` semver rules; producer-scoped revisions; schema identity |
| 05 | [Conformance](05-conformance.md) | Drafted | Producer and consumer conformance; package validity |

"Drafted" means the section has agreed normative content; it does not mean it is frozen.
Nothing is stable until the first tagged `1.0.0` release.

## Conventions

- The key words **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, and **MAY** are to be
  interpreted as described in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) /
  [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174).
- **Naming conventions** (field names in `snake_case`, identifier-system key casing,
  enumerated values) are defined normatively in
  [§0.5 Naming conventions](00-introduction.md#05-naming-conventions) and apply to every
  schema and example in this repository.
- Schemas referenced by this prose live under [`../schema/`](../schema/).
- Examples referenced by this prose live under [`../examples/`](../examples/).
