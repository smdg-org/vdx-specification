# Hatch Cover Object — Design

Date: 2026-08-25
Status: approved, ready for implementation planning

## Purpose

The hatch cover is currently a stub carrying only an `id`. This design completes the
object so it can express three things a stowage system needs: which other covers must be
moved before it, where it physically sits, and how much it weighs.

The stack-to-cover relationship is already modeled on the container stack through
`hatch_covers_above` and `hatch_covers_below`, so the cover's bay/row span is derivable
and is deliberately not repeated here.

## Object shape

```json
{
  "$comment": "aft pontoon, port half",
  "id": "hc-02",
  "name": "Hatch 2 port",
  "blocked_by": ["hc-01"],
  "weight": 32.5,
  "dimensions": {
    "aft": 254.1,
    "fore": 266.9,
    "port": -21.4,
    "starboard": -0.6,
    "bottom": 27.1,
    "top": 27.9
  }
}
```

| Field | Type | Required | Nullable | Description |
|---|---|---|---|---|
| `id` | `types/local-object-id.schema.json` | yes | no | Stable identifier, unique among the hatch covers in the package. |
| `name` | string | no | no | Human-readable label. |
| `blocked_by` | array of `types/local-object-id.schema.json` | no | no | Covers that must be moved before this one. |
| `weight` | number (t) | no | yes | Mass of the cover. |
| `dimensions` | object | no | yes | Extents of the cover in ship coordinates. |
| `$comment` | string | no | no | Free-text annotation, ignored by consumers. |

Unknown properties are rejected, as they are on the container stack. The stack uses
`unevaluatedProperties` because it composes shared properties through `allOf`; the hatch
cover has no composition, so plain `additionalProperties: false` says the same thing.

### Identity and name

`id` keeps its current definition: producer-defined, opaque, and never parsed by consumers.
It continues to `$ref` the shared `types/local-object-id.schema.json`, which is also the
item type of `blocked_by`. The character set and length limit are not restated on the
hatch cover; the shared type is the single place they are defined.

`name` is a separate, optional, human-readable label such as `"Hatch 2 port"`. It is a
non-empty free-form string with no character-set or uniqueness constraint. It exists for
display only: references always go through `id`, and a consumer MUST NOT use `name` to
identify or match a cover.

### Blocking

`blocked_by` lists the identifiers of hatch covers that must be moved before this one can
be moved. The meaning is operational, not geometric: it covers a cover physically resting
on or overlapping this one, a cover parked in the way, and any other reason the yard crane
cannot take this cover first. No reason code is carried.

Absent means the relationship is unknown or not provided. An empty array means the cover
is known to be unobstructed by any other cover.

Producers list **direct** blockers only. If `hc-03` is blocked by `hc-02`, and `hc-02` is
blocked by `hc-01`, then `hc-03` lists `hc-02` and not `hc-01`. Consumers that need the
full removal set compute the transitive closure themselves. Listing the closure would make
the same fact expressible two ways and offer consumers no way to tell an incomplete list
from a deliberate one.

### Weight

`weight` is the mass of the cover itself, in tonnes, greater than zero. It is unrelated to
the stack's `max_weight_static`, which limits what may be stowed.

### Dimensions

`dimensions` is an all-or-nothing block. When it is an object, all six limits are required,
so a partially stated box cannot occur. All values are in metres in the ship coordinate
system defined below.

| Member | Description |
|---|---|
| `aft` | Aftmost longitudinal limit. |
| `fore` | Foremost longitudinal limit. |
| `port` | Port transverse limit. |
| `starboard` | Starboard transverse limit. |
| `bottom` | Lower vertical limit. |
| `top` | Upper vertical limit. |

The box is axis-aligned. A cover whose true outline is not rectangular is described by its
enclosing box; this specification does not carry outlines.

### Absence and null

`weight` and `dimensions` follow the container stack convention: an omitted property and an
explicit `null` mean the same thing — the value is not carried by this profile. Producers
MAY use either. A consumer MUST treat an absent or null value as "not available" and MUST
NOT substitute a default.

`blocked_by` is different, because for it absence and emptiness carry distinct meanings, as
stated above.

## Ship coordinate system

The specification defines the datums for `lcg`, `tcg` and `base_height` only loosely today.
This design adds a normative subsection to `spec/03-arrangement.md` §3.3 that fixes them
once for the whole document:

- The origin is the intersection of the aft perpendicular, the centreline, and the
  baseline.
- **x** is longitudinal, positive forward. Used by `lcg` and by `dimensions.aft` and
  `dimensions.fore`.
- **y** is transverse, positive to starboard and negative to port. Used by `tcg` and by
  `dimensions.port` and `dimensions.starboard`.
- **z** is vertical, positive upwards from the baseline. Used by `base_height` and by
  `dimensions.bottom` and `dimensions.top`.
- All values are in metres.

This documents the convention the existing example data already follows — row `08`, a port
row, carries a negative `tcg` — so no existing field changes meaning and no example value
changes.

`max_stack_height` remains measured from the stack base rather than from the baseline, as
it is a size rather than a position. That exception is already stated in §3.3.1 and is
unaffected.

## Validation rules

1. `id` MUST be unique among the hatch covers in the package. Stack identifiers and hatch
   cover identifiers occupy separate namespaces.
2. `blocked_by` MUST reference hatch cover identifiers present in the package, and its
   entries MUST be unique.
3. A hatch cover MUST NOT list its own `id` in `blocked_by`.
4. The blocking relation MUST be acyclic. A cycle describes a hatch that cannot be opened.
5. `blocked_by` SHOULD list direct blockers only.
6. When `dimensions` is an object, `fore` MUST be greater than `aft`, `starboard` MUST be
   greater than `port`, and `top` MUST be greater than `bottom`.
7. `weight` MUST be greater than zero when non-null.
8. `weight` and `dimensions` SHOULD be carried consistently across the whole document:
   either every cover has them or none does.

The schema enforces rules 2 (item uniqueness), 7, and the all-or-nothing shape of
`dimensions`. Rules 1, 3, 4, 5, 6 and 8 compare one field against another or one object
against another, which JSON Schema cannot express; they are normative prose constraints
that producers MUST satisfy and consumers MAY check.

## Files affected

| File | Change |
|---|---|
| `schema/objects/hatch-cover.schema.json` | Replace the stub with the full object. |
| `schema/arrangement.schema.json` | Update the `$comment` that calls hatch covers identifier-only. |
| `spec/03-arrangement.md` | New coordinate system subsection in §3.3; `weight` added to the units table; §3.4.2 rewritten from PARTIAL to complete. |
| `examples/unpacked/full-with-hydrostatics/vessel/arrangement.json` | Hatch covers gain `name`, `blocked_by`, `weight` and `dimensions`. |
| `examples/unpacked/minimal-arrangement-only/vessel/arrangement.json` | Unchanged. It carries no `hatch_covers` array, which is what a grid-only profile looks like. |

## Out of scope

- Cover outlines other than the enclosing box.
- Reason codes on `blocked_by`.
- Cover type, drive mechanism, lashing bridges, and discharge sequence numbers.
- Repeating the cover's bay/row span, which the stack references already provide.
