# Changelog

All notable changes to the VDX Vessel Profile Specification are recorded here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

This changelog tracks versions of the **specification** (the standard itself). It is
distinct from the per-package `release-notes.md` inside a `.vdx`, which describes a single
vessel description revision.

Released versions are published as git tags and GitHub Releases; `main` always holds the
current unreleased working version.

## [Unreleased]

## [1.0.0] - 2026-12-19

Initial release of the VDX Vessel Profile Specification.

### Added

- **Specification** (`spec/`):
  - §0 Introduction: purpose, scope, terminology, conformance language and naming
    conventions (`snake_case` field names and enumerated values, `kebab-case` file roles).
  - §1 Package format: the `.vdx` ZIP container, folder structure, path constraints,
    reserved names, deterministic packaging and forward compatibility.
  - §2 Manifest: `format_version`, vessel identifiers (IMO, ENI, yard hull and namespaced
    custom identifiers), vessel names, provenance with the `(producer, vessel_ref, version)`
    revision identity, the `files` inventory with SHA-256 integrity, and the `$schema`
    pointer.
  - §3 Arrangement: bay/row/tier numbering, units, ship coordinate system, ISO length codes,
    and the container stack, hatch cover and hatch cover dependency domain objects.
  - §4 Versioning: the format version, the vessel description version and the schema
    `$id` scheme.
  - §5 Conformance: producer and consumer requirements, validation and conformance levels.
- **JSON Schemas** (draft 2020-12), published under
  `https://smdg-org.github.io/vdx-specification/schema/1.0/`: `manifest`, `arrangement`,
  `objects/container-stack`, `objects/hatch-cover`, `objects/hatch-cover-dependency` and
  `types/local-object-id`.
- **Examples**: `minimal-arrangement-only` and `full-arrangement`, both as unpacked
  sources and as packaged `.vdx` files.
- **Tooling**: schema and example validation, and a deterministic packer
  (`tools/pack.mjs`), all run in CI.

[Unreleased]: https://github.com/smdg-org/vdx-specification/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/smdg-org/vdx-specification/releases/tag/v1.0.0
