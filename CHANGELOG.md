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
  file. Covers `format_version`, `identifiers` (standard systems `imo`/`eni`/`yardhull`
  plus a namespaced `custom` container), `vessel_names`,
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
  tier range, static weight limits, reefer capability, and per-ISO-bay loadable types with
  property inheritance.
- `stacks` array and `hatch_covers` object on `schema/arrangement.schema.json`. The
  `hatch_covers` object holds `covers` and `dependencies`.
- Stable `id` on `schema/objects/hatch-cover.schema.json` so container stacks can
  reference hatch covers.
- Container stack prose in `spec/03-arrangement.md`, including the normative units
  convention (metres, tonnes) and the `snake_case` field naming convention.
- Real container stack data in both unpacked examples, replacing the arrangement stubs.
- Required `id` on the container stack: a stable, producer-defined identifier, unique among
  the container stacks in the package. The value is opaque — consumers MUST NOT parse it or
  derive position from it — and SHOULD be stable across revisions of the same vessel
  dataset so consumers can recognise the same physical stack in two versions. Constrained
  to `^[A-Za-z0-9][A-Za-z0-9._-]*$`, at most 64 characters — a restricted token that needs
  no escaping in a URL path segment or a CSV field. It is not universally safe: it may
  begin with a digit, which an XML `ID` may not, and it may end in `.` or read as a
  Windows device name, so a consumer mapping identifiers onto such targets must still
  escape them.
- Optional `mix_stow_allowed` boolean on the container stack, stating whether a
  40ft-or-longer container may be stowed above 20ft containers in the same stack. Mixing is
  opt-in: an absent property means the same as `false`. The property may only appear when
  the stack loads both a 20ft and a 40ft-or-longer length, which the schema enforces. It is
  not a shared property, so a loadable type cannot declare it.
- **Hatch cover** domain object completed (`schema/objects/hatch-cover.schema.json`): the
  identifier-only stub now also carries an optional human-readable `name`, an optional
  `type` naming the cover's mechanism (`lift_away`, `rolling`, `folding`, `stacking`,
  `piggy_back` or `other`, per Vessel-profile discussion #16 item 8.02), an optional
  `weight` in tonnes, and optional `dimensions` giving the cover's extents in the ship
  coordinate system. The rows and bays a cover spans are not repeated on the cover: they
  follow from the stacks' `hatch_covers_above` and `hatch_covers_below` references.
- **Hatch cover dependencies** (`schema/objects/hatch-cover-dependency.schema.json`):
  cover-to-cover obstruction is carried in `hatch_covers.dependencies`, a collection of
  directional `{ hatch_cover_id, blocked_by_hatch_cover_id, reason }` records, rather than
  as a field on either
  cover. Placing it on a cover would force a choice between naming what a cover blocks and
  naming what blocks it, making one lookup direction a single read and the other a scan of
  every cover; planners need both, because covers come off before a hold is worked and go
  back on before deck cargo is stowed. The meaning is operational, not geometric. The
  optional `reason` is one of `overlap`, `travel_path` or `other`. Producers state direct
  dependencies only and consumers compute the transitive closure; the relation must be
  acyclic, a record must not pair a cover with itself, and an absent array means the
  obstructions are not provided while a present array is complete.
- **Optional hatch cover `dimensions`**, an all-or-nothing block of `aft`, `fore`, `port`,
  `starboard`, `bottom` and `top`, in metres. All six limits are required together, so a
  half-stated box cannot occur. Non-rectangular covers are described by their enclosing box.
- **Ship coordinate system** (`spec/03-arrangement.md` §3.2.3): origin at the intersection
  of the aft perpendicular, centreline and baseline; x positive forward, y positive to
  port, z positive upwards. The system is right-handed, which with x forward and z upwards
  fixes y to port — a y positive to starboard would be left-handed. This pins down the
  datums that `lcg`, `tcg` and `base_height` already implied. It also fixes the sign of
  `tcg`, which was previously unstated: a stack in a port row carries a positive `tcg`.
