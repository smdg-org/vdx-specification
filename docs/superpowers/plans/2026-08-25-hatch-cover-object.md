# Hatch Cover Object Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the identifier-only hatch cover stub with a complete domain object carrying a blocking reference, optional dimensions in ship coordinates, optional weight, and an optional human-readable name.

**Architecture:** Four artifacts change together: the JSON Schema for the object, the full arrangement example, the normative prose in `spec/03-arrangement.md`, and `CHANGELOG.md`. The schema is the single source of structural truth; cross-field and cross-document rules that JSON Schema cannot express are stated as prose. Identifier lexical rules are not restated — the object `$ref`s the shared `types/local-object-id.schema.json`.

**Tech Stack:** JSON Schema draft 2020-12, validated with Ajv 8 in strict mode via `tools/validate-schemas.mjs`; Prettier for schema formatting; Node 20+.

**Source spec:** `docs/superpowers/specs/2026-08-25-hatch-cover-design.md`

## Global Constraints

- Field names are `snake_case`; enumerated values are `kebab-case` (`spec/00-introduction.md` §0.5).
- Every schema file MUST declare `$schema` (exactly `https://json-schema.org/draft/2020-12/schema`), `$id`, `title` and `description`, and the `$id` path MUST match the file's location under `schema/`.
- Cross-file `$ref`s are relative paths, never canonical URLs.
- Units are normative and never carried in the data: metres for lengths, tonnes for mass.
- Schemas MUST pass `npm run validate:schemas` and `npm run format:check`.
- `CHANGELOG.md` gains an entry under `## [Unreleased]` (CONTRIBUTING.md, "Making a change").
- Never run `git add -A`; stage the exact paths listed in each commit step.

---

### Task 1: Hatch cover schema

**Files:**
- Modify: `schema/objects/hatch-cover.schema.json` (whole file replaced)
- Modify: `schema/arrangement.schema.json:7` (the `$comment`)
- Test (temporary, never committed): `tools/tmp-hatch-cover-check.mjs`

**Interfaces:**
- Consumes: `schema/types/local-object-id.schema.json`, an existing string type with pattern `^[A-Za-z0-9][A-Za-z0-9._-]*$`, `minLength` 1, `maxLength` 64.
- Produces: the hatch cover object with properties `$comment`, `id`, `name`, `blocked_by`, `weight`, `dimensions`; `dimensions` has members `aft`, `fore`, `port`, `starboard`, `bottom`, `top`. Tasks 2 and 3 use exactly these names.

- [ ] **Step 1: Install dependencies**

Run from the repo root:

```sh
npm ci
```

Expected: dependencies installed, `node_modules/` present. It is gitignored.

- [ ] **Step 2: Write the failing test**

Create `tools/tmp-hatch-cover-check.mjs`. This file is scratch scaffolding: it is never staged and is deleted in Step 8.

