# 3. Arrangement

> Normative schema:
> [`../schema/arrangement.schema.json`](../schema/arrangement.schema.json).

An arrangement document describes the container-carrying capability of a vessel. It MUST
contain a `stacks` array with at least one container stack, and MAY contain a
`hatch_covers` object holding the covers and the obstructions between them. When
`hatch_covers` is present it MUST carry at least one cover; a profile that has no cover
information omits the object entirely rather than stating it empty.

The document is closed: apart from the optional `$schema` and `$comment` annotations, a
member the schema does not define is an error, not a forward-compatible extension. This is
the same position the manifest takes (§2.1, §2.6), and for the same reason — relative to
the schema version the package declares, an unknown member is a typo or a corruption.

## 3.1 Bay / row / tier numbering

VDX uses the bay plan system defined by ISO 9711-1:1990, _Freight containers —
Information related to containers on board vessels — Part 1: Bay plan system_. The
components of the ISO stowage location are represented separately in this specification.

Tiers are numbered in even steps, and the tier number is a two-digit value, so `98` is the
highest tier that can be expressed. Tiers in the hold start at `02` and count upwards.

Tiers on deck start at `82`, which allows for nine tiers on deck. Vessels carrying ten or
more tiers on deck start on-deck tier numbering at `72` instead, following
[SMDG Recommendation 01](https://smdg.org/wp-content/uploads/Recommendations/SMDG-Recommendation-01.pdf),
which keeps the tier number within two digits rather than continuing past `98` into three.
Existing vessels are not renumbered.

Hold and deck tiers never overlap on a given vessel, which is what lets a hold stack and a
deck stack share a row and bay without ambiguity. Because the lowest deck tier is `82` on
some vessels and `72` on others, the boundary between the two ranges is a property of the
vessel and MUST NOT be assumed by a consumer. A stack states which side of it the stack
sits on through `stowage_location`, and that is the only reliable source.

Bays are numbered from forward to aft, so a lower `iso_bay` lies forward of a higher one.

Rows are numbered from the centreline outwards: odd rows (`01`, `03`, …) to starboard and
even rows (`02`, `04`, …) to port, with row `00` on the centreline when the vessel has an
odd number of rows. A stack's `tcg` therefore has the sign its row implies
([§3.2.3](#323-ship-coordinate-system)): negative for an odd row, positive for an even row
other than `00`.

There is no separate bay object. A container stack carries its own `iso_row`, and its
`loadable_types` carry the `iso_bay` values they occupy, so the arrangement is described
without a parallel bay/row/tier topology to keep in sync.

Bay and row are carried as zero-padded decimal strings, not numbers, so that the leading
zeros of the vessel's own labelling survive: a bay is three digits (`001`, `042`) and a row
two digits (`00`, `07`, `12`). A tier is carried as an integer (`2`, `84`); the two-digit
form above is how it is written in a stowage location, and a consumer that needs it pads
the integer to two digits.

## 3.2 Conventions

### 3.2.1 Units

Units are normative and are not carried in the data.

| Quantity                                                                                                              | Unit   |
| --------------------------------------------------------------------------------------------------------------------- | ------ |
| `lcg`, `tcg`, `base_height`, `max_stack_height`                                                                       | metres |
| `dimensions.aft`, `dimensions.fore`, `dimensions.port`, `dimensions.starboard`, `dimensions.bottom`, `dimensions.top` | metres |
| `max_weight`, `weight`                                                                                                | tonnes |

`base_height` is measured from the baseline/keel. `max_stack_height` is measured from the
stack base, not from the keel, so the absolute height a stack may reach is
`base_height + max_stack_height`. The two use different datums because they answer
different questions: where the stack sits, and how much of it there is.

### 3.2.2 Annotations

The arrangement document root, every container stack and loadable type, every hatch cover
and every hatch cover dependency MAY carry a `$comment` string. It is a free-text note for
human readers, carries no meaning, and MUST be ignored by consumers. It exists so that
hand-written and illustrative data can explain itself in place. Other objects — the
`hatch_covers` wrapper and the entries of `reefer` and `weight_limits` — do not accept it.

The arrangement document root MAY also carry a `$schema` string pointing at the schema the
document is authored against, as the manifest does
([§2.7](02-manifest.md#27-schema-pointer)). It is a tooling convenience only; the format
version is stated by the manifest's `format_version`.

### 3.2.3 Ship coordinate system

Positions in this specification are given in a right-handed ship coordinate system whose
origin is the intersection of the aft perpendicular, the centreline, and the baseline.

| Axis | Direction                                              | Used by                                              |
| ---- | ------------------------------------------------------ | ---------------------------------------------------- |
| x    | Longitudinal, positive forward                         | `lcg`, `dimensions.aft`, `dimensions.fore`           |
| y    | Transverse, positive to port and negative to starboard | `tcg`, `dimensions.port`, `dimensions.starboard`     |
| z    | Vertical, positive upwards from the baseline           | `base_height`, `dimensions.bottom`, `dimensions.top` |

All values are in metres. A stack in a port row therefore carries a positive `tcg`, and a
stack in a starboard row a negative one.

The transverse sign follows from the other two axes rather than from convention. With x
forward and z upwards, the right-hand rule leaves only one direction for y: rotating from
forward towards port is a positive rotation about an upward z, so port is positive. Fixing
y to starboard instead would make the system left-handed. Field names are unaffected —
`dimensions.port` names a side, not a sign, and remains the port-side limit whichever way
the axis points.

`max_stack_height` is the one length that is not a position in this system. It is a size,
measured from the stack base rather than from the baseline, as §3.2.1 states.

### 3.2.4 ISO length codes

A loadable type's `iso_length_code` is the length character of an ISO 6346 size/type code —
the first character of the code. VDX takes the value, and its set of permitted values,
directly from **ISO 6346:1995, _Freight containers — Coding, identification and marking_,
Amendment 3:2012, Table 1**. The field MUST carry one of the assigned length codes of that
table. The unassigned codes `5`, `6`, `7`, `8`, `9` and `R` MUST NOT appear.

Keying on the ISO code rather than on a length in feet uses a vocabulary that already exists
and is fixed by the standard, is the value a consumer already holds (off the container or out
of the `EQD` segment of a BAPLIE), and can express the assigned lengths that are not whole
feet, which a feet value cannot. VDX never carries a length in feet; if an actual length is
ever required in the data it is given in millimetres.

The table below reproduces the assigned rows of ISO 6346:1995 (Amd 3:2012) Table 1 for
convenience. It is **informative**: ISO 6346 is the normative source, and the table is
reproduced only so that the meaning of each code can be read without purchasing the standard.
The feet and inches columns are filled only where the table gives an imperial length.

| `iso_length_code` | Length (mm) | ft  | in  |
| ----------------- | ----------- | --- | --- |
| `1`               | 2 991       | 10  |     |
| `2`               | 6 058       | 20  |     |
| `3`               | 9 125       | 30  |     |
| `4`               | 12 192      | 40  |     |
| `A`               | 7 150       |     |     |
| `B`               | 7 315       | 24  |     |
| `C`               | 7 430       | 24  | 6   |
| `D`               | 7 450       |     |     |
| `E`               | 7 820       |     |     |
| `F`               | 8 100       |     |     |
| `G`               | 12 500      | 41  |     |
| `H`               | 13 106      | 43  |     |
| `K`               | 13 600      |     |     |
| `L`               | 13 716      | 45  |     |
| `M`               | 14 630      | 48  |     |
| `N`               | 14 935      | 49  |     |
| `P`               | 16 154      | 53  |     |

The three lengths common in practice map from the former feet values as `"20"` → `2`,
`"40"` → `4` and `"45"` → `L`. A length of **40ft or more** — the ones relevant to mixed
stowage (§3.3.1) — is any code whose length is at least 12 192 mm: `4`, `G`, `H`, `K`, `L`,
`M`, `N` and `P`.

## 3.3 Domain objects

This version defines three domain objects: the container stack, the hatch cover, and the
dependency between hatch covers. Further domain objects are added in later minor versions
([§4.1](04-versioning.md#41-format-version)).

### 3.3.1 Container stack

See
[`../schema/objects/container-stack.schema.json`](../schema/objects/container-stack.schema.json).

The container stack is the fundamental building block of the container arrangement.
Everything a stowage system needs to know about where and how containers may be placed is
expressed at stack level.

There is deliberately no slot object. A slot has no independent physical reality: a
"reefer slot" is not reefer because of anything intrinsic to the cell, but because the
stack has a power supply at its fore or aft end serving a particular tier range. Modelling
capabilities on the stack keeps the data aligned with the physical vessel.

A stack is a self-contained entry in the `stacks` array, identified by a required `id`.

#### Identity

| Field | Type   | Required | Description                                                          |
| ----- | ------ | -------- | -------------------------------------------------------------------- |
| `id`  | string | yes      | Stable identifier, unique among the container stacks in the package. |

The producer chooses the structure of the identifier freely. `S0001`, `0100882`,
`dk-001-08` and a UUID are all valid. The only constraints are the character set — an
identifier matches `^[A-Za-z0-9][A-Za-z0-9._-]*$` — and a maximum length of 64 characters.

Identifiers are restricted tokens, not universally safe names. Consumers that map them
onto XML IDs, filenames or other constrained targets MUST apply that target's escaping or
prefixing rules.

**Consumers MUST NOT parse the identifier or derive any meaning from it.** A stack's
position is given by `iso_row`, the ISO bays reachable through its `loadable_types`, and
its tier range; never by its `id`. Producers are free to encode position in the identifier
for their own convenience, but no consumer may rely on it, and a producer may change the
scheme between revisions without changing the meaning of the data.

Identifiers are compared as case-sensitive literal strings. Producers SHOULD NOT issue two
identifiers that differ only by case.

Identifiers SHOULD remain stable across revisions of the same vessel dataset — packages
sharing a `provenance.producer` and `provenance.vessel_ref` — so consumers can recognise
the same physical stack across versions.

#### Placement

| Field                | Type                            | Required | Description                                                                    |
| -------------------- | ------------------------------- | -------- | ------------------------------------------------------------------------------ |
| `iso_row`            | string                          | yes      | ISO row label, zero-padded, preserving the vessel's own labelling.             |
| `stowage_location`   | `hold` \| `deck` \| `open_hold` | yes      | Vertical placement of the stack.                                               |
| `hatch_covers_above` | array of string                 | no       | Identifiers of hatch covers obstructing the stack from above.                  |
| `hatch_covers_below` | array of string                 | no       | Identifiers of hatch covers the stack rests on or is obstructed by from below. |

A stack can be obstructed by more than one hatch cover — typically one, occasionally two.
An absent array means the relationship is unknown or not provided. An empty array means
the stack is known to have no hatch covers on that side.

#### Shared properties

The following properties are declared on the stack and MAY be overridden on a loadable
type.

| Field              | Type       | Required | Nullable | Description                                                                     |
| ------------------ | ---------- | -------- | -------- | ------------------------------------------------------------------------------- |
| `lcg`              | number (m) | no       | yes      | Longitudinal centre of gravity. At stack level this is the 40ft/overall centre. |
| `tcg`              | number (m) | no       | yes      | Transverse centre of gravity.                                                   |
| `base_height`      | number (m) | no       | yes      | Height of the stack base above the baseline/keel.                               |
| `max_stack_height` | number (m) | no       | yes      | Maximum height of the stowed containers, measured from the stack base.          |
| `start_tier`       | integer    | yes      | no       | Lowest tier. Even, `2` to `98`.                                                 |
| `end_tier`         | integer    | yes      | no       | Highest tier. Even, `2` to `98`.                                                |
| `reefer`           | array      | no       | yes      | Reefer capability. An empty array states that there are no plugs.               |

Only `start_tier` and `end_tier` MUST be present on the stack. The grid is the one thing
every profile describes, so a stack always has a tier range.

A basic vessel profile that describes only the grid arrangement — which rows, bays and
tiers exist and what may be stowed in them — simply omits the dimensions and the weight
limits. On the stack, an omitted property and an explicit `null` mean the same thing: the
value is not carried by this profile. Producers MAY use either; `null` is available for
producers whose serialiser always emits every key.

A consumer that needs one of these values MUST treat it as "not available" when it is
absent or null, and MUST NOT substitute a default. Stability and lashing calculations are
not possible against a profile that carries no geometry.

A stack is contiguous by definition: every even tier between `start_tier` and `end_tier`
exists. Structural obstructions are expressed by restricting an individual loadable type,
not by puncturing the stack range.

The `reefer` capability is an array of power-supply entries. Each entry has three members,
all required:

| Field           | Type            | Description                                   |
| --------------- | --------------- | --------------------------------------------- |
| `start_tier`    | integer         | Lowest tier served by the power supply.       |
| `end_tier`      | integer         | Highest tier served by the power supply.      |
| `plug_position` | `fore` \| `aft` | End of the stack where the power supply sits. |

Each entry describes one tier range served from one end of the stack. A non-empty `reefer`
lists every power supply serving the stack or loadable type; a tier that no entry covers
has no plugs. A single `plug_position` MAY appear in more than one entry to describe
distinct ranges served from the same end — for example an aft supply covering tiers 72–74
and another covering 84–86. A supply serving both ends is two entries, one `fore` and one
`aft`; there is no combined value.

An absent `reefer` means reefer capability is not provided by this profile; it does not
mean that there are no plugs. A stack known to have no plugs states that with an empty
array, `"reefer": []`, and a loadable type that cannot reach the stack's plugs does the
same. As with `hatch_covers_above` and `hatch_covers_below`, the empty array is a
statement of fact and the absent property is silence.

`plug_position` is stated at stack level and is sufficient there: plugs never sit on the
inner faces of two 20ft sub-stacks, so a plug at one end of the stack serves only the 20ft
sub-stack at that end, and a 40ft-or-longer container, which spans both ends, can be
served from either. The fore and aft 20ft sub-stacks are defined under **Weight limits**
below; **Inheritance** states how this applies to a `reefer` inherited from the stack.

#### Loadable types

`loadable_types` expresses what the stack can actually do. Each entry describes one
container length in one ISO bay, so each sub-stack can be constrained independently.

| Field                 | Type                 | Required | Description                                                                                                |
| --------------------- | -------------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| `iso_length_code`     | ISO 6346 length code | yes      | Container length this entry describes, as the length character of an ISO 6346 size/type code (see §3.2.4). |
| `iso_bay`             | string               | yes      | The ISO bay this capability occupies.                                                                      |
| _any shared property_ |                      | no       | Override of the stack-level value.                                                                         |

**Absence is prohibition.** A length that is not listed MUST NOT be stowed in the stack.
`loadable_types` MUST contain at least one entry.

**Inheritance.** A shared property absent from a loadable type takes the value declared on
the stack. An explicit `null` is not absence: it overrides the stack's value with "not
available" for that loadable type. This is the one place where absence and `null` differ —
on the stack itself they are equivalent, because there is nothing to inherit from.

An inherited `reefer` is clipped to the loadable type's effective tier range: each entry
inherited from the stack serves only the tiers that lie both within the entry's own range
and within the loadable type's range, and an entry whose range does not overlap the
loadable type's range at all does not apply to it. For example, a stack served by an aft
supply covering tiers 82–86 gives a loadable type occupying tiers 84–96 reefer capability
on tiers 84–86 only, and a loadable type occupying tiers 88–96 none.

An inherited `reefer` is also filtered by end. A 20ft loadable type in the fore 20ft
sub-stack inherits only the entries whose `plug_position` is `fore`, and one in the aft
20ft sub-stack only those whose `plug_position` is `aft`. A 40ft-or-longer loadable type,
which spans both ends, and a loadable type of any other length (an `iso_length_code` other
than `2`) inherit every entry, clipped as above, as do the loadable types of a 20ft
sub-stack that is neither fore nor aft, which counts at both ends. An inherited `reefer`
left with no entries states that the loadable type has no plugs, exactly as `"reefer": []`
would. A loadable type that declares its own `reefer` is neither filtered nor clipped; its
entries are subject to validation rule 4 at its own level.

`null` applies to the properties marked nullable above: `lcg`, `tcg`, `base_height`,
`max_stack_height` and `reefer`. It is how a sub-stack states that a value the stack
carries is not available for it. For `reefer` this is distinct from the empty array: a
length that cannot reach the plugs has `"reefer": []` (known: no plugs), whereas
`"reefer": null` states that this profile does not provide its reefer capability (unknown).
`start_tier` and `end_tier` are not nullable: a loadable type always occupies a tier range,
so it either narrows the stack's range or omits the field and inherits it.

Container height is not a dimension of `loadable_types`. High-cube handling follows from
`max_stack_height`; container height is a stowage-planning concern.

#### Mixed stowage

A 40ft-or-longer container may rest on two 20ft containers, one in each sub-stack, provided
the vessel permits it. `mix_stow_allowed` states whether it does.

| Field              | Type    | Required | Description                                                                                    |
| ------------------ | ------- | -------- | ---------------------------------------------------------------------------------------------- |
| `mix_stow_allowed` | boolean | no       | Whether a 40ft-or-longer container may be stowed on tiers above 20ft containers in this stack. |

The property sits on the stack and nowhere else. It is not a shared property: a loadable
type MUST NOT declare it, because the rule governs a relationship between the 20ft
sub-stacks and the 40ft-or-longer capability rather than any one of them. A 40ft-or-longer
container spans both sub-stacks, so neither can hold an opinion the other does not share.

**Mixing is opt-in.** Absent means the same as `false`. Where mixing is not permitted, a
stack MUST be vertically homogeneous in any given loading: either 20ft throughout or
40ft-or-longer throughout. Consumers that assume mixing without being told so would plan
infeasible stows, so the permissive reading is the one that must be stated explicitly.

**Presence is conditional.** `mix_stow_allowed` MAY appear only when `loadable_types`
contains both a 20ft entry (`iso_length_code` `2`) and a 40ft-or-longer entry
(`iso_length_code` one of `4`, `G`, `H`, `K`, `L`, `M`, `N`, `P`; see §3.2.4). In any other
stack the property has nothing to describe, and the schema rejects it. This is the one
conditional-presence rule in the object.

A 20ft container is never stowed above a 40ft-or-longer one. Its corner castings would land
mid-span with nothing beneath them. This holds for every vessel, so no field expresses it
and no data may assert otherwise; only the direction that genuinely varies between vessels
is modeled.

#### Weight limits

A static weight limit belongs to the physical stack and the structure that supports it,
not to a container length. `weight_limits` therefore sits on the stack and nowhere else: a
loadable type MUST NOT declare it. Each entry states the limit for one part of the stack,
its _footprint_.

| Field           | Type  | Required | Description                                      |
| --------------- | ----- | -------- | ------------------------------------------------ |
| `weight_limits` | array | no       | Static weight limits, one entry per `footprint`. |

Each entry has two members, both required:

| Field        | Type                                                          | Description                                        |
| ------------ | ------------------------------------------------------------- | -------------------------------------------------- |
| `footprint`  | `end_fore` \| `end_aft` \| `gap_fore` \| `gap_aft` \| `total` | The part of the stack the limit applies to.        |
| `max_weight` | number (t)                                                    | Maximum static mass on that footprint. Above zero. |

The footprint determines which containers count towards the limit:

| `footprint` | Applies to                 | Check                                                                                                     |
| ----------- | -------------------------- | --------------------------------------------------------------------------------------------------------- |
| `end_fore`  | The fore end of the stack. | Mass of the 40ft-or-longer containers + mass of the 20ft containers in the fore sub-stack ≤ `max_weight`. |
| `end_aft`   | The aft end of the stack.  | Mass of the 40ft-or-longer containers + mass of the 20ft containers in the aft sub-stack ≤ `max_weight`.  |
| `gap_fore`  | The fore 20ft sub-stack.   | Mass of the 20ft containers in the fore sub-stack ≤ `max_weight`.                                         |
| `gap_aft`   | The aft 20ft sub-stack.    | Mass of the 20ft containers in the aft sub-stack ≤ `max_weight`.                                          |
| `total`     | The whole stack.           | Mass of all containers in the stack, of any length ≤ `max_weight`.                                        |

A _20ft sub-stack_ is the set of 20ft loadable types (`iso_length_code` `2`) that share one
`iso_bay`; tier bands of the same bay belong to the same sub-stack. Where the stack has
other ISO bays holding a 20ft or 40ft-or-longer loadable type, the sub-stack is the _fore_
sub-stack when its `iso_bay` is lower than all of them, and the _aft_ sub-stack when it is
higher than all of them. A stack therefore has at most one of each, and a stack that loads
40ft-or-longer containers may have a fore sub-stack, an aft sub-stack, both or neither. A
20ft sub-stack lying between two such bays is neither, and rule 3 below excludes it.

An _end_ is the pair of corner posts at one end of the stack. A 40ft-or-longer container
rests on both ends, so it counts in full towards `end_fore` and `end_aft`; a 20ft container
rests on one end only and counts towards the end of its sub-stack. A _gap_ is the 20ft
sub-stack on one side of the mid-stack support. An end without a 20ft sub-stack — every end
of a stack without 20ft containers — reduces its check to the mass of the 40ft-or-longer
containers. A 20ft sub-stack that is neither fore nor aft counts at both ends, and
`gap_fore` and `gap_aft` do not apply to it. The simplest case is a stack whose only
loadable types are 20ft in a single ISO bay.

The two ends carry separate limits because they need not be equal: where one 20ft
sub-stack starts lower than the other, the extra 20ft tiers beneath the 40ft-or-longer
containers add to what that end may carry. Stating the limit per end lets a producer
express this without a further calculation in the consumer.

`total` bounds the mass of the whole stack, mixed or otherwise. It catches a stow that
satisfies every end and gap check yet overloads the structure beneath the stack as a
whole.

**Absence means not provided.** An absent `weight_limits` means the profile carries no
weight limits for the stack; an absent footprint means that limit is not provided. A
consumer MUST NOT substitute a default for a missing limit. `weight_limits` is never
`null`, and when present it MUST contain at least one entry.

**Values are final.** `max_weight` is the limit to apply, not an input to a further
calculation. Where a producer derives a limit — for instance an allowance for extra 20ft
tiers below the start of the 40ft sub-stack, or a limit computed from a per-tier value — it
performs the derivation before export and stores the result.

`weight_limits` covers the static condition only. Dynamic, sea-condition limits are a
lashing calculation and are out of scope for this specification.

#### Validation rules

1. `end_tier` MUST be greater than or equal to `start_tier`.
2. A loadable type's tier range MUST fall within the stack's tier range. Overrides narrow,
   never widen.
3. Where a stack has more than one ISO bay holding a 20ft or 40ft-or-longer loadable type,
   each of its 20ft sub-stacks MUST be either the fore or the aft sub-stack. A `gap_fore`
   entry in `weight_limits` MUST NOT be present unless the stack has a fore 20ft sub-stack,
   and a `gap_aft` entry MUST NOT be present unless it has an aft 20ft sub-stack. A 20ft
   loadable type MUST NOT share its `iso_bay` with a 40ft-or-longer loadable type.
4. Each `reefer` entry's `end_tier` MUST be greater than or equal to its `start_tier`, and
   both MUST fall within the effective tier range at the level where `reefer` is declared:
   the stack's range for a stack-level `reefer`, the loadable type's effective range for
   one declared on a loadable type. A `reefer` declared on a 20ft loadable type in the fore
   20ft sub-stack MUST NOT contain an entry whose `plug_position` is `aft`, and one
   declared on a 20ft loadable type in the aft 20ft sub-stack MUST NOT contain an entry
   whose `plug_position` is `fore`. An inherited `reefer` is not re-checked against the
   loadable type's range; it is clipped to it and filtered by end, as described under
   **Inheritance** above.
5. Within a `reefer` array, entries that share a `plug_position` MUST NOT have overlapping
   tier ranges.
6. Loadable types within a stack that share an `iso_length_code` and an `iso_bay` MUST NOT
   have overlapping effective tier ranges. The effective range is the entry's own
   `start_tier` and `end_tier`, with either bound inherited from the stack when absent. The
   same length in the same bay may therefore appear more than once — for instance in two
   separate tier bands — but every tier is described by at most one entry, so no two
   entries can disagree about it. An entry that inherits both bounds covers the whole stack
   range and so MUST be the only one for its length and bay.
7. `loadable_types` MUST contain at least one entry.
8. `hatch_covers_above` and `hatch_covers_below` MUST reference hatch cover identifiers
   present in the package.
9. For a `stowage_location` of `hold`, `hatch_covers_above` MAY be absent, but when present
   it MUST contain at least one entry. For a `stowage_location` of `open_hold`,
   `hatch_covers_above` MUST be absent or empty.
10. `lcg`, `tcg`, `base_height`, `max_stack_height` and `weight_limits` SHOULD be
    carried consistently across the whole document: either every stack has them or none
    does. A profile that carries dimensions for some stacks but not others is valid but of
    limited use.
11. `mix_stow_allowed` MUST NOT be present unless `loadable_types` contains both a 20ft
    entry (`iso_length_code` `2`) and a 40ft-or-longer entry (`iso_length_code` one of `4`,
    `G`, `H`, `K`, `L`, `M`, `N`, `P`).
12. `id` MUST be unique among the container stacks in the package. Stack identifiers and
    hatch cover identifiers occupy separate namespaces, so the same value MAY appear as
    both a stack id and a hatch cover id.
13. Each `footprint` MUST appear at most once in `weight_limits`.

Rules 7, 9, 11 and 13 are enforced by the schema, as are `max_stack_height` and `max_weight`
being greater than zero, the uniqueness of each `reefer` entry's whole (`start_tier`,
`end_tier`, `plug_position`) triple, and the tier numbering of §3.1 — every tier field is
constrained to an even integer between `2` and `98`. Rules 1 to 6, 8 and 12 compare one
field against another, or one document against another; JSON Schema cannot express them,
so they are normative prose constraints that producers MUST satisfy and consumers MAY
check. Rule 10 is a recommendation: a profile that does not follow it is valid.

Measuring `max_stack_height` from the stack base rather than the keel removes what would
otherwise be a cross-field rule: a positive height is valid on its own terms, which the
schema checks directly.

#### Example

A deck stack over hatch cover `hc-02`, drawn from
[`../examples/unpacked/full-arrangement/vessel/arrangement.json`](../examples/unpacked/full-arrangement/vessel/arrangement.json).

```json
{
  "id": "S0004",
  "iso_row": "10",
  "stowage_location": "deck",
  "hatch_covers_above": [],
  "hatch_covers_below": ["hc-02"],
  "lcg": 267,
  "tcg": 12.7,
  "base_height": 27.538,
  "max_stack_height": 23.804,
  "start_tier": 82,
  "end_tier": 98,
  "mix_stow_allowed": true,
  "weight_limits": [
    { "footprint": "end_fore", "max_weight": 184 },
    { "footprint": "end_aft", "max_weight": 160 },
    { "footprint": "gap_fore", "max_weight": 90 },
    { "footprint": "gap_aft", "max_weight": 90 },
    { "footprint": "total", "max_weight": 220 }
  ],
  "reefer": [{ "start_tier": 82, "end_tier": 86, "plug_position": "aft" }],
  "loadable_types": [
    {
      "iso_length_code": "2",
      "iso_bay": "001",
      "lcg": 270.442,
      "reefer": []
    },
    {
      "iso_length_code": "2",
      "iso_bay": "003",
      "lcg": 263.558,
      "start_tier": 84
    },
    { "iso_length_code": "4", "iso_bay": "002" },
    {
      "iso_length_code": "L",
      "iso_bay": "002",
      "start_tier": 88,
      "end_tier": 96
    }
  ]
}
```

The aft 20ft sub-stack starts at tier 84 because vessel structure obstructs its bottom
slot, while the fore sub-stack starts at the stack's tier 82. The 45ft capability shares
bay `002` with the 40ft capability but is restricted to tiers 88 to 96. Mixed stowage is
permitted, as it commonly is on deck; the hold stacks in the same example omit
`mix_stow_allowed` because their cell guides keep the lengths apart.

The aft power supply serves tiers 82 to 86. The aft 20ft sub-stack inherits it clipped to
tiers 84 to 86, the 40ft capability inherits it whole, and the 45ft capability, restricted
to tiers 88 to 96, inherits none of it. The fore 20ft sub-stack cannot reach a plug at the
aft end; it states `"reefer": []`, which is also what it would inherit.

The weight limits allow 90 t in each 20ft sub-stack. The fore end may carry 184 t and the
aft end 160 t: the fore sub-stack starts one tier lower than the aft one, and the producer
has added an allowance of 24 t for that extra 20ft tier to the fore end before export. The
40ft-or-longer containers count in full at both ends. Whatever is stowed, the stack as a
whole may not exceed 220 t: two 20ft sub-stacks of 90 t each under 70 t of 40ft-or-longer
containers satisfy every end and gap check, yet weigh 250 t in total, and the `total`
limit rejects that stow.

### 3.3.2 Hatch cover

See
[`../schema/objects/hatch-cover.schema.json`](../schema/objects/hatch-cover.schema.json).

A hatch cover closes a hold opening. Container stacks reference covers through
`hatch_covers_above` and `hatch_covers_below`, so the rows and bays a cover spans follow
from those references and are not repeated on the cover itself.

The covers themselves are entries in `hatch_covers.covers`, each identified by a required
`id`. Obstruction between covers is not carried on the cover; it lives in
`hatch_covers.dependencies`, described in §3.3.3.

| Field        | Type       | Required | Nullable | Description                                                      |
| ------------ | ---------- | -------- | -------- | ---------------------------------------------------------------- |
| `id`         | string     | yes      | no       | Stable identifier, unique among the hatch covers in the package. |
| `name`       | string     | no       | no       | Human-readable label.                                            |
| `type`       | string     | no       | no       | How the cover is moved.                                          |
| `weight`     | number (t) | no       | yes      | Mass of the cover.                                               |
| `dimensions` | object     | no       | yes      | Extents of the cover in the ship coordinate system.              |
| `$comment`   | string     | no       | no       | Free-text annotation, ignored by consumers.                      |

#### Identity and name

`id` follows the same rules as the container stack `id`: producer-defined, opaque to
consumers, and constrained by the shared identifier type. Hatch cover identifiers and
stack identifiers occupy separate namespaces, so the same value MAY appear as both.

`name` is a separate, optional label meant for display — `"Hatch 2 port"`, `"No. 3 fwd
cover"`. It is free-form, with no uniqueness requirement. References always go through
`id`, and a consumer MUST NOT use `name` to identify or match a cover.

#### Type

`type` states how the cover is moved off and back onto the hatch opening. It is optional
and, when present, is one of:

| Value        | Meaning                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `lift_away`  | Lifted vertically clear of the coaming and set down elsewhere. Needs an external crane, ashore or on deck.              |
| `rolling`    | Runs on fixed tracks and rolls horizontally clear of the opening, to one end or to one side. Self-powered.              |
| `folding`    | Hinged panels that fold upward into a vertical position. Self-powered.                                                  |
| `stacking`   | Rolls to one end of the hatch, where the panels are lifted and stacked on one another by a coaming-mounted hatch crane. |
| `piggy_back` | One panel lifts just enough for the adjacent panel to roll underneath it, after which the pair travels together.        |
| `other`      | A mechanism outside this list. The producer explains in `$comment`.                                                     |

An absent `type` means the type is not stated, not that the cover has no mechanism. The
distinction that most often matters operationally is whether the cover needs an external
crane: `lift_away` does, the others do not.

#### Weight

`weight` is the mass of the cover itself, in tonnes. It is unrelated to a stack's
`weight_limits`, which limit what may be stowed rather than describing structure.

#### Dimensions

`dimensions` states where the cover physically sits, as an axis-aligned box in the ship
coordinate system of §3.2.3.

| Member      | Description                                   |
| ----------- | --------------------------------------------- |
| `aft`       | Aftmost longitudinal limit.                   |
| `fore`      | Foremost longitudinal limit.                  |
| `port`      | Port transverse limit.                        |
| `starboard` | Starboard transverse limit. Less than `port`. |
| `bottom`    | Lower vertical limit.                         |
| `top`       | Upper vertical limit.                         |

The block is all or nothing: when `dimensions` is an object, all six limits MUST be
present, so a half-stated box cannot occur. A cover whose true outline is not rectangular
is described by its enclosing box; outlines are out of scope for this specification.

#### Absence and null

`weight` and `dimensions` follow the container stack convention. An omitted property and
an explicit `null` mean the same thing: the value is not carried by this profile.
Producers MAY use either; `null` is available for producers whose serialiser always emits
every key. A consumer MUST treat an absent or null value as "not available" and MUST NOT
substitute a default.

#### Validation rules

1. `id` MUST be unique among the hatch covers in the package.
2. When `dimensions` is an object, `fore` MUST be greater than `aft`, `port` MUST be
   greater than `starboard`, and `top` MUST be greater than `bottom`.
3. `weight` MUST be greater than zero when non-null.
4. `weight` and `dimensions` SHOULD be carried consistently across the whole document:
   either every cover has them or none does. A profile that carries dimensions for some
   covers but not others is valid but of limited use.
5. When the `hatch_covers` object is present, `covers` MUST be present and MUST contain at
   least one cover. `"hatch_covers": {}` and `"hatch_covers": { "covers": [] }` are both
   invalid: the absence of the object is the single way to say that no cover information is
   carried, and a second way of saying the same thing is a defect, because a consumer cannot
   tell a deliberate empty from an accidental one.
6. Two entries of `covers` MUST NOT be wholly identical. Byte-identical covers necessarily
   share an `id`, which rule 1 already prohibits.

The schema enforces rules 3, 5 and 6, and the all-or-nothing shape of `dimensions`. Rules
1 and 2 compare one field against another, or one object against another; JSON Schema
cannot express them, so they are normative prose constraints that producers MUST satisfy
and consumers MAY check. Rule 4 is a recommendation: a profile that does not follow it is
valid.

#### Example

Two hatch covers over the same hold opening, drawn from
[`../examples/unpacked/full-arrangement/vessel/arrangement.json`](../examples/unpacked/full-arrangement/vessel/arrangement.json).

```json
[
  {
    "id": "hc-02",
    "name": "Hatch 2 port",
    "type": "lift_away",
    "weight": 32.5,
    "dimensions": {
      "aft": 260.492,
      "fore": 273.508,
      "port": 13.97,
      "starboard": 10.16,
      "bottom": 26.738,
      "top": 27.538
    }
  },
  {
    "id": "hc-03",
    "name": "Hatch 2 port inboard",
    "type": "lift_away",
    "weight": 28.7,
    "dimensions": {
      "aft": 260.492,
      "fore": 273.508,
      "port": 10.16,
      "starboard": 8.89,
      "bottom": 26.738,
      "top": 27.538
    }
  }
]
```

Both covers reach up to 27.538 m, which is the `base_height` of the deck stacks resting on
them. The seam at 10.16 m runs along the centreline of row `08`, so the row `08` stacks,
which straddle it, list both covers, while the outboard row `10` stacks list only `hc-02`.
The obstruction between the two is stated separately, in §3.3.3.

A profile that carries no geometry simply omits `weight` and `dimensions`, leaving covers
that state their identity alone — or, in a grid-only profile with no cover references at
all, omits the `hatch_covers` object entirely, as
[`../examples/unpacked/minimal-arrangement-only/vessel/arrangement.json`](../examples/unpacked/minimal-arrangement-only/vessel/arrangement.json)
does. Omitting the object is the only correct way to express this; writing the object with
no covers in it is invalid, per rule 5.

### 3.3.3 Hatch cover dependency

See
[`../schema/objects/hatch-cover-dependency.schema.json`](../schema/objects/hatch-cover-dependency.schema.json).

Covers obstruct one another. A cover may lap over its neighbour, or need its neighbour's
space to travel to or from its stowage position. Before a hold can be opened, the
obstructing covers come off first; before deck cargo is stowed, they go back on last.

`hatch_covers.dependencies` states these obstructions as a collection of directional
records, one per obstructed pair. The fact is deliberately not carried on either cover.
Placing it on a cover forces a choice between naming what a cover blocks and naming what
blocks it, and whichever is chosen makes one lookup direction a single read and the other
a scan of every cover in the package. A pair record serves both directions equally.

| Field                       | Type   | Required | Nullable | Description                                 |
| --------------------------- | ------ | -------- | -------- | ------------------------------------------- |
| `hatch_cover_id`            | string | yes      | no       | The cover that cannot be moved yet.         |
| `blocked_by_hatch_cover_id` | string | yes      | no       | The cover obstructing it.                   |
| `reason`                    | string | no       | no       | Why the obstruction exists.                 |
| `$comment`                  | string | no       | no       | Free-text annotation, ignored by consumers. |

#### Meaning

A record asserts one thing: the cover named by `hatch_cover_id` cannot be moved until the
cover named by `blocked_by_hatch_cover_id` has been moved. The meaning is operational
rather than geometric. It covers a cover resting on or overlapping this one, a cover parked
in the way, and any other reason the crane cannot take this cover first.

A record says nothing about the converse: the blocking cover is not implied to be blocked
by the cover it obstructs.

Producers state **direct** dependencies only. If `hc-03` is blocked by `hc-02` and `hc-02`
is blocked by `hc-01`, then the array holds those two records and no record pairing
`hc-03` with `hc-01`. A consumer that needs the whole removal set computes the transitive
closure itself. Stating the closure would make the same fact expressible two ways, with no
way for a consumer to tell a deliberate set from an incomplete one.

#### Reason

`reason` is optional and, when present, is one of:

| Value         | Meaning                                                                                                                                                                                            |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `overlap`     | The blocking cover laps over the blocked cover where their edges meet.                                                                                                                             |
| `travel_path` | The covers need not touch. The blocked cover cannot reach or leave its stowage position until the blocking cover is clear — rolling covers on a shared track, folding covers sharing a hinge area. |
| `other`       | Anything else. The producer explains in `$comment`.                                                                                                                                                |

An absent `reason` means the reason is not stated, not that no reason exists. `other`
exists so that an unmodelled case stays expressible without a breaking change to the
vocabulary.

A pair carries at most one `reason`. Where two reasons genuinely apply, the producer
states the governing one and explains in `$comment`.

#### Completeness

An absent `dependencies` array means the obstructions are not provided. A present array is
complete: a cover appearing in no record as `hatch_cover_id` is thereby known to be
unobstructed. There is no per-cover way to say "unknown for this cover but known for that
one", and none is needed — a profile either has been surveyed for cover obstructions or has
not.

It follows that an empty `dependencies` array is valid and meaningful: it asserts that the
covers have been surveyed and that none obstructs another. It is deliberately exempt from
the rule applied to `hatch_covers.covers` in §3.3.2. `dependencies` therefore remains
optional and MUST NOT acquire a `minItems` constraint. The distinction mirrors
`hatch_covers_above`, `hatch_covers_below` and `reefer` on the container stack (§3.3.1),
the other places in the arrangement where an empty array carries meaning.

#### Validation rules

1. `hatch_cover_id` and `blocked_by_hatch_cover_id` MUST each match the `id` of a cover in
   `hatch_covers.covers`.
2. `hatch_cover_id` MUST NOT equal `blocked_by_hatch_cover_id`.
3. The `(hatch_cover_id, blocked_by_hatch_cover_id)` pair MUST be unique across the array.
4. The relation MUST be acyclic. A cycle describes a hatch that cannot be opened.
5. The array MUST NOT contain a record whose dependency is already implied by a chain of
   other records. The set is the transitive reduction of the relation.

The schema enforces only that two records cannot be wholly identical. Rules 1 to 5 compare
one record against another, or a record against the cover collection; JSON Schema cannot
express them, so they are normative prose constraints that producers MUST satisfy and
consumers MAY check. This is the same position the stack-to-cover references are already
in.

#### Example

Drawn from
[`../examples/unpacked/full-arrangement/vessel/arrangement.json`](../examples/unpacked/full-arrangement/vessel/arrangement.json).

```json
[
  {
    "hatch_cover_id": "hc-02",
    "blocked_by_hatch_cover_id": "hc-03",
    "reason": "overlap"
  }
]
```

The inboard cover `hc-03` laps over the outboard `hc-02` at the seam, so `hc-03` is lifted
first when opening the hatch and set down last when closing it. `hc-03` appears in no
record as `hatch_cover_id`, and because the array is present, that means it is known to be
unobstructed.
