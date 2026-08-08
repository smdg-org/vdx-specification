# Changelog

All notable changes to the VDX VesselProfile Specification are recorded here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

This changelog tracks versions of the **specification** (the standard itself). It is
distinct from the per-package `release-notes.md` inside a `.vdx`, which describes a single
vessel description revision.

Released versions are published as git tags and GitHub Releases; `main` always holds the
current unreleased working version.

## [Unreleased]

### Added

- Initial repository structure: specification prose, modular JSON Schemas, examples
  scaffold, and packaging tooling. Content is being filled in incrementally.
- CI validation of all JSON Schemas under `schema/`: well-formed JSON, JSON Schema
  draft 2020-12 conformance under Ajv strict mode, required `$schema`/`$id`/`title`/
  `description`, `$id` paths matching file locations, `$ref` resolution, and Prettier
  formatting.

<!--
Release entry template — copy when cutting a version:

## [1.0.0] - YYYY-MM-DD

### Added
### Changed
### Deprecated
### Removed
### Fixed
### Security
-->