```js
// TEMPORARY — not committed. Deleted at the end of Task 1.
import { readFile } from 'node:fs/promises';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const SCHEMA_DIR = path.resolve('schema');
const HATCH_COVER_ID =
  'https://smdg-org.github.io/vdx-specification/schema/1.0/objects/hatch-cover.schema.json';

function collect(dir) {
  const found = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) found.push(...collect(full));
    else if (entry.endsWith('.schema.json')) found.push(full);
  }
  return found;
}

const ajv = new Ajv2020({ strict: true, allErrors: true });
addFormats(ajv);
for (const file of collect(SCHEMA_DIR)) {
  const schema = JSON.parse(await readFile(file, 'utf8'));
  ajv.addSchema(schema, schema.$id);
}

const validate = ajv.getSchema(HATCH_COVER_ID);

const box = {
  aft: 260.492,
  fore: 273.508,
  port: -10.712,
  starboard: -9.28,
  bottom: 26.738,
  top: 27.538,
};

const cases = [
  { name: 'id only', valid: true, data: { id: 'hc-02' } },
  {
    name: 'fully populated',
    valid: true,
    data: {
      $comment: 'aft pontoon, port half',
      id: 'hc-02',
      name: 'Hatch 2 port',
      blocked_by: ['hc-01'],
      weight: 32.5,
      dimensions: box,
    },
  },
  { name: 'explicit nulls', valid: true, data: { id: 'hc-02', weight: null, dimensions: null } },
  { name: 'empty blocked_by', valid: true, data: { id: 'hc-02', blocked_by: [] } },
  { name: 'missing id', valid: false, data: { name: 'Hatch 2 port' } },
  { name: 'id with a space', valid: false, data: { id: 'hc 02' } },
  { name: 'unknown property', valid: false, data: { id: 'hc-02', colour: 'red' } },
  { name: 'empty name', valid: false, data: { id: 'hc-02', name: '' } },
  {
    name: 'duplicate blocked_by entries',
    valid: false,
    data: { id: 'hc-02', blocked_by: ['hc-01', 'hc-01'] },
  },
  { name: 'blocked_by entry with a space', valid: false, data: { id: 'hc-02', blocked_by: ['hc 01'] } },
  { name: 'zero weight', valid: false, data: { id: 'hc-02', weight: 0 } },
  {
    name: 'dimensions missing top',
    valid: false,
    data: {
      id: 'hc-02',
      dimensions: { aft: 260.492, fore: 273.508, port: -10.712, starboard: -9.28, bottom: 26.738 },
    },
  },
  {
    name: 'dimensions with an extra member',
    valid: false,
    data: { id: 'hc-02', dimensions: { ...box, midships: 267 } },
  },
];

let failed = 0;
for (const testCase of cases) {
  const ok = validate(testCase.data) === true;
  if (ok === testCase.valid) {
    console.log(`  ok  ${testCase.name}`);
  } else {
    failed += 1;
    const detail = ok ? '' : ` (${ajv.errorsText(validate.errors)})`;
    console.error(`FAIL  ${testCase.name}: expected ${testCase.valid ? 'valid' : 'invalid'}${detail}`);
  }
}

console.log(failed === 0 ? `\n${cases.length} case(s) passed.` : `\n${failed} case(s) failed.`);
process.exit(failed === 0 ? 0 : 1);
```

- [ ] **Step 3: Run the test to verify it fails**

```sh
node tools/tmp-hatch-cover-check.mjs
```

Expected: FAIL. The current stub declares only `id` and does not reject unknown properties, so the "fully populated" case is accepted only by accident and the "unknown property", "empty name", "duplicate blocked_by entries", "zero weight" and both `dimensions` cases are wrongly reported valid.

- [ ] **Step 4: Write the schema**

Replace the entire contents of `schema/objects/hatch-cover.schema.json` with:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://smdg-org.github.io/vdx-specification/schema/1.0/objects/hatch-cover.schema.json",
  "title": "Hatch Cover",
  "description": "A hatch cover on the vessel. Container stacks reference hatch covers by id, so the rows and bays a cover spans follow from those references and are not repeated here.",
  "type": "object",
  "$defs": {
    "dimensions": {
      "title": "Hatch cover dimensions",
      "description": "Axis-aligned extents of the cover in the ship coordinate system, in metres. All six limits are required together, so a partially stated box cannot occur. Null when the profile carries no dimensions.",
      "type": ["object", "null"],
      "properties": {
        "aft": {
          "description": "Aftmost longitudinal limit.",
          "type": "number"
        },
        "fore": {
          "description": "Foremost longitudinal limit. Greater than aft.",
          "type": "number"
        },
        "port": {
          "description": "Port transverse limit.",
          "type": "number"
        },
        "starboard": {
          "description": "Starboard transverse limit. Greater than port.",
          "type": "number"
        },
        "bottom": {
          "description": "Lower vertical limit above the baseline.",
          "type": "number"
        },
        "top": {
          "description": "Upper vertical limit above the baseline. Greater than bottom.",
          "type": "number"
        }
      },
      "required": ["aft", "fore", "port", "starboard", "bottom", "top"],
      "additionalProperties": false
    }
  },
  "properties": {
    "$comment": {
      "description": "Free-text annotation for human readers. Carries no meaning and MUST be ignored by consumers.",
      "type": "string"
    },
    "id": {
      "description": "Stable identifier, unique among the hatch covers in the package. Referenced by container stacks via hatch_covers_above and hatch_covers_below, and by other hatch covers via blocked_by. The producer chooses the structure freely; the value is opaque and MUST NOT be parsed by consumers.",
      "$ref": "../types/local-object-id.schema.json"
    },
    "name": {
      "description": "Human-readable label for display, such as \"Hatch 2 port\". Free-form and not an identifier: consumers MUST NOT use it to match or reference a cover.",
      "type": "string",
      "minLength": 1
    },
    "blocked_by": {
      "description": "Identifiers of hatch covers that must be moved before this one can be moved, for any reason. Direct blockers only; consumers compute the transitive closure themselves. Absent means unknown or not provided; empty means the cover is known to be unobstructed.",
      "type": "array",
      "items": { "$ref": "../types/local-object-id.schema.json" },
      "uniqueItems": true
    },
    "weight": {
      "description": "Mass of the cover itself, in tonnes. Unrelated to a stack's max_weight_static, which limits what may be stowed. Null when the profile carries no weights.",
      "type": ["number", "null"],
      "exclusiveMinimum": 0
    },
    "dimensions": { "$ref": "#/$defs/dimensions" }
  },
  "required": ["id"],
  "additionalProperties": false
}
```

`additionalProperties: false` is used rather than the container stack's
`unevaluatedProperties: false`. The two are equivalent here: the stack needs
`unevaluatedProperties` because it composes shared properties through `allOf`, and this
object does not.

- [ ] **Step 5: Run the test to verify it passes**

```sh
node tools/tmp-hatch-cover-check.mjs
```

Expected: PASS — `13 case(s) passed.` and exit code 0.

- [ ] **Step 6: Update the arrangement schema comment**

In `schema/arrangement.schema.json`, replace the `$comment` line:

```json
  "$comment": "Ship data and the bay/row/tier structure are not yet modeled; only container stacks and hatch cover identifiers are.",
