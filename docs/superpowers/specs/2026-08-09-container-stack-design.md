# Container stack — design

**Date:** 2026-08-09
**Status:** Design agreed, ready for implementation planning
**Scope:** The `container_stack` domain object for `vessel/arrangement.json`

## 1. Purpose

The container stack is the fundamental building block of the vessel container
arrangement. Everything a stowage system needs to know about where and how containers
may be placed is expressed at stack level.

There is deliberately **no slot object**. A slot has no independent physical reality: a
"reefer slot" is not reefer because of anything intrinsic to the cell, but because the
stack has a power supply at its fore or aft end serving a particular tier range.
Modelling capabilities on the stack — rather than replicating them onto cells — keeps the
data aligned with the physical vessel.

## 2. Structure

A stack is a self-contained entry in a flat `stacks` array. It carries no identifier of
its own; it is identified by `iso_row` together with the ISO bays reachable through its
`loadable_types`.

The schema defines a single reusable `$defs/stack_properties` block. The stack composes
it with all members required except `reefer`, which is optional at every level; each
`loadable_types` entry composes it with all members optional. This makes the inheritance
rule mechanical rather than conventional, and means a future property becomes overridable
in one place.

### 2.1 Inheritance rule

> A property absent from a `loadable_types` entry takes the value declared on the stack.

Overrides may only narrow a stack-level constraint, never widen it (see §5).

### 2.2 Naming and units

Field names are `snake_case`, consistent with the decision recorded in the open naming
pull request.

Units are normative and are not carried in the data:

| Quantity | Unit |
| --- | --- |
| `lcg`, `tcg`, `base_height`, `max_stack_height` | metres |
| `max_weight_static` | tonnes |

`base_height` is measured from the baseline/keel. `max_stack_height` is measured from the
stack base, so the absolute height a stack may reach is `base_height + max_stack_height`.
The two use different datums deliberately: one locates the stack, the other sizes it. Since
a stack height is meaningful without reference to the keel, it stays valid on its own terms
and the schema can check it directly.

## 3. Placement and identity

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `iso_row` | string | yes | ISO row label, zero-padded, preserving the vessel's own labelling. |
| `stowage_location` | enum `hold` \| `deck` \| `open_hold` | yes | Vertical placement of the stack. |
| `hatch_covers_above` | array of hatch-cover references | no | Covers obstructing the stack from above. Absent is equivalent to empty. |
| `hatch_covers_below` | array of hatch-cover references | no | Covers the stack rests on or is obstructed by from below. Absent is equivalent to empty. |

`stowage_location` replaces the original `below_hatch_cover` boolean, which was ambiguous
for open-hatch and hatchless vessels: a hold stack with no cover above it is also "not
below a hatch cover".

The hatch-cover references are arrays because a stack can be obstructed by more than one
cover — typically one, occasionally two. The arrays are always present; an empty array
means none.

This introduces one requirement on the hatch-cover object: it must expose a stable
identifier.

```json
{
  "iso_row": "08",
  "stowage_location": "deck",
  "hatch_covers_above": [],
  "hatch_covers_below": ["hc-02"]
}
```

Identity is unambiguous in practice because ISO tier numbering never overlaps between
hold and deck: a hold stack and a deck stack in the same row and bay are distinguished by
their tier ranges.

## 4. Shared property set (`$defs/stack_properties`)

| Field | Type | Description |
| --- | --- | --- |
| `lcg` | number (m), optional, nullable | Longitudinal centre of gravity. At stack level this is the 40ft/overall centre. |
| `tcg` | number (m), optional, nullable | Transverse centre of gravity. |
| `base_height` | number (m), optional, nullable | Height of the stack base above the baseline/keel. |
| `max_stack_height` | number (m), optional, nullable | Maximum height of the stowed containers, measured from the stack base. Must be greater than zero. |
| `start_tier` | integer, required | Lowest tier of the stack. |
| `end_tier` | integer, required | Highest tier of the stack. |
| `max_weight_static` | number (t), optional, nullable | Total mass permitted in the stack, or in the sub-stack when overridden. |
| `reefer` | object, optional | Reefer capability; omitted when the stack has no plugs. |

Only `start_tier` and `end_tier` are required. Some basic vessel profiles carry only the
grid arrangement, with no dimensions or weight limits at all; such a profile omits the
five optional properties entirely. They are also nullable, so a producer whose serialiser
always emits every key can write `null` instead. On the stack the two are equivalent.