- **Hatch cover prose** (`spec/03-arrangement.md` §3.3.2 and §3.3.3), replacing the PARTIAL
  stub, and populated hatch covers with names, types, weights, dimensions and an obstruction
  record in `examples/unpacked/full-with-hydrostatics`.
- **Package format specification** (`spec/01-package-format.md` §1.1–§1.3): normative prose
  replacing the section stub. §1.1 pins the container to a ZIP subset — Store or Deflate
  only, no encryption, no split archives, ZIP64 permitted, UTF-8 entry names with the
  language encoding flag set — and states the first-entry manifest rule for both the local
  entry order and the central directory, with the producer and consumer obligations it
  implies, plus a `SHOULD`-level determinism rule for reproducible archives. §1.2 defines
  the reserved top-level names (`manifest.json`, `vessel/`, `media/`, `extensions/`),
  `manifest.json` as the only required file (the vessel documents are optional, so a
  producer may publish hydrostatics without an arrangement), the role → path
  binding (fixed for `vessel-arrangement` and `vessel-hydrostatics`, advisory for the
  rest), the path constraints previously encoded only in the manifest schema regex,
  case-sensitive and duplicate-free entry names, the prohibition on directory entries, and
  the exact correspondence required between the archive contents and the manifest `files`
  inventory. §1.3 states that unknown files and folders MUST be ignored, reconciles that
  with the strict, closed manifest schema of §2.6 (an unknown _file_ is tolerated, an
  unknown manifest _member_ is an error, because the manifest's vocabulary is fixed by the
  schema version the package declares), settles the handling of unrecognised `role` values,
  and makes `extensions/` the guaranteed-safe home for producer-defined content.
- **Introduction content** (`spec/00-introduction.md` §0.1–§0.3): purpose, scope and
  terminology, replacing the section stubs. Scope is stated durably rather than per-version
  and records the reason for each exclusion — stowage plans and cargo data, dynamic and
  sea-condition limits, operational state, commercial and regulatory data, transport and API
  semantics, and non-container vessel types — along with how VDX relates to ISO 9711-1 and
  SMDG Recommendation 01. Terminology defines only the terms VDX uses in a constrained sense
  (`package`, `manifest`, `vessel profile`, `arrangement`, `domain object`, `producer`,
  `consumer`, `revision`); domain vocabulary stays with the working group.
- CI validation of the unpacked examples (`tools/validate-examples.mjs`,
  `npm run validate:examples`): every example's `manifest.json` validates against the
  manifest schema, every `files[].sha256` matches the bytes on disk, every declared path
  exists, no file in the example is missing from the `files` inventory, and each payload
  validates against the schema implied by its `role`. Roles with no schema yet
  (`vessel-hydrostatics`, `release-notes`) are reported as explicitly skipped rather than
  silently passed. The workflow previously carried this check as a placeholder.

### Changed