```

with:

```json
  "$comment": "Ship data is not yet modeled; container stacks and hatch covers are.",
```

- [ ] **Step 7: Run the repository checks**

```sh
npm run validate:schemas
npm run format:check
```

Expected: `validate:schemas` prints `✓ 6 schema file(s) validated successfully`. If `format:check` reports a difference, run `npm run format` and re-run both commands.

- [ ] **Step 8: Delete the temporary test script**

```sh
git status --short
```

Expected: only `schema/objects/hatch-cover.schema.json`, `schema/arrangement.schema.json` and the untracked `tools/tmp-hatch-cover-check.mjs` appear. Then remove the scratch file:

```sh
rm tools/tmp-hatch-cover-check.mjs
```

On Windows PowerShell: `Remove-Item tools\tmp-hatch-cover-check.mjs`

- [ ] **Step 9: Commit**

```sh
git add schema/objects/hatch-cover.schema.json schema/arrangement.schema.json
git commit -m "feat(schema): complete the hatch cover object"
```

---

### Task 2: Example data

**Files:**
- Modify: `examples/unpacked/full-with-hydrostatics/vessel/arrangement.json:101-104` (the `hatch_covers` array)
- Leave unchanged: `examples/unpacked/minimal-arrangement-only/vessel/arrangement.json`

**Interfaces:**
- Consumes: the hatch cover object from Task 1 — `id`, `name`, `blocked_by`, `weight`, `dimensions.{aft,fore,port,starboard,bottom,top}`.
- Produces: worked example values quoted verbatim by the prose in Task 3.

The values below are consistent with the stacks already in that file: the deck stacks sit at `base_height` 27.538, which is the covers' `top`; the 20ft `lcg` values 270.442 and 263.558 put the bay's longitudinal extent at roughly 260.5 to 273.5; row `08` is centred at `tcg` -9.996 and row `07` at -8.564, so the seam between the two covers falls on the boundary between them at -9.28. Row `06` is an `open_hold` stack, so neither cover extends to it.

- [ ] **Step 1: Replace the hatch_covers array**

In `examples/unpacked/full-with-hydrostatics/vessel/arrangement.json`, replace:

```json
  "hatch_covers": [
    { "id": "hc-02" },
    { "id": "hc-03" }
  ]