On a loadable type the two are not equivalent. Absence inherits the stack's value; `null`
overrides it with "not available".

Tier numbers are integers. A stack is contiguous by definition, so every even tier
between `start_tier` and `end_tier` exists. Tier gaps are expressed by restricting a
`loadable_types` entry, not by puncturing the stack range.

`max_weight_static` is intentionally named: dynamic (sea-condition) limits are a lashing
calculation handled elsewhere and are out of scope for this object. The value differs by
usage, which is why it is part of the override set — a stack used as two 20ft sub-stacks
carries a different limit per sub-stack than when used as a single 40ft stack.

### 4.1 `reefer`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `start_tier` | integer | yes | Lowest tier served by the power supply. |
| `end_tier` | integer | yes | Highest tier served by the power supply. |
| `plug_position` | enum `fore` \| `aft` \| `both` | yes | End of the stack where the power supply sits. |

`plug_position` is stated at stack level and is sufficient there: plugs never sit on the
inner faces of two 20ft sub-stacks, so the stack-level position unambiguously determines
which sub-stack a plug serves.

```json
{
  "lcg": 267,
  "tcg": -9.996,
  "base_height": 27.538,
  "max_stack_height": 23.804,
  "start_tier": 82,
  "end_tier": 98,
  "max_weight_static": 160,
  "reefer": { "start_tier": 82, "end_tier": 86, "plug_position": "aft" }
}
```

## 5. Loadable types

`loadable_types` expresses what the stack can actually do. Each entry is **one length
capability in one ISO bay**, so every sub-stack can be constrained independently — for
example when vessel structure obstructs the bottom slot of one 20ft sub-stack but not the
other.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `length_in_feet` | string enum (`"20"`, `"40"`, `"45"`, extensible) | yes | Container length this entry describes. |
| `iso_bay` | string | yes | The ISO bay this capability occupies. |
| *(any member of `stack_properties`)* | | no | Override of the stack-level value. |

- **Absence is prohibition.** A length not listed cannot be stowed in the stack. At least
  one entry is required.
- The pair (`length_in_feet`, `iso_bay`) is unique within a stack. 40ft and 45ft may
  therefore both occupy the same bay.
- `lcg` is a direct sibling of `iso_bay`, giving each 20ft sub-stack its true centre while
  40ft and 45ft inherit the stack centre.
- Container height is not a dimension here. High-cube handling follows from
  `max_stack_height`; container height is a stowage-planning concern.

```json
"loadable_types": [
  { "length_in_feet": "20", "iso_bay": "001", "lcg": 270.442, "max_weight_static": 90 },
  { "length_in_feet": "20", "iso_bay": "003", "lcg": 263.558, "max_weight_static": 90, "start_tier": 84 },
  { "length_in_feet": "40", "iso_bay": "002" },
  { "length_in_feet": "45", "iso_bay": "002", "start_tier": 88, "end_tier": 96 }
]
```

In this example the aft 20ft sub-stack starts at tier 84 because vessel structure
obstructs its bottom slot, while the fore sub-stack starts at the stack's tier 82.

### 5.1 Mixed stowage

A 40ft or 45ft container may rest on two 20ft containers, one in each sub-stack. Whether
the vessel permits this is carried by `mix_stow_allowed`, an optional boolean on the stack.

The property lives on the stack and is deliberately **not** a member of `stack_properties`,
so a loadable type cannot declare or override it. The rule governs a relationship between
the 20ft sub-stacks and the 40ft capability rather than any single one of them: a 40ft
spans both sub-stacks, so neither can hold an opinion the other does not share. Placing it
on the 40ft entry would also force a duplicate on the 45ft entry, which could then
contradict it.

Mixing is **opt-in**: absent means the same as `false`. A consumer that wrongly assumes
mixing is permitted plans an infeasible stow, while one that wrongly assumes it is not
merely under-uses the ship, so the permissive reading is the one that must be stated. Where
mixing is not permitted, a stack is vertically homogeneous in any given loading. The
property is not nullable — absence already has a defined meaning, and `null` would invent a
third state with nothing to say.

Presence is conditional: `mix_stow_allowed` may appear only when `loadable_types` contains
both a `"20"` entry and a `"40"` or `"45"` entry. Elsewhere it describes nothing, and the
schema rejects it through an `if`/`else` pair built on two `contains` assertions. This is
the object's only conditional-presence rule.