- `reefer` is now an **array** of power-supply entries rather than a single object, so a
  stack can distinguish the tier range served at its fore and aft ends (per issue #34). Each
  entry carries `start_tier`, `end_tier` and `plug_position`, and a `plug_position` may
  appear in more than one entry to describe distinct ranges served from the same end (for
  example an aft supply covering tiers 72–74 and another covering 84–86). A present array
  MUST contain at least one entry; a stack with no plugs omits `reefer` and a loadable type
  that cannot reach the plugs sets it to `null`. The whole (`start_tier`, `end_tier`,
  `plug_position`) triple is unique per entry, enforced by the schema; a new normative rule
  additionally forbids overlapping tier ranges among entries that share a `plug_position`.
- **Loadable types key on `iso_length_code`, not `length_in_feet`.** The loadable type's
  container length is now the length character of an ISO 6346 size/type code — the first
  character of ISO 6346:1995 (Amd 3:2012) Table 1 — replacing the former
  `length_in_feet` enum `["20", "40", "45"]`. The enum is the assigned length codes of
  Table 1 (`1`–`4`, `A`–`H`, `K`–`N`, `P`; the unassigned `5`, `6`, `7`, `8`, `9` and `R`
  are excluded), so it is a fixed, authoritative vocabulary that also covers the assigned
  lengths that are not whole feet. VDX never carries a length in feet. **Breaking change**
  for producers and consumers (a major bump once the spec is released; it lands under
  `[Unreleased]` while the spec is pre-release). A new informative §3.2.4 reproduces the
  assigned rows of Table 1 and references ISO 6346 normatively, so the meaning of each code
  can be read without purchasing the standard. `mix_stow_allowed` and the worked example are
  re-expressed against the codes (`"20"` → `2`, `"40"` → `4`, `"45"` → `L`), and
  `mix_stow_allowed` now governs a 20ft length (`2`) under any 40ft-or-longer length
  (`4`, `G`, `H`, `K`, `L`, `M`, `N`, `P`).
- **Relaxed the loadable-type uniqueness constraint.** The stack rule that the pair
  (`length_in_feet`, `iso_bay`) be unique is replaced by a rule that loadable types sharing
  an `iso_length_code` and `iso_bay` have non-overlapping effective tier ranges (missing
  bounds inherited from the stack). The same length in the same bay may now appear in two
  separate tier bands, but no tier is described by more than one entry.
- Every tier field — the stack's and a loadable type's `start_tier` and `end_tier`, and
  both `reefer` bounds — is now constrained to an even value between `02` and `98`, so the
  schema matches the tier numbering §3.1 already required. The upper bound is the two-digit
  limit of ISO 9711. Deck tiers are not bound to a fixed lower value: they start at `82`,
  or at `72` on vessels carrying ten or more tiers on deck per SMDG Recommendation 01, so
  the hold/deck boundary is a property of the vessel and is stated by `stowage_location`
  rather than inferred from the tier number.
- `reefer` is now nullable on a loadable type, so a length that cannot reach the plugs can
  state that it has none. Previously absence meant "inherit the stack's plugs" and there
  was no way to express the exception.
- `hatch_covers_above` and `hatch_covers_below` entries are constrained to the identifier
  pattern, so a reference that could never match a hatch cover `id` no longer validates.
- Container stack IDs, hatch cover IDs, and hatch cover references now reuse the central
  local object identifier definition, so their common pattern and length constraints cannot
  drift. Stack identifiers and hatch cover identifiers occupy separate namespaces; the same
  value may appear as both.
- `lcg`, `tcg`, `base_height` and `max_stack_height` on the container stack are optional
  and nullable. Basic vessel profiles carry only the grid arrangement, with no dimensions
  or weight limits; they omit these properties. On the stack an omitted
  property and an explicit `null` are equivalent. On a loadable type they are not: absence
  inherits the stack's value, `null` overrides it with "not available".
- The container stack and loadable type accept an optional `$comment` string: a free-text
  annotation for human readers that consumers MUST ignore.
- `hatch_covers_above` and `hatch_covers_below` are optional. An absent array means the
  relationship is unknown or not provided; an empty array means the stack is known to have
  no hatch covers on that side.
- The hatch cover object is now strictly validated: unknown properties are rejected, as
  they already are on the container stack.
- `max_stack_height` is measured from the stack base rather than from the baseline/keel.
  The absolute height a stack may reach is `base_height + max_stack_height`. A stack height
  is meaningful without reference to the keel, so the value is now valid on its own terms
  and the schema enforces it directly instead of a prose cross-field rule.
- The container stack now requires `id`, `iso_row`, `stowage_location`, `start_tier`,
  `end_tier` and `loadable_types` — the identity and grid arrangement every profile must
  describe.
- Cross-file `$ref`s between schemas are relative paths, so they resolve against whatever
  base the canonical `$id` declares and work both locally and once published. Examples
  point at `schema/arrangement.schema.json` by relative path rather than by canonical URL,
  so editors resolve them without fetching anything.
- **Static weight limits move into a stack-level `weight_limits` array** (per discussion #40,
  issue #41). `max_weight_static` was a shared property that loadable types could override,
  which left its meaning unclear once loadable types could be split into tier bands, and it
  could not express how limits apply under mixed stowage. Each `weight_limits` entry now
  names a `footprint` — `end_fore`, `end_aft`, `gap_fore`, `gap_aft` or `total` — and a
  `max_weight` in tonnes. `end_fore` and `end_aft` bound each end of the stack as the
  40ft-or-longer mass plus the 20ft mass of that end's sub-stack, so a producer can state a
  higher limit for the end whose 20ft sub-stack starts lower; `gap_fore` and `gap_aft` bound
  the 20ft sub-stacks, a sub-stack being fore when its `iso_bay` is lower than another ISO
  bay of the stack and aft when higher; `total` bounds the mass of the whole stack, mixed
  or otherwise. The names follow the review in discussion #40. The schema allows each
  footprint at most once; a new prose rule allows `gap_fore` or `gap_aft` only when the
  stack has the corresponding 20ft sub-stack. An absent array or footprint means the limit
  is not provided, with no default; the array is never `null`. Values are final: producer-derived allowances are
  computed before export. `weight_limits` is stack-only, so a loadable type cannot carry a
  weight limit, and the former rule that a loadable type's limit not exceed the stack's is
  replaced. **Breaking change** (a major bump once the spec is released; it lands under
  `[Unreleased]` while the spec is pre-release).

### Removed

- `max_weight_static` from the container stack and its loadable types, replaced by
  `weight_limits` (see **Changed**).

- The `both` value of the reefer `plug_position`. A supply serving both ends of a stack is
  now expressed as two entries, one `fore` and one `aft`, which also allows the two ends to
  carry different tier ranges.

- Standard identifier keys `mmsi`, `callsign` and `lloyds` from the manifest `identifiers`
  schema (`schema/manifest.schema.json`) and the §2.2 standard-systems table. `mmsi` and
  `callsign` are non-static/operational identifiers that change for operational reasons (for
  example a flag-state change) and would force a new package version with no change to the
  vessel description; `lloyds` is effectively the IMO number under its historical name and
  duplicated `imo`. Producers that still need these values carry them under `identifiers.custom`.
  Because the manifest is strictly validated (`additionalProperties: false`), packages using
  these as top-level keys no longer validate — a breaking change (per discussion #32, #35).

- `schema/objects/bay.schema.json`. Container stacks carry `iso_row` and `iso_bay`
  directly, so a separate bay object is not needed.
- `schema/objects/ship-data.schema.json` and the **Ship data** section of
  `spec/03-arrangement.md`. The schema was an empty placeholder that was not `$ref`'d from
  anywhere and therefore validated everything, and the section was a bare TODO pointing at
  it. Whether ship data belongs in the arrangement document at all is still open, so the
  section is gone rather than reworded; the following subsections are renumbered (§3.2 →
  §3.1, §3.3 → §3.2, §3.4 → §3.3) and cross-references updated. The matching `$comment` in
  `schema/arrangement.schema.json` was removed. Ship data returns through the normal
  compare-and-sign-off workflow when it is actually modelled.
- The **Related repositories** table in `README.md`, which pointed at four repositories that
  do not exist. `CONTRIBUTING.md` now describes the SDK and conformance-suite repositories as
  future intent rather than as existing repos.
- The promise in `spec/00-introduction.md` §0.3 that a glossary link would be added later.

### Fixed

- `README.md` linked the Versioning section to `spec/05-versioning.md`, which does not exist;
  the file is `spec/04-versioning.md` (`05` is Conformance).
- `examples/README.md` still described the examples as scaffold-stage stubs. It now describes
  what each example actually contains and names the two files that remain placeholders.
- `spec/README.md` claimed all section files were stubs. The table of contents now carries a
  per-section status: 00–03 drafted, 04 and 05 stubs. The `04` row also said `formatVersion`
  rather than `format_version`.
- The three `sha256` values in `examples/unpacked/full-with-hydrostatics/manifest.json` did
  not match the files they describe, so the specification's own canonical example failed its
  own integrity rule. Recomputed from the committed bytes. The new example CI check makes
  this class of drift impossible to merge.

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