```

with:

```json
  "hatch_covers": [
    {
      "$comment": "Outboard port pontoon. The seam with hc-03 runs along the row 07/08 boundary, so the row 07 stacks are obstructed by both covers.",
      "id": "hc-02",
      "name": "Hatch 2 port",
      "blocked_by": [],
      "weight": 32.5,
      "dimensions": {
        "aft": 260.492,
        "fore": 273.508,
        "port": -10.712,
        "starboard": -9.28,
        "bottom": 26.738,
        "top": 27.538
      }
    },
    {
      "$comment": "Inboard pontoon. It overlaps hc-02 at the seam, so hc-02 comes off first.",
      "id": "hc-03",
      "name": "Hatch 2 centre",
      "blocked_by": ["hc-02"],
      "weight": 28.7,
      "dimensions": {
        "aft": 260.492,
        "fore": 273.508,
        "port": -9.28,
        "starboard": -7.848,
        "bottom": 26.738,
        "top": 27.538
      }
    }
  ]
```

- [ ] **Step 2: Verify both examples validate against the schemas**

There is no committed example-validation runner yet (`.github/workflows/validate.yml` still
lists it as TODO), so check by hand. Create `tools/tmp-example-check.mjs`, which is scratch
scaffolding deleted in Step 3:

```js
// TEMPORARY — not committed. Deleted at the end of Task 2.
import { readFile } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';

const ARRANGEMENT_ID = 'https://smdg-org.github.io/vdx-specification/schema/1.0/arrangement.schema.json';

const ajv = new Ajv2020({ strict: true, allErrors: true });
for (const file of [
  'schema/types/local-object-id.schema.json',
  'schema/objects/hatch-cover.schema.json',
  'schema/objects/container-stack.schema.json',
  'schema/arrangement.schema.json',
]) {
  const schema = JSON.parse(await readFile(file, 'utf8'));
  ajv.addSchema(schema, schema.$id);
}

const validate = ajv.getSchema(ARRANGEMENT_ID);

let failed = 0;
for (const file of [
  'examples/unpacked/full-with-hydrostatics/vessel/arrangement.json',
  'examples/unpacked/minimal-arrangement-only/vessel/arrangement.json',
]) {
  // The $schema pointer is an editor convenience, not part of the arrangement document.
  const { $schema, ...document } = JSON.parse(await readFile(file, 'utf8'));
  if (validate(document)) {
    console.log(`  ok  ${file}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${file}: ${ajv.errorsText(validate.errors)}`);
  }
}

process.exit(failed === 0 ? 0 : 1);
```

Run it:

```sh
node tools/tmp-example-check.mjs
```

Expected: two `ok` lines and exit code 0.

- [ ] **Step 3: Delete the temporary script and confirm the minimal example is untouched**

```sh
rm tools/tmp-example-check.mjs
git --no-pager diff --stat examples/
```

On Windows PowerShell: `Remove-Item tools\tmp-example-check.mjs`

Expected: only `full-with-hydrostatics/vessel/arrangement.json` is listed. The minimal
example carries no `hatch_covers` array at all — that is precisely what a grid-only profile
looks like, so it stays as it is.

- [ ] **Step 4: Commit**

```sh
git add examples/unpacked/full-with-hydrostatics/vessel/arrangement.json
git commit -m "docs(examples): populate hatch covers in the full example"
```

---

### Task 3: Specification prose

**Files:**
- Modify: `spec/03-arrangement.md` — §3.3.1 units table, new §3.3.3, and §3.4.2 rewritten

**Interfaces:**
- Consumes: the schema from Task 1 and the example values from Task 2.
- Produces: the normative rules that Task 4 summarises in the changelog.

- [ ] **Step 1: Extend the units table**

In §3.3.1, replace the table:

```markdown
| Quantity | Unit |
|---|---|
| `lcg`, `tcg`, `base_height`, `max_stack_height` | metres |
| `max_weight_static` | tonnes |
```

with:

```markdown
| Quantity | Unit |
|---|---|
| `lcg`, `tcg`, `base_height`, `max_stack_height` | metres |
| `dimensions.aft`, `dimensions.fore`, `dimensions.port`, `dimensions.starboard`, `dimensions.bottom`, `dimensions.top` | metres |
| `max_weight_static`, `weight` | tonnes |
```

- [ ] **Step 2: Add the coordinate system subsection**

Insert a new §3.3.3 immediately after §3.3.2 Annotations, before the `## 3.4 Domain objects` heading:

