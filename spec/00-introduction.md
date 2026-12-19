# 0. Introduction

## 0.1 Purpose

VDX is a portable, self-describing description of a container vessel's cargo-carrying
capability — its structure and its constraints — carried in a single
file that any tool can read and validate. Carriers, terminals, terminal operating systems,
stowage-planning systems and stability systems all need the same picture of a vessel. VDX
is the artefact they exchange to share it.

One artefact travels between parties in place of a conversion built for each pairing.
Because a package is schema-validated and versioned, a consumer can establish what it holds,
and whether it is well-formed, before acting on it. A profile produced once is usable by
every conforming consumer.

This repository is the normative source for the standard: the specification prose, the JSON
Schemas, and the canonical examples. Conformance is defined against the schemas and the
requirements of [§5](05-conformance.md), never against an implementation. Software built
from these schemas, such as a language SDK, carries no authority of its own; where it and
this specification disagree, this specification is correct.

## 0.2 Scope

VDX describes a vessel — what it can carry and where — not a voyage and not a stow.

**In scope:**

- Vessel identity and provenance: who produced the description, of which vessel, and in
  which revision.
- The container arrangement: bay, row and tier structure, and the capabilities and
  constraints of each container stack.
- Supporting media and producer-defined extensions.
- The package format, the manifest, and the versioning rules that make all of the above
  discoverable and validatable.

Hydrostatic and stability reference data is within the intended scope of VDX but is not
modelled in this version; it is planned for a later minor version. The `vessel/` folder is
reserved for such documents ([§1.2.2](01-package-format.md#122-roles-and-paths)).

**Out of scope.** Each exclusion below is deliberate, and the reason is recorded with it,
because an unexplained boundary invites the same argument twice.

- **Stowage plans and cargo data.** VDX describes capability, not occupancy. What is
  actually stowed on a given voyage is carried by BAPLIE and equivalent messages.
- **Dynamic and sea-condition limits.** These are the output of a lashing calculation, as
  [§3.3.1](03-arrangement.md) already states for `weight_limits`.
- **Operational state.** Actual loading condition, ballast, draught and voyage particulars
  change from voyage to voyage; a vessel profile does not.
- **Commercial and regulatory data.** Certificates, class records and ownership belong to
  other systems.
- **Transport and API semantics.** How a package is delivered, authenticated or stored is a
  deployment concern, and constraining it here would narrow the ways VDX can be used.
- **Non-container vessel types.** This specification models container-carrying capability
  only.

**Relationship to existing standards.** VDX reuses established standards rather than
replacing them. The bay, row and tier numbering of ISO 9711-1 and the tier conventions of
[SMDG Recommendation 01](https://smdg.org/wp-content/uploads/Recommendations/SMDG-Recommendation-01.pdf)
are adopted as they stand, and are specified in [§3.1](03-arrangement.md). External
identification systems — IMO and ENI numbers among them — are referenced by their own
identifiers and are not redefined here. Where an established standard already covers a
concept, VDX cites it and constrains how it is used.

## 0.3 Terminology

This section defines only the terms this specification uses in a specific, constrained
sense. Domain vocabulary — bay, row, tier, hatch cover, reefer — is not defined here.

| Term | Definition |
|---|---|
| **package** | A `.vdx` archive; the unit of exchange. |
| **manifest** | `manifest.json`, the first entry in a package, describing its contents. |
| **vessel profile** | The complete vessel description carried by one package. |
| **arrangement** | The document describing a vessel's container-carrying capability ([§3](03-arrangement.md)). |
| **domain object** | A modeled entity within a document, such as a container stack or a hatch cover. |
| **producer** | The party that creates a package and is accountable for its contents. |
| **consumer** | Any party that reads a package. |
| **revision** | A producer-scoped version of one vessel's data, distinct from `format_version` ([§4](04-versioning.md)). |
| **conforming producer**, **conforming consumer** | A producer or consumer that satisfies the requirements of [§5](05-conformance.md). |

Domain terms carry their established industry meaning, as used in ISO 9711-1 and the SMDG
recommendations; where this specification constrains one, the constraint is stated where
the term is used.

## 0.4 Conformance language

The key words **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, and
**MAY** in this specification, including the descriptions in its schemas, are to be
interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in
all capitals, as shown here.

## 0.5 Naming conventions

These conventions apply to **every** VDX schema and example in this repository, not just
the manifest. They are normative.

- **Field names use `snake_case`.** All property (field/attribute) names defined by VDX
  schemas MUST be lower-case `snake_case` — words separated by a single underscore, e.g.
  `format_version`, `vessel_names`, `production_date`, `content_type`. Producers MUST emit
  the exact casing defined by the schema, and schemas validate strictly (a mis-cased key
  such as `formatVersion` or `Format_Version` is an unknown property and MUST fail
  validation). The only exceptions are the `$`-prefixed annotation members `$schema` and
  `$comment`, whose names are fixed by JSON Schema convention.
- **Identifier-system keys are also `snake_case`.** Keys that name an external
  identification system — `imo`, `eni`, `yardhull` — are
  lower-cased like every other VDX field name, even though the *values* they hold are
  externally defined codes that preserve their own formatting (e.g. a yard/hull value may be
  upper-case). Custom identifier keys use the `<authority>:<code>` namespaced form (see
  [§2.2](02-manifest.md)); the `<authority>` prefix is producer-chosen and its casing is not
  constrained by this rule.
- **Enumerated string *values* are not field names**, but follow one of two fixed casings.
  File `role` tokens use `kebab-case` (e.g. `vessel-arrangement`, `release-notes`,
  `media-photo`), so that they read as media-type-like labels. Every other enumerated value
  defined by VDX uses lower-case `snake_case` (e.g. `stowage_location` `hold`, hatch cover
  `type` `lift_away`, dependency `reason` `travel_path`, weight-limit `footprint`
  `end_fore`). Values drawn from an external standard, such as the ISO 6346 length codes of
  `iso_length_code`, keep the form that standard defines.

> **Note.** JSON object keys are strings; this convention constrains the names VDX assigns,
> not the JSON syntax. Consumers MUST treat keys case-sensitively.
