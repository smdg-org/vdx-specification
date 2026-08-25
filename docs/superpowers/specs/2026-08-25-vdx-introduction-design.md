# Design — Introduction content for `spec/00-introduction.md`

**Date:** 2026-08-25
**Status:** Approved for planning

## Problem

`spec/00-introduction.md` carries a `STUB` banner and three unwritten sections: §0.1
Purpose, §0.2 Scope, §0.3 Terminology. §0.4 Conformance language and §0.5 Naming
conventions are already drafted and normative, and are not touched by this work.

## Goal

Draft the three missing sections so the introduction stands on its own, then remove the
`STUB` banner. No other file changes, no renumbering of existing sections.

## Register

The prose matches `spec/03-arrangement.md`: short declarative paragraphs, one assertion
each, reasoning stated inline rather than deferred to a rationale document. No marketing
tone, no comparison of competing formats, no walkthrough of the package layout — that
belongs to §1.

Target length is roughly 200–300 words for §0.1, 250–300 for §0.2, and 150 for §0.3.
Length is a guide, not a requirement.

## §0.1 Purpose

Framed as capability, not as a complaint about the current state of the industry. Three
paragraphs.

**What VDX is.** A portable, self-describing, machine-validatable description of a
container vessel's cargo-carrying capability — structure, constraints, and hydrostatic
data — packaged as a single file that any tool can read. Names the parties that exchange
it: carriers, terminals, terminal operating systems, stowage-planning systems, and
stability systems.

**What it enables.** One artefact travels between parties instead of a conversion built
for each pairing. Because a package is schema-validated and versioned, a consumer can
determine what it holds, and whether it is well-formed, before acting on it. A profile
produced once is usable by every conforming consumer.

**Why a specification rather than an implementation.** This repository is the normative
source: prose, JSON Schemas, and canonical examples. Conformance is defined against the
schemas and §5, not against any implementation. SDKs are generated from these schemas and
carry no authority of their own.

## §0.2 Scope

Version-agnostic. Drafting status lives in `README.md` and `spec/README.md`, so this
section does not need editing as domain objects land.

**Lead.** VDX describes a vessel — what it can carry and where — not a voyage and not a
stow.

**In scope.**

- Vessel identity and provenance.
- The container arrangement: bay/row/tier structure, stack capabilities and constraints.
- Hydrostatic and stability reference data.
- Supporting media and producer extensions.
- The package format, manifest, and versioning rules that make the above discoverable and
  validatable.

**Out of scope.** Each exclusion carries its reason, because an unexplained exclusion
invites re-litigation.

- **Stowage plans and cargo data** — VDX describes capability, not occupancy. BAPLIE and
  equivalent messages carry the stow.
- **Dynamic and sea-condition limits** — a lashing calculation, consistent with what §3.3
  already states for `max_weight_static`.
- **Operational state** — actual loading condition, ballast, draught, voyage particulars.
- **Commercial and regulatory data** — certificates, class records, ownership.
- **Transport and API semantics** — how a package is delivered, authenticated, or stored
  is a deployment concern.
- **Non-container vessel types** — this version models container-carrying capability only.

**Relationship to existing standards.** VDX reuses rather than replaces. ISO 9711-1
bay/row/tier numbering and the tier conventions of SMDG Recommendation 01 are adopted as
they stand and are specified in §3.2. External identifier systems — IMO, MMSI, call sign
and others — are referenced, not redefined. Where an established standard covers a
concept, VDX cites it and constrains its use rather than restating it.

## §0.3 Terminology

Defines only terms this specification uses in a specific, constrained way. Domain
vocabulary — bay, row, tier, hatch cover, hydrostatics — is not defined here.

| Term | Definition |
|---|---|
| **package** | A `.vdx` archive; the unit of exchange. |
| **manifest** | `manifest.json`, the first entry in a package, describing its contents. |
| **vessel profile** | The complete vessel description carried by one package. |
| **arrangement** | The document describing container-carrying capability (§3). |
| **domain object** | A modeled entity within a document, such as a container stack or a hatch cover. |
| **producer** | The party that creates a package and is accountable for its contents. |
| **consumer** | Any party that reads a package. |
| **revision** | A producer-scoped version of a vessel's data, distinct from `format_version` (§4). |
| **conforming producer / consumer** | One that satisfies the requirements of §5. |

The section closes by stating that domain terminology is maintained by the SMDG VDX
Working Group and will be linked here once published. This is phrased as a statement of
intent. It is not a `TODO`, and it carries no link, because no glossary is published yet
and a dead link is worse than none.

## Out of scope for this work

- Any change to §0.4 or §0.5.
- Any change to other `spec/` files, schemas, or examples.
- Section renumbering.
- Editing the status banners in `README.md` or `spec/README.md`.

## Acceptance

- §0.1, §0.2, and §0.3 contain drafted prose; no `TODO` or `STUB` markers remain anywhere
  in `spec/00-introduction.md`.
- Cross-references to §1, §3.2, §3.3, §4, and §5 use the existing relative-link style of
  the repository and resolve to real files.
- Terminology entries are consistent with the vocabulary already used in
  `03-arrangement.md` and `02-manifest.md`.
- Markdown wraps at the file's existing column width and the existing heading anchors
  (`#05-naming-conventions`, referenced from `spec/README.md`) still resolve.