```markdown
### 3.3.3 Ship coordinate system

Positions in this specification are given in a right-handed ship coordinate system whose
origin is the intersection of the aft perpendicular, the centreline, and the baseline.

| Axis | Direction | Used by |
|---|---|---|
| x | Longitudinal, positive forward | `lcg`, `dimensions.aft`, `dimensions.fore` |
| y | Transverse, positive to starboard and negative to port | `tcg`, `dimensions.port`, `dimensions.starboard` |
| z | Vertical, positive upwards from the baseline | `base_height`, `dimensions.bottom`, `dimensions.top` |

All values are in metres. A stack in a port row therefore carries a negative `tcg`, and a
stack in a starboard row a positive one.

`max_stack_height` is the one length that is not a position in this system. It is a size,
measured from the stack base rather than from the baseline, as §3.3.1 states.
```

- [ ] **Step 3: Rewrite §3.4.2**

Replace the whole of §3.4.2, from the `### 3.4.2 Hatch cover` heading to the end of the file, with:

````markdown
### 3.4.2 Hatch cover

See
[`../schema/objects/hatch-cover.schema.json`](../schema/objects/hatch-cover.schema.json).

A hatch cover closes a hold opening. Container stacks reference covers through
`hatch_covers_above` and `hatch_covers_below`, so the rows and bays a cover spans follow
from those references and are not repeated on the cover itself.

A cover is a self-contained entry in the `hatch_covers` array, identified by a required
`id`.

| Field | Type | Required | Nullable | Description |
|---|---|---|---|---|
| `id` | string | yes | no | Stable identifier, unique among the hatch covers in the package. |
| `name` | string | no | no | Human-readable label. |
| `blocked_by` | array of string | no | no | Covers that must be moved before this one. |
| `weight` | number (t) | no | yes | Mass of the cover. |
| `dimensions` | object | no | yes | Extents of the cover in the ship coordinate system. |
| `$comment` | string | no | no | Free-text annotation, ignored by consumers. |

#### Identity and name

`id` follows the same rules as the container stack `id`: producer-defined, opaque to
consumers, and constrained by the shared identifier type. Hatch cover identifiers and
stack identifiers occupy separate namespaces, so the same value MAY appear as both.

`name` is a separate, optional label meant for display — `"Hatch 2 port"`, `"No. 3 fwd
pontoon"`. It is free-form, with no uniqueness requirement. References always go through
`id`, and a consumer MUST NOT use `name` to identify or match a cover.

#### Blocking

`blocked_by` lists the identifiers of the hatch covers that must be moved before this one
can be moved. The meaning is operational rather than geometric: it covers a cover resting
on or overlapping this one, a cover parked in the way, and any other reason the crane
cannot take this cover first. No reason is carried, because the consumer's question is
what to move, not why.

An absent array means the relationship is unknown or not provided. An empty array means
the cover is known to be unobstructed by any other cover.

Producers list **direct** blockers only. If `hc-03` is blocked by `hc-02` and `hc-02` is
blocked by `hc-01`, then `hc-03` lists `hc-02` alone, and a consumer that needs the whole
removal set computes the transitive closure itself. Listing the closure would make the
same fact expressible two ways, with no way for a consumer to tell a deliberate list from
an incomplete one.

#### Weight

`weight` is the mass of the cover itself, in tonnes. It is unrelated to a stack's
`max_weight_static`, which limits what may be stowed rather than describing structure.

#### Dimensions

`dimensions` states where the cover physically sits, as an axis-aligned box in the ship
coordinate system of §3.3.3.

| Member | Description |
|---|---|
| `aft` | Aftmost longitudinal limit. |
| `fore` | Foremost longitudinal limit. |
| `port` | Port transverse limit. |
| `starboard` | Starboard transverse limit. |
| `bottom` | Lower vertical limit. |
| `top` | Upper vertical limit. |

The block is all or nothing: when `dimensions` is an object, all six limits MUST be
present, so a half-stated box cannot occur. A cover whose true outline is not rectangular
is described by its enclosing box; outlines are out of scope for this specification.

#### Absence and null

