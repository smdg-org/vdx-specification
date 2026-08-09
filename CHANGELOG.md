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
- **Manifest schema** (`schema/manifest.schema.json`): the first fully defined package
  file. Covers `format_version`, `identifiers` (standard systems `imo`/`mmsi`/`callsign`/
  `eni`/`yardhull`/`lloyds` plus a namespaced `custom` container), `vessel_names`,
  `provenance` (`producer`/`vessel_ref`/`version`/`production_date` plus an optional
  structured `contact` with `name`/`email`/`url`/`phone`), and a `files` inventory
  (`path`/`role`/`content_type`/`sha256`). Strictly validated (no unknown properties).
- **Manifest specification** (`spec/02-manifest.md`): normative prose for every manifest
  field, including the custom-identifier and contact rules and the manifest open questions.
- **Naming conventions** (`spec/00-introduction.md` §0.5, linked from `spec/README.md`):
  normative, cross-cutting rule that VDX field names use `snake_case`, identifier-system
  keys are also lower-cased, and enumerated values use `kebab-case`.
- **Manifest examples**: populated `examples/unpacked/minimal-arrangement-only` and
  `examples/unpacked/full-with-hydrostatics` with real, self-consistent `manifest.json`
  content (SHA-256 hashes computed from the sibling files).
- Optional top-level **`$schema`** pointer on the manifest (a tooling convenience for
  editor validation/autocomplete); both examples pin it to a tagged raw-GitHub schema URL.
  Normative version binding remains on `format_version`. The base URL to pin is still under
  discussion.
- **Revision identity is the `(producer, vessel_ref, version)` triple.** Added a required
  `provenance.vessel_ref` — an opaque, producer-defined key that identifies the vessel
  dataset and partitions the producer's version space. `version` is only comparable when
  `producer` and `vessel_ref` match. `vessel_ref` is conceptually separate from
  `identifiers` and need not be externally resolvable.
- **Producer selection guidance.** `provenance.producer` now has recommended
  practice: carriers/terminals use their official SMDG carrier/terminal code; other
  producers choose an as-stable-as-possible key (a company name may change on acquisition).
- CI validation of all JSON Schemas under `schema/`: well-formed JSON, JSON Schema
  draft 2020-12 conformance under Ajv strict mode, required `$schema`/`$id`/`title`/
  `description`, `$id` paths matching file locations, `$ref` resolution, and Prettier
  formatting.
- **Container stack** domain object (`schema/objects/container-stack.schema.json`): the
  fundamental building block of the container arrangement, carrying placement, geometry,
  tier range, static weight limit, reefer capability, and per-ISO-bay loadable types with
  property inheritance.
- `stacks` and `hatch_covers` arrays on `schema/arrangement.schema.json`.
- Stable `id` on `schema/objects/hatch-cover.schema.json` so container stacks can
  reference hatch covers.
- Container stack prose in `spec/03-arrangement.md`, including the normative units
  convention (metres, tonnes) and the `snake_case` field naming convention.
- Real container stack data in both unpacked examples, replacing the arrangement stubs.
- Optional `mix_stow_allowed` boolean on the container stack, stating whether a 40ft or
  45ft container may be stowed above 20ft containers in the same stack. Mixing is opt-in:
  an absent property means the same as `false`. The property may only appear when the stack
  loads both a 20ft and a 40ft or 45ft length, which the schema enforces. It is not a
  shared property, so a loadable type cannot declare it.

### Changed

- `lcg`, `tcg`, `base_height`, `max_stack_height` and `max_weight_static` on the container
  stack are optional and nullable. Basic vessel profiles carry only the grid arrangement,
  with no dimensions or weight limits; they omit these properties. On the stack an omitted
  property and an explicit `null` are equivalent. On a loadable type they are not: absence
  inherits the stack's value, `null` overrides it with "not available".
- The container stack and loadable type accept an optional `$comment` string: a free-text
  annotation for human readers that consumers MUST ignore.
- `hatch_covers_above` and `hatch_covers_below` are optional. An absent array and an empty
  array mean the same thing.
- `max_stack_height` is measured from the stack base rather than from the baseline/keel.
  The absolute height a stack may reach is `base_height + max_stack_height`. A stack height
  is meaningful without reference to the keel, so the value is now valid on its own terms
  and the schema enforces it directly instead of a prose cross-field rule.
- The container stack now requires only `iso_row`, `stowage_location`, `start_tier`,
  `end_tier` and `loadable_types` — the grid arrangement every profile must describe.
- Schema `$id` values are relative paths matching the folder layout instead of
  `https://smdg-org.github.io/vdx-specification/schema/1.0/...`. The canonical URLs are not
  yet published, so absolute identifiers prevented editors and validators from resolving
  cross-file `$ref`s locally. Canonical URIs are to be reinstated when the schemas are
  published.

### Removed

- `schema/objects/bay.schema.json`. Container stacks carry `iso_row` and `iso_bay`
  directly, so a separate bay object is not needed.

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