The reverse case needs no field. A 20ft container is never stowed above a 40ft, because its
corner castings would land mid-span with nothing beneath them. That holds for every vessel,
so it is stated as a prose invariant; only the direction that genuinely varies is modeled.

## 6. Complete example

```json
{
  "iso_row": "08",
  "stowage_location": "deck",
  "hatch_covers_above": [],
  "hatch_covers_below": ["hc-02"],
  "lcg": 267,
  "tcg": -9.996,
  "base_height": 27.538,
  "max_stack_height": 23.804,
  "start_tier": 82,
  "end_tier": 98,
  "max_weight_static": 160,
  "mix_stow_allowed": true,
  "reefer": { "start_tier": 82, "end_tier": 86, "plug_position": "aft" },
  "loadable_types": [
    { "length_in_feet": "20", "iso_bay": "001", "lcg": 270.442, "max_weight_static": 90 },
    { "length_in_feet": "20", "iso_bay": "003", "lcg": 263.558, "max_weight_static": 90, "start_tier": 84 },
    { "length_in_feet": "40", "iso_bay": "002" },
    { "length_in_feet": "45", "iso_bay": "002", "start_tier": 88, "end_tier": 96 }
  ]
}
```

## 7. Validation rules

Enforced in the schema where JSON Schema permits; otherwise stated as **MUST** in the
prose. Unknown properties are rejected at every level via `unevaluatedProperties: false`,
which composes correctly with the shared `$defs/stack_properties` block.

1. `end_tier` MUST be greater than or equal to `start_tier`.
2. A `loadable_types` tier range MUST fall within the stack's tier range. Overrides narrow,
   never widen.
3. A `loadable_types` `max_weight_static` MUST NOT exceed the stack's when both are
   known.
4. `reefer.start_tier` and `reefer.end_tier` MUST fall within the effective tier range at
   the level where `reefer` is declared.
5. The pair (`length_in_feet`, `iso_bay`) MUST be unique within a stack.
6. `loadable_types` MUST contain at least one entry.
7. `hatch_covers_above` and `hatch_covers_below` MUST reference hatch-cover identifiers
   present in the package. An absent array and an empty array are equivalent.
8. `stowage_location` of `hold` implies at least one entry in `hatch_covers_above`;
   `open_hold` implies `hatch_covers_above` is empty or absent.
9. The optional dimension and weight properties SHOULD be carried consistently across a
   document: either every stack has them or none does.
10. `mix_stow_allowed` MUST NOT be present unless `loadable_types` contains both a `"20"`
    entry and a `"40"` or `"45"` entry.

Rules 6 and 10 are enforced by the schema, along with `max_stack_height > 0`. Rules 1 to 5,
and 7 to 9, are cross-field or cross-document. JSON Schema cannot express them, so they are
normative prose constraints only.

## 8. Repository impact

- **New** `schema/objects/container-stack.schema.json`, containing the
  `$defs/stack_properties` block and the stack object.
- **Change** `schema/objects/hatch-cover.schema.json` — add a stable `id` so stacks can
  reference covers. Minimal change; the rest of the hatch-cover model stays a stub.
- **Change** `schema/arrangement.schema.json` — add a `stacks` array that `$ref`s the new
  object.
- **Change** `spec/03-arrangement.md` §3.3 — add container-stack prose covering the units
  convention, the inheritance rule, and the validation rules above.
- **Change** `examples/unpacked/minimal-arrangement-only/vessel/arrangement.json` and
  `examples/unpacked/full-with-hydrostatics/vessel/arrangement.json` — replace the stubs
  with real stack data exercising the override cases.
- **Change** `CHANGELOG.md` — entry under `## [Unreleased]`, with the version bump
  required by `CONTRIBUTING.md` (additive, so minor).

CI (`.github/workflows/validate.yml`) is still a stub, and no validation harness is
committed. Validation for this work is therefore **manual**, using an ad-hoc `ajv-cli`
invocation (see the implementation plan). Standing up the harness and wiring CI is
tracked as separate work.

## 9. Out of scope

- Dynamic / sea-condition weight limits and lashing calculations.
- A slot or cell object (see §1).
- Container height classes as a `loadable_types` dimension.
- The remaining hatch-cover model beyond the identifier needed for referencing.
- Bay and ship-data objects, which remain stubs.