`weight` and `dimensions` follow the container stack convention. An omitted property and
an explicit `null` mean the same thing: the value is not carried by this profile.
Producers MAY use either; `null` is available for producers whose serialiser always emits
every key. A consumer MUST treat an absent or null value as "not available" and MUST NOT
substitute a default.

`blocked_by` is the exception. For it, absence and emptiness carry different meanings, as
stated above.

#### Validation rules

1. `id` MUST be unique among the hatch covers in the package.
2. `blocked_by` MUST reference hatch cover identifiers present in the package, and its
   entries MUST be unique.
3. A hatch cover MUST NOT list its own `id` in `blocked_by`.
4. The blocking relation MUST be acyclic. A cycle describes a hatch that cannot be opened.
5. `blocked_by` SHOULD list direct blockers only.
6. When `dimensions` is an object, `fore` MUST be greater than `aft`, `starboard` MUST be
   greater than `port`, and `top` MUST be greater than `bottom`.
7. `weight` MUST be greater than zero when non-null.
8. `weight` and `dimensions` SHOULD be carried consistently across the whole document:
   either every cover has them or none does. A profile that carries dimensions for some
   covers but not others is valid but of limited use.

The schema enforces rule 2's item uniqueness, rule 7, and the all-or-nothing shape of
`dimensions`. Rules 1, 3, 4, 5, 6 and 8 compare one field against another, or one object
against another; JSON Schema cannot express them, so they are normative prose constraints
that producers MUST satisfy and consumers MAY check.

#### Example

Two pontoons over the same hold opening, drawn from
[`../examples/unpacked/full-with-hydrostatics/vessel/arrangement.json`](../examples/unpacked/full-with-hydrostatics/vessel/arrangement.json).

```json
[
  {
    "id": "hc-02",
    "name": "Hatch 2 port",
    "blocked_by": [],
    "weight": 32.5,
    "dimensions": {
      "aft": 260.492,
      "fore": 273.508,
      "port": -10.712,
      "starboard": -9.28,
      "bottom": 26.738,
      "top": 27.538
    }
  },
  {
    "id": "hc-03",
    "name": "Hatch 2 centre",
    "blocked_by": ["hc-02"],
    "weight": 28.7,
    "dimensions": {
      "aft": 260.492,
      "fore": 273.508,
      "port": -9.28,
      "starboard": -7.848,
      "bottom": 26.738,
      "top": 27.538
    }
  }
]
```

The outboard cover `hc-02` is unobstructed and comes off first; `hc-03` overlaps it at the
seam and states that dependency. Both covers reach up to 27.538 m, which is the
`base_height` of the deck stacks resting on them. The seam at -9.28 m falls on the
boundary between rows `08` and `07`, which is why the row `07` stacks list both covers
while the row `08` stacks list only `hc-02`.

A profile that carries no geometry simply omits `weight` and `dimensions`, leaving covers
that state their identity and their blocking relationships alone — or, in a grid-only
profile with no cover references at all, omits the `hatch_covers` array entirely, as
[`../examples/unpacked/minimal-arrangement-only/vessel/arrangement.json`](../examples/unpacked/minimal-arrangement-only/vessel/arrangement.json)
does.
````

- [ ] **Step 4: Check the section reads correctly**

```sh
git --no-pager diff spec/03-arrangement.md
grep -n "PARTIAL" spec/03-arrangement.md
```

Expected: the units table gains one row and one changed row, §3.3.3 is inserted before §3.4, and `grep` finds no `PARTIAL` — the §3.1 ship data `_TODO_` remains and is out of scope here.

- [ ] **Step 5: Commit**

```sh
git add spec/03-arrangement.md
git commit -m "docs(spec): specify the hatch cover object and the ship coordinate system"
```

---

### Task 4: Changelog and final verification

**Files:**
- Modify: `CHANGELOG.md` (the `### Added` and `### Changed` lists under `## [Unreleased]`)
- Modify: `docs/superpowers/specs/2026-08-25-hatch-cover-design.md` (two corrections)

**Interfaces:**
- Consumes: everything from Tasks 1 to 3.
- Produces: nothing. This is the final task.

- [ ] **Step 1: Add the changelog entries**

In `CHANGELOG.md`, append to the `### Added` list under `## [Unreleased]`, after the `mix_stow_allowed` entry:

