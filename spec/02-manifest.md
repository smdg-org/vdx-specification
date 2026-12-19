# 2. Manifest

The **manifest** (`manifest.json`) is the machine-readable entry point of a `.vdx`
package. It is lightweight so that a consumer can discover and validate a package —
identify the vessel, learn who produced it, and see what the archive contains —
**without** decompressing the (potentially large) vessel data files.

A `manifest.json` MUST be present in every `.vdx` package and MUST be the **first entry in
the archive** — both the first local file entry (physical order) and the first entry in the
ZIP central directory. This lets a streaming consumer read and validate the manifest before
any (potentially large) payload entry, regardless of whether it reads local headers in
order or scans the central directory (see [§1 Package format](01-package-format.md)).

- **Normative schema:** [`../schema/manifest.schema.json`](../schema/manifest.schema.json).
- **Field naming** follows [§0.5 Naming conventions](00-introduction.md#05-naming-conventions):
  VDX field names are `snake_case`; identifier-system keys are also lower-cased; `role`
  values are `kebab-case`.
- **Examples:**
  [`minimal-arrangement-only`](../examples/unpacked/minimal-arrangement-only/manifest.json)
  and
  [`full-arrangement`](../examples/unpacked/full-arrangement/manifest.json).

## 2.1 Top-level structure

The manifest is a JSON object. The five members below are **required**. One optional
member — `$schema` — is also permitted; no other top-level members are (the schema sets
`additionalProperties: false`).

| Field | Type | Required | Description |
|---|---|---|---|
| `$schema` | string | No | Optional pointer to the manifest JSON Schema, for editor tooling (see [§2.7](#27-schema-pointer)). |
| `format_version` | string | Yes | Version of the VDX format specification this package conforms to (see [§2.6](#26-format-version)). |
| `identifiers` | object | Yes | Vessel identifiers, keyed by identification system (see [§2.2](#22-vessel-identifiers)). |
| `vessel_names` | array | Yes | One or more known names for the vessel (see [§2.3](#23-vessel-names)). |
| `provenance` | object | Yes | Package origin, revision, and (optionally) a contact (see [§2.4](#24-provenance)). |
| `files` | array | Yes | Inventory of the files in the package (see [§2.5](#25-file-inventory)). |

A conforming producer MUST emit exactly these member names with exactly this casing. A
conforming consumer MUST reject a manifest that omits a required member or that carries an
unknown top-level member (other than `$schema`) **relative to the schema version the
manifest declares in `format_version`**. See [§2.6](#26-format-version) for how this
interacts with forward compatibility across minor versions.

## 2.2 Vessel identifiers

Vessels may be identified by several schemes, and not every vessel carries every identifier
(for example, an inland vessel may have no IMO number). `identifiers` is therefore an
**object keyed by identification system**. At least one identifier MUST be present; the
schema enforces this with `minProperties: 1` together with `additionalProperties: false`,
so an empty `identifiers` object is invalid.

**Standard identification systems (v1).** Each has a reserved key:

| Key | Description | Constraint |
|---|---|---|
| `imo` | IMO ship identification number (permanent across renames). **RECOMMENDED where available.** | 7 digits |
| `eni` | European Number of Identification (inland waterways). | 8 digits |
| `yardhull` | Builder's hull number assigned during construction (useful for newbuilds before IMO assignment). | non-empty |

Standard identifier keys are lower-cased `snake_case` like every other VDX field name (per
[§0.5](00-introduction.md#05-naming-conventions)); only the *values* they carry preserve
their externally-issued formatting. Because the standard set is validated strictly, a
mis-cased or misspelled key (`IMO`, `imoo`) is an unknown property and MUST fail validation
— this is what catches common authoring mistakes such as a mis-cased key.

**Excluded identifiers.** Non-static / operational identifiers — notably **MMSI** and
**call sign** — are deliberately *not* standard keys: they change for operational reasons
(for example, a flag-state change) and so would force a new package version even though the
vessel description itself has not changed. The **Lloyd's Register number** is also excluded
because it is effectively the IMO number under its historical name and would duplicate
`imo`. Where a producer needs to carry any of these values, it does so under
[`custom`](#custom-non-standard-identifiers) (for example `"EXMPL:mmsi"`).

### Custom (non-standard) identifiers

Non-standard identifiers — vendor-internal IDs, terminal references, identifier types not
yet standardized — go under a dedicated **`custom`** object, never as extra keys alongside
the standard ones. Keeping the top-level identifier keyspace closed means a future standard
identifier can never collide with someone's custom key, and it keeps the standard fields
strictly validatable while still allowing open, validated extensions.

Each key in `custom` MUST be a **namespaced identifier** of the form `<authority>:<code>`
(the `authority` and `code` separated by a single colon), e.g. `EXMPL:internalVesselId`.
Both segments MUST contain only ASCII letters, digits, underscore (`_`), hyphen (`-`), or
dot (`.`). The schema requires the namespace prefix on every key. When `custom` is present
it MUST contain at least one entry. Compliant parsers MUST preserve custom identifiers but
attach no defined semantics to them.

```json
"identifiers": {
  "imo": "1000019",
  "custom": {
    "EXMPL:internalVesselId": "ABC-123",
    "exampleTerminal:berthRef": "T7"
  }
}
```

When a custom identifier becomes standardized, it is promoted out of `custom` into the core
key set in a later, versioned release of this specification (see [§2.6](#26-format-version)).

## 2.3 Vessel names

Vessel names are volatile: vessels are renamed when sold or rebranded, and different
organizations may use different names for the same vessel at the same time. `vessel_names`
is an array of one or more non-empty strings.

The **first entry** is the producer's current canonical name for the vessel. Any further
entries are other known names (aliases or former names); the manifest draws no distinction
between them. Authoritative naming history with temporal context belongs in the vessel
description itself, not in the manifest.

## 2.4 Provenance

The `provenance` object records who produced the package, at what revision, and when.

| Field | Type | Required | Description |
|---|---|---|---|
| `producer` | string | Yes | Identity of the producing organization. |
| `vessel_ref` | string | Yes | Producer-defined reference identifying the vessel dataset; partitions the producer's version space (see below). |
| `version` | string | Yes | Producer's revision identifier for this vessel dataset. |
| `production_date` | string (`date-time`) | Yes | Timestamp of package creation: an RFC 3339 `date-time` in UTC, ending in `Z` (e.g. `2026-05-12T09:15:00Z`). A local offset is invalid. |
| `contact` | object | No | Contact point for the producer (see below). |

**Vessel-scoped, producer-scoped versioning.** A `version` is meaningful only within a
single vessel dataset at a single producer. A bare number such as `"5"` is not a global
revision — it is the 5th revision *of one vessel's dataset as maintained by one producer*.
Two dimensions are therefore needed to make it comparable:

- `producer` scopes the version to an organization: version `"5"` from producer A and
  version `"5"` from producer B are unrelated.
- `vessel_ref` scopes it to a single vessel dataset within that producer. It is an
  **opaque, producer-defined string**: the producer decides what distinguishes one vessel
  from another in its own systems (e.g. an internal vessel identifier that already governs
  its version domain). VDX assigns `vessel_ref` no cross-producer meaning and does not
  constrain its format beyond being a non-empty string. It SHOULD be stable across all
  revisions of the same vessel dataset.

Consumers MUST treat the **`(producer, vessel_ref, version)` triple** as the revision
identity. `version` is opaque: a consumer MUST NOT assume it is numeric or otherwise
ordered beyond what the producer documents. It is comparable **only** when both `producer`
and `vessel_ref` are equal, and MUST NOT be compared across different producers or
different `vessel_ref` values. See [§4.2](04-versioning.md#42-vessel-description-version).

`vessel_ref` is **conceptually distinct from [`identifiers`](#22-vessel-identifiers)**. The
`identifiers` block correlates the vessel with the outside world (IMO, ENI, …) and is a
set that may be incomplete or evolve over time, which makes it unsuitable as a stable
version-domain key. `vessel_ref` is a single, producer-internal partition key. It MAY
coincide with a value the producer also publishes under `identifiers.custom`, but it need
not, and it carries no obligation to be externally resolvable.

**Choosing `producer`.** The `producer` value SHOULD be as stable as possible over time,
because together with `vessel_ref` it anchors the version lineage — a `producer` value that
changes would fork that lineage. Specifically:

- When the producer is a **carrier**, it is RECOMMENDED to use its official
  [SMDG carrier code](https://smdg.org/documents/smdg-code-lists/).
- When the producer is a **terminal**, it is RECOMMENDED to use its official
  [SMDG terminal code](https://smdg.org/documents/smdg-code-lists/).
- Other producers (for example, software vendors) that have no SMDG code SHOULD choose a key
  that is as stable as possible. Prefer an identifier unlikely to change over a mutable
  display name — a company name, for instance, may change following an acquisition.

### Contact

The `contact` block is **optional**. When present it MUST carry at least one field (an
empty `contact` is invalid), and no fields other than those below are permitted. A
structured block — rather than a freeform string — lets a consumer *act* on the contact
(open the repository, send the email, dial the number) instead of guessing how to parse it.

| Field | Type | Description |
|---|---|---|
| `name` | string | Contact person or team. |
| `email` | string (`email`) | Contact email address. |
| `url` | string (`uri`) | Contact or organization web page. May be a source/version-control (e.g. Git) URL where the producer publishes vessel profiles. |
| `phone` | string | Contact phone number. |

```json
"provenance": {
  "producer": "EXMPL",
  "vessel_ref": "VSL-000123",
  "version": "5",
  "production_date": "2026-05-12T09:15:00Z",
  "contact": {
    "name": "Example Carrier Vessel Data Team",
    "email": "vessel-data@example.com"
  }
}
```

## 2.5 File inventory

`files` lists every **other** file in the package: the manifest does not list itself (that
would require a self-referential SHA-256). It MUST contain at least one entry. Each entry
provides what a consumer needs to locate, validate, and interpret a file without opening it,
and permits no members beyond the four below.

| Field | Type | Required | Description |
|---|---|---|---|
| `path` | string | Yes | Location of the file within the ZIP: a relative, forward-slash-separated path (e.g. `vessel/arrangement.json`). MUST NOT be absolute or contain `.`/`..` segments. The full constraints are normative in [§1.2.3](01-package-format.md#123-path-constraints). |
| `role` | string | Yes | Semantic role of the file (see defined roles below). |
| `content_type` | string | Yes | MIME type of the file (e.g. `application/json`). |
| `sha256` | string | Yes | Lower-case hex-encoded SHA-256 hash of the file contents, for integrity verification. |

**Defined roles:**

| Role | Description |
|---|---|
| `vessel-arrangement` | Container arrangement data (`vessel/arrangement.json`). |
| `release-notes` | Human-readable release notes for this revision. |
| `media-photo` | Vessel photograph. |
| `media-diagram` | Technical drawing or diagram. |
| `extension` | Vendor-specific or application-specific data. |

`vessel-arrangement` has a fixed path and may appear at most once; the other roles are
placed by convention only. See
[§1.2.2](01-package-format.md#122-roles-and-paths). The inventory MUST list every archive
entry other than `manifest.json`, and every listed path MUST exist in the archive
([§1.2.6](01-package-format.md#126-correspondence-between-the-archive-and-the-inventory)).

A consumer SHOULD verify each file's contents against its declared `sha256` and SHOULD treat
a mismatch as a corrupt or tampered package.

## 2.6 Format version

`format_version` is the version of the **VDX format specification** the package conforms to
(distinct from `provenance.version`, which is the vessel-description revision). It uses
semantic versioning (`MAJOR.MINOR.PATCH`). Consumers MUST reject a package whose **major**
version they do not support. The 1.x manifest schema accepts only `format_version` values
with major version `1`.

Structural (schema) validation is always performed against **one specific schema version —
the one the manifest declares in `format_version`**. Relative to that schema the manifest
is strict (`additionalProperties: false`), so an unknown member is a genuine error (a typo
or corruption), not a forward-compatible extension.

Forward compatibility across **minor** versions is therefore a rule about *which schema to
validate against*, not about relaxing strictness. Minor versions only ever add *optional*
members (a backward-compatible superset). A consumer that encounters a higher minor version
than it was built for SHOULD validate against that minor's schema and MUST ignore members,
roles, or values it does not recognize rather than reject the package. It MUST NOT validate
a higher-minor manifest against an older minor's schema (doing so would spuriously reject
the newly added optional members). Full rules are in [§4 Versioning](04-versioning.md).

## 2.7 Schema pointer

The optional `$schema` member is a URI pointing at the manifest JSON Schema the document is
authored against. Its purpose is **tooling**: editors such as VS Code use it to validate and
autocomplete the manifest while it is being written. It is a plain data member here — a JSON
Schema validator does not interpret an instance's `$schema` when validating that instance —
so it does not change validation semantics.

When present, it SHOULD be the canonical, versioned URL of the schema — its `$id`
([§4.3](04-versioning.md)) — so a package references the exact schema version it was
authored against rather than a moving branch:

```json
"$schema": "https://smdg-org.github.io/vdx-specification/schema/1.0/manifest.schema.json"
```

`$schema` does **not** replace `format_version`: normative version binding is carried by
`format_version` (and the schema's own versioned `$id`). `$schema` is a convenience pointer
only, and MAY be omitted. A consumer selects the schema to validate against from
`format_version`, not from `$schema`.