```markdown
- **Hatch cover** domain object completed (`schema/objects/hatch-cover.schema.json`): the
  identifier-only stub now also carries an optional human-readable `name`, an optional
  `blocked_by` list of the covers that must be moved first, an optional `weight` in tonnes,
  and optional `dimensions` giving the cover's extents in the ship coordinate system. The
  rows and bays a cover spans are not repeated on the cover: they follow from the stacks'
  `hatch_covers_above` and `hatch_covers_below` references.
- **`blocked_by`** states cover-to-cover removal dependencies. Its meaning is operational,
  not geometric — a cover resting on this one, a cover parked in the way, anything that
  stops the crane taking this cover first — and no reason code is carried. Producers list
  direct blockers only; consumers compute the transitive closure. An absent array means
  unknown, an empty array means known to be unobstructed. The relation must be acyclic and
  a cover must not list itself.
- **Optional hatch cover `dimensions`**, an all-or-nothing block of `aft`, `fore`, `port`,
  `starboard`, `bottom` and `top`, in metres. All six limits are required together, so a
  half-stated box cannot occur. Non-rectangular covers are described by their enclosing box.
- **Ship coordinate system** (`spec/03-arrangement.md` §3.3.3): origin at the intersection
  of the aft perpendicular, centreline and baseline; x positive forward, y positive to
  starboard, z positive upwards. This fixes the datums that `lcg`, `tcg` and `base_height`
  already implied, so no existing field changes meaning.
- **Hatch cover prose** (`spec/03-arrangement.md` §3.4.2), replacing the PARTIAL stub, and
  populated hatch covers with names, weights, dimensions and a blocking dependency in
  `examples/unpacked/full-with-hydrostatics`.
```

Then append to the `### Changed` list, after the entry about `hatch_covers_above` and `hatch_covers_below` being optional:

```markdown
- The hatch cover object is now strictly validated: unknown properties are rejected, as
  they already are on the container stack.
```

- [ ] **Step 2: Correct the design document**

Two statements in `docs/superpowers/specs/2026-08-25-hatch-cover-design.md` did not survive
contact with the code. First, replace this row of the "Files affected" table:

```markdown
| `examples/unpacked/minimal-arrangement-only/vessel/arrangement.json` | Hatch covers stay identifier-only, showing the minimal profile. |
```

with:

```markdown
| `examples/unpacked/minimal-arrangement-only/vessel/arrangement.json` | Unchanged. It carries no `hatch_covers` array, which is what a grid-only profile looks like. |
```

Second, replace this line under "Object shape":

```markdown
`unevaluatedProperties` is `false`, matching the container stack.
```

with:

```markdown
Unknown properties are rejected, as they are on the container stack. The stack uses
`unevaluatedProperties` because it composes shared properties through `allOf`; the hatch
cover has no composition, so plain `additionalProperties: false` says the same thing.
```

- [ ] **Step 3: Run every repository check**

```sh
npm run validate:schemas
npm run format:check
```

Expected: `✓ 6 schema file(s) validated successfully` and Prettier reporting no formatting issues.

- [ ] **Step 4: Review the whole change**

```sh
git --no-pager diff origin/main --stat
git status --short
```

Expected: `CHANGELOG.md`, `schema/arrangement.schema.json`, `schema/objects/hatch-cover.schema.json`, `spec/03-arrangement.md` and `examples/unpacked/full-with-hydrostatics/vessel/arrangement.json` are modified, plus the two documents under `docs/superpowers/`. `git status --short` MUST show no leftover `tools/tmp-*.mjs` scratch files.

- [ ] **Step 5: Commit**

```sh
git add CHANGELOG.md docs/superpowers/specs/2026-08-25-hatch-cover-design.md
git commit -m "docs: record the hatch cover object in the changelog"
```

---

## Out of scope

- Cover outlines other than the enclosing box, reason codes on `blocked_by`, cover type,
  drive mechanism, lashing bridges, and discharge sequence numbers.
- The example-payload validation job that `.github/workflows/validate.yml` lists as TODO.
  Task 2 checks the examples with a throwaway script instead.
- Ship data (§3.1) and any other still-stubbed domain object.
