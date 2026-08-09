# Container Stack Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the `container_stack` domain object to the VDX specification — schema, prose, and examples — as the first real domain object in the repository.

**Architecture:** A new modular schema file `schema/objects/container-stack.schema.json` defines a reusable `$defs/stack_properties` block, composed via `allOf` + `$ref` at both stack level (all members required except `reefer`) and loadable-type level (all optional, absent means inherit). `unevaluatedProperties: false` at both levels rejects unknown fields while still permitting inherited overrides. `schema/arrangement.schema.json` gains a `stacks` array and a `hatch_covers` array; `schema/objects/hatch-cover.schema.json` gains a stable `id` so stacks can reference covers.

**Tech Stack:** JSON Schema 2020-12. Validation is performed manually with `npx ajv-cli@5` — no dependencies are committed to the repository.

## Global Constraints

- Source of truth for this work is `docs/superpowers/specs/2026-08-09-container-stack-design.md`. Do not deviate from it; if something looks wrong, stop and raise it rather than improvising.
- All JSON field names are `snake_case`.
- All schema files are JSON Schema draft 2020-12 and carry `"$schema": "https://json-schema.org/draft/2020-12/schema"`.
- Schema `$id` values keep the existing `https://smdg-org.github.io/vdx-specification/schema/1.0/...` prefix. Version 1.0.0 is unreleased and in development, so no `$id` path bump is needed; the change is recorded under `## [Unreleased]` in `CHANGELOG.md`.
- Units are normative and never carried in data: metres for `lcg`, `tcg`, `base_height`, `max_stack_height`; tonnes for `max_weight_static`. `base_height` and `max_stack_height` are absolute, measured from the baseline/keel.
- Indentation in JSON and Markdown is 2 spaces. Markdown prose wraps at 90 columns, matching the existing files under `spec/`.
- Do **not** create `package.json`, do **not** commit any node dependency, and do **not** modify `.github/workflows/validate.yml` or `tools/pack.mjs`. The validation harness is separate work.
- Every task ends with a commit. Commit messages follow Conventional Commits (`feat:`, `docs:`).
- Every commit message must include the trailer `Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>`.
- Scratch fixtures for negative validation checks live in the system temp directory, never inside the repository.
- All commands are given for Windows PowerShell, which is the environment this work is being done in. PowerShell does not support `&&`, `||` or `?.` — chain with `;` and gate with `if ($?) { ... }`.

---

## File Structure

| Path | Status | Responsibility |
| --- | --- | --- |
| `schema/objects/container-stack.schema.json` | Create | The container stack object and the shared `$defs/stack_properties` block. |
| `schema/objects/hatch-cover.schema.json` | Modify | Add a required `id` so stacks can reference covers. Everything else stays a stub. |
| `schema/arrangement.schema.json` | Modify | Add `stacks` (required) and `hatch_covers` (optional) arrays, `$ref`-ing the object schemas. |
| `examples/unpacked/minimal-arrangement-only/vessel/arrangement.json` | Modify | Replace the stub with a single minimal stack. |
| `examples/unpacked/full-with-hydrostatics/vessel/arrangement.json` | Modify | Replace the stub with a worked example exercising every feature. |
| `spec/03-arrangement.md` | Modify | Container stack prose: units, inheritance rule, field tables, validation rules. |
| `spec/README.md` | Modify | Update the section 03 table-of-contents row. |
| `CHANGELOG.md` | Modify | Entry under `## [Unreleased]`. |

---

## Task 1: Container stack schema

**Files:**
- Create: `schema/objects/container-stack.schema.json`
- Scratch, in `$env:TEMP\vdx-stack-check\` (not committed): `stack-good.json`, `stack-bad-unknown-field.json`, `stack-bad-missing-required.json`, `stack-bad-empty-loadable-types.json`

**Interfaces:**
- Consumes: nothing.
- Produces: a schema whose `$id` is `https://smdg-org.github.io/vdx-specification/schema/1.0/objects/container-stack.schema.json`, referenced by Task 3. Internal definitions `#/$defs/stack_properties`, `#/$defs/reefer`, `#/$defs/loadable_type`.

- [ ] **Step 1: Create the scratch directory and write the valid fixture**

```powershell
New-Item -ItemType Directory -Force -Path "$env:TEMP\vdx-stack-check" | Out-Null
```

Write `$env:TEMP\vdx-stack-check\stack-good.json`. This is the worked example from §6 of the design document — a deck stack over hatch cover `hc-02`, with two 20ft sub-stacks, the aft one obstructed at its bottom slot:

```json
{
  "iso_row": "08",
  "stowage_location": "deck",
  "hatch_covers_above": [],
  "hatch_covers_below": ["hc-02"],
  "lcg": 267,
  "tcg": -9.996,
  "base_height": 27.538,
  "max_stack_height": 51.342,
  "start_tier": 72,
  "end_tier": 88,
  "max_weight_static": 160,
  "reefer": { "start_tier": 72, "end_tier": 76, "plug_position": "aft" },
  "loadable_types": [
    { "length_in_feet": "20", "iso_bay": "001", "lcg": 270.442, "max_weight_static": 90 },
    { "length_in_feet": "20", "iso_bay": "003", "lcg": 263.558, "max_weight_static": 90, "start_tier": 74 },
    { "length_in_feet": "40", "iso_bay": "002" },
    { "length_in_feet": "45", "iso_bay": "002", "start_tier": 78, "end_tier": 86 }
  ]
}
```

- [ ] **Step 2: Write the three negative fixtures**

`$env:TEMP\vdx-stack-check\stack-bad-unknown-field.json` — a typo inside a loadable type. This is the most important negative case: it proves `unevaluatedProperties: false` composes correctly through `allOf`/`$ref`, which is the single most fragile part of this schema.

```json
{
  "iso_row": "08",
  "stowage_location": "deck",
  "hatch_covers_above": [],
  "hatch_covers_below": [],
  "lcg": 267,
  "tcg": -9.996,
  "base_height": 27.538,
  "max_stack_height": 51.342,
  "start_tier": 72,
  "end_tier": 88,
  "max_weight_static": 160,
  "loadable_types": [
    { "length_in_feet": "40", "iso_bay": "002", "typo_field": 1 }
  ]
}
```

`$env:TEMP\vdx-stack-check\stack-bad-missing-required.json` — `max_weight_static` omitted at stack level:

```json
{
  "iso_row": "08",
  "stowage_location": "deck",
  "hatch_covers_above": [],
  "hatch_covers_below": [],
  "lcg": 267,
  "tcg": -9.996,
  "base_height": 27.538,
  "max_stack_height": 51.342,
  "start_tier": 72,
  "end_tier": 88,
  "loadable_types": [
    { "length_in_feet": "40", "iso_bay": "002" }
  ]
}
```

`$env:TEMP\vdx-stack-check\stack-bad-empty-loadable-types.json` — a stack that can hold nothing:

```json
{
  "iso_row": "08",
  "stowage_location": "deck",
  "hatch_covers_above": [],
  "hatch_covers_below": [],
  "lcg": 267,
  "tcg": -9.996,
  "base_height": 27.538,
  "max_stack_height": 51.342,
  "start_tier": 72,
  "end_tier": 88,
  "max_weight_static": 160,
  "loadable_types": []
}
```

- [ ] **Step 3: Run validation to verify it fails**

The schema does not exist yet, so this must fail. Run from the repository root:

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/objects/container-stack.schema.json -d "$env:TEMP\vdx-stack-check\stack-good.json"
```

Expected: failure — `ajv-cli` cannot read `schema/objects/container-stack.schema.json` because the file does not exist. Non-zero exit code.

- [ ] **Step 4: Write the schema**

Create `schema/objects/container-stack.schema.json` with exactly this content:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://smdg-org.github.io/vdx-specification/schema/1.0/objects/container-stack.schema.json",
  "title": "Container Stack",
  "description": "The fundamental building block of the vessel container arrangement. Capabilities are modeled at stack level; there is no slot object.",
  "type": "object",
  "$defs": {
    "reefer": {
      "title": "Reefer capability",
      "description": "Power supply serving a tier range. Omitted when there are no plugs.",
      "type": "object",
      "properties": {
        "start_tier": {
          "description": "Lowest tier served by the power supply.",
          "type": "integer",
          "minimum": 0
        },
        "end_tier": {
          "description": "Highest tier served by the power supply.",
          "type": "integer",
          "minimum": 0
        },
        "plug_position": {
          "description": "End of the stack where the power supply sits. Plugs never sit on the inner faces of two 20ft sub-stacks, so the stack-level position is sufficient.",
          "enum": ["fore", "aft", "both"]
        }
      },
      "required": ["start_tier", "end_tier", "plug_position"],
      "additionalProperties": false
    },
    "stack_properties": {
      "title": "Shared stack properties",
      "description": "Properties declared on the stack and optionally overridden on a loadable type. An absent property on a loadable type takes the stack's value.",
      "type": "object",
      "properties": {
        "lcg": {
          "description": "Longitudinal centre of gravity, in metres. At stack level this is the 40ft/overall centre.",
          "type": "number"
        },
        "tcg": {
          "description": "Transverse centre of gravity, in metres.",
          "type": "number"
        },
        "base_height": {
          "description": "Height of the stack base above the baseline/keel, in metres.",
          "type": "number"
        },
        "max_stack_height": {
          "description": "Maximum height above the baseline/keel that stowed containers may reach, in metres.",
          "type": "number"
        },
        "start_tier": {
          "description": "Lowest tier of the stack or sub-stack.",
          "type": "integer",
          "minimum": 0
        },
        "end_tier": {
          "description": "Highest tier of the stack or sub-stack.",
          "type": "integer",
          "minimum": 0
        },
        "max_weight_static": {
          "description": "Total mass permitted in the stack or sub-stack, in tonnes. Dynamic sea-condition limits are out of scope.",
          "type": "number",
          "exclusiveMinimum": 0
        },
        "reefer": { "$ref": "#/$defs/reefer" }
      }
    },
    "loadable_type": {
      "title": "Loadable type",
      "description": "One container length capability in one ISO bay. Any shared stack property may be repeated here to override the stack-level value.",
      "type": "object",
      "allOf": [{ "$ref": "#/$defs/stack_properties" }],
      "properties": {
        "length_in_feet": {
          "description": "Container length this entry describes.",
          "enum": ["20", "40", "45"]
        },
        "iso_bay": {
          "description": "The ISO bay this capability occupies.",
          "type": "string",
          "pattern": "^[0-9]{3}$"
        }
      },
      "required": ["length_in_feet", "iso_bay"],
      "unevaluatedProperties": false
    }
  },
  "allOf": [{ "$ref": "#/$defs/stack_properties" }],
  "properties": {
    "iso_row": {
      "description": "ISO row label, zero-padded, preserving the vessel's own labelling.",
      "type": "string",
      "pattern": "^[0-9]{2}$"
    },
    "stowage_location": {
      "description": "Vertical placement of the stack.",
      "enum": ["hold", "deck", "open_hold"]
    },
    "hatch_covers_above": {
      "description": "Identifiers of hatch covers obstructing the stack from above. Empty when there are none.",
      "type": "array",
      "items": { "type": "string" }
    },
    "hatch_covers_below": {
      "description": "Identifiers of hatch covers the stack rests on or is obstructed by from below. Empty when there are none.",
      "type": "array",
      "items": { "type": "string" }
    },
    "loadable_types": {
      "description": "What the stack can hold. A length that is not listed cannot be stowed.",
      "type": "array",
      "minItems": 1,
      "items": { "$ref": "#/$defs/loadable_type" }
    }
  },
  "required": [
    "iso_row",
    "stowage_location",
    "hatch_covers_above",
    "hatch_covers_below",
    "lcg",
    "tcg",
    "base_height",
    "max_stack_height",
    "start_tier",
    "end_tier",
    "max_weight_static",
    "loadable_types"
  ],
  "unevaluatedProperties": false
}
```

- [ ] **Step 5: Run validation to verify the valid fixture passes**

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/objects/container-stack.schema.json -d "$env:TEMP\vdx-stack-check\stack-good.json"
```

Expected output: `stack-good.json valid`, exit code 0.

If this fails, the schema is wrong — fix the schema, not the fixture. The fixture is copied verbatim from the agreed design.

- [ ] **Step 6: Run validation to verify the three negative fixtures are rejected**

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/objects/container-stack.schema.json -d "$env:TEMP\vdx-stack-check\stack-bad-unknown-field.json"
```

Expected: `stack-bad-unknown-field.json invalid`, with one error whose `keyword` is `unevaluatedProperties`, whose `params.unevaluatedProperty` is `typo_field`, at `instancePath: '/loadable_types/0'`.

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/objects/container-stack.schema.json -d "$env:TEMP\vdx-stack-check\stack-bad-missing-required.json"
```

Expected: invalid, with a `required` error naming `max_weight_static`.

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/objects/container-stack.schema.json -d "$env:TEMP\vdx-stack-check\stack-bad-empty-loadable-types.json"
```

Expected: invalid, with a `minItems` error at `instancePath: '/loadable_types'`.

All three MUST be rejected. If any is accepted, the schema is too permissive — fix it and re-run Steps 5 and 6.

- [ ] **Step 7: Commit**

```powershell
git add schema/objects/container-stack.schema.json
git commit -m "feat(schema): add container stack domain object

Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>"
```

---

## Task 2: Hatch cover identifier

**Files:**
- Modify: `schema/objects/hatch-cover.schema.json`
- Scratch, in `$env:TEMP\vdx-stack-check\` (not committed): `hatch-cover-good.json`, `hatch-cover-bad.json`

**Interfaces:**
- Consumes: nothing.
- Produces: hatch-cover objects carry a required string `id`. That value is what `hatch_covers_above` / `hatch_covers_below` reference in Task 1's schema, and what populates the `hatch_covers` array added in Task 3.

This is a deliberately minimal change. The hatch cover stays a stub in every other respect; modelling it fully is separate work with its own sign-off.

- [ ] **Step 1: Write the fixtures**

`$env:TEMP\vdx-stack-check\hatch-cover-good.json`:

```json
{ "id": "hc-02" }
```

`$env:TEMP\vdx-stack-check\hatch-cover-bad.json` — no identifier:

```json
{ "description": "hatch cover without an id" }
```

- [ ] **Step 2: Run validation to show the bad fixture is currently accepted**

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/objects/hatch-cover.schema.json -d "$env:TEMP\vdx-stack-check\hatch-cover-bad.json"
```

Expected: `hatch-cover-bad.json valid`, exit code 0 — the current stub declares no `required`, so it accepts anything. This is the gap being closed.

- [ ] **Step 3: Modify the schema**

Replace the entire contents of `schema/objects/hatch-cover.schema.json` with:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://smdg-org.github.io/vdx-specification/schema/1.0/objects/hatch-cover.schema.json",
  "title": "Hatch Cover",
  "description": "PARTIAL — only the identifier is modeled. The remaining attributes are still to be defined via compare-and-sign-off. See spec/03-arrangement.md.",
  "type": "object",
  "$comment": "Candidate fields from the schema comparison, still to be modeled: covered rows, discharge sequence, weight.",
  "properties": {
    "id": {
      "description": "Stable identifier, unique within the package. Referenced by container stacks via hatch_covers_above and hatch_covers_below.",
      "type": "string",
      "minLength": 1
    }
  },
  "required": ["id"]
}
```

`additionalProperties` is deliberately left open: the object is still a stub and producers may already carry fields that will be modeled later.

- [ ] **Step 4: Run validation to verify both fixtures behave correctly**

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/objects/hatch-cover.schema.json -d "$env:TEMP\vdx-stack-check\hatch-cover-good.json"
```

Expected: `hatch-cover-good.json valid`, exit code 0.

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/objects/hatch-cover.schema.json -d "$env:TEMP\vdx-stack-check\hatch-cover-bad.json"
```

Expected: invalid, with a `required` error naming `id`.

- [ ] **Step 5: Commit**

```powershell
git add schema/objects/hatch-cover.schema.json
git commit -m "feat(schema): add stable id to hatch cover

Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>"
```

---

## Task 3: Wire stacks into the arrangement schema

**Files:**
- Modify: `schema/arrangement.schema.json`
- Scratch, in `$env:TEMP\vdx-stack-check\` (not committed): `arrangement-good.json`, `arrangement-bad-no-stacks.json`

**Interfaces:**
- Consumes: the two object schemas by absolute `$id` — `https://smdg-org.github.io/vdx-specification/schema/1.0/objects/container-stack.schema.json` (Task 1) and `.../objects/hatch-cover.schema.json` (Task 2).
- Produces: `vessel/arrangement.json` documents have a required `stacks` array and an optional `hatch_covers` array. The examples in Task 4 conform to this.

Cross-file `$ref` resolution requires passing every referenced schema with `-r`. That is why the validation commands here and in Task 4 list both object schemas.

- [ ] **Step 1: Write the fixtures**

`$env:TEMP\vdx-stack-check\arrangement-good.json` — one hatch cover and one stack referencing it:

```json
{
  "hatch_covers": [{ "id": "hc-02" }],
  "stacks": [
    {
      "iso_row": "08",
      "stowage_location": "deck",
      "hatch_covers_above": [],
      "hatch_covers_below": ["hc-02"],
      "lcg": 267,
      "tcg": -9.996,
      "base_height": 27.538,
      "max_stack_height": 51.342,
      "start_tier": 72,
      "end_tier": 88,
      "max_weight_static": 160,
      "loadable_types": [{ "length_in_feet": "40", "iso_bay": "002" }]
    }
  ]
}
```

`$env:TEMP\vdx-stack-check\arrangement-bad-no-stacks.json` — the current stub shape, which must stop being valid:

```json
{
  "$comment": "STUB — placeholder arrangement."
}
```

- [ ] **Step 2: Run validation to show the bad fixture is currently accepted**

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/arrangement.schema.json -r schema/objects/container-stack.schema.json -r schema/objects/hatch-cover.schema.json -d "$env:TEMP\vdx-stack-check\arrangement-bad-no-stacks.json"
```

Expected: `arrangement-bad-no-stacks.json valid`, exit code 0 — the current stub schema declares no properties and no `required`, so an arrangement with no stacks passes. This is the gap being closed.

- [ ] **Step 3: Modify the schema**

Replace the entire contents of `schema/arrangement.schema.json` with:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://smdg-org.github.io/vdx-specification/schema/1.0/arrangement.schema.json",
  "title": "VDX Vessel Arrangement",
  "description": "The container arrangement (vessel/arrangement.json). See spec/03-arrangement.md.",
  "type": "object",
  "$comment": "Ship data and the bay/row/tier structure are not yet modeled; only container stacks and hatch cover identifiers are.",
  "properties": {
    "stacks": {
      "description": "All container stacks on the vessel.",
      "type": "array",
      "minItems": 1,
      "items": {
        "$ref": "https://smdg-org.github.io/vdx-specification/schema/1.0/objects/container-stack.schema.json"
      }
    },
    "hatch_covers": {
      "description": "All hatch covers on the vessel. Container stacks reference these by id.",
      "type": "array",
      "items": {
        "$ref": "https://smdg-org.github.io/vdx-specification/schema/1.0/objects/hatch-cover.schema.json"
      }
    }
  },
  "required": ["stacks"]
}
```

`additionalProperties` is left open because ship data and the bay/row/tier structure are still to be added.

- [ ] **Step 4: Run validation to verify both fixtures behave correctly**

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/arrangement.schema.json -r schema/objects/container-stack.schema.json -r schema/objects/hatch-cover.schema.json -d "$env:TEMP\vdx-stack-check\arrangement-good.json"
```

Expected: `arrangement-good.json valid`, exit code 0.

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/arrangement.schema.json -r schema/objects/container-stack.schema.json -r schema/objects/hatch-cover.schema.json -d "$env:TEMP\vdx-stack-check\arrangement-bad-no-stacks.json"
```

Expected: invalid, with a `required` error naming `stacks`.

- [ ] **Step 5: Commit**

```powershell
git add schema/arrangement.schema.json
git commit -m "feat(schema): add stacks and hatch covers to arrangement

Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>"
```

---

## Task 4: Replace the example arrangements

**Files:**
- Modify: `examples/unpacked/minimal-arrangement-only/vessel/arrangement.json`
- Modify: `examples/unpacked/full-with-hydrostatics/vessel/arrangement.json`

**Interfaces:**
- Consumes: the arrangement schema from Task 3 and, transitively, the object schemas from Tasks 1 and 2.
- Produces: two committed example documents that act as the reference payloads for this object until a validation harness exists. Task 5's prose quotes the first stack of the full example.

Both files are currently one-line stubs. Do not touch `examples/packaged/` — it holds only a `.gitkeep`, and `tools/pack.mjs` is unimplemented, so there is nothing to regenerate.

Note on tier numbering used below: hold stacks use low even tiers (02 upward) and deck stacks use tiers from 72 upward. This is what keeps a hold stack and a deck stack in the same row and bay distinguishable.

- [ ] **Step 1: Replace the minimal example**

Write `examples/unpacked/minimal-arrangement-only/vessel/arrangement.json`. This exercises the simplest possible stack: on deck, no reefer, one loadable type, no overrides.

```json
{
  "stacks": [
    {
      "iso_row": "02",
      "stowage_location": "deck",
      "hatch_covers_above": [],
      "hatch_covers_below": ["hc-04"],
      "lcg": 198.75,
      "tcg": 1.268,
      "base_height": 32.15,
      "max_stack_height": 44.85,
      "start_tier": 82,
      "end_tier": 90,
      "max_weight_static": 90,
      "loadable_types": [{ "length_in_feet": "40", "iso_bay": "018" }]
    }
  ],
  "hatch_covers": [{ "id": "hc-04" }]
}
```

- [ ] **Step 2: Replace the full example**

Write `examples/unpacked/full-with-hydrostatics/vessel/arrangement.json`. This exercises every feature of the object: all three `stowage_location` values, `reefer` with each `plug_position`, per-sub-stack `lcg` and `max_weight_static` overrides, an obstructed 20ft sub-stack with its own `start_tier`, a 45ft restricted tier range, a hold stack under two hatch covers, and a stack with no reefer at all.

```json
{
  "stacks": [
    {
      "iso_row": "08",
      "stowage_location": "hold",
      "hatch_covers_above": ["hc-02"],
      "hatch_covers_below": [],
      "lcg": 267,
      "tcg": -9.996,
      "base_height": 2.42,
      "max_stack_height": 26.13,
      "start_tier": 2,
      "end_tier": 16,
      "max_weight_static": 175,
      "loadable_types": [
        { "length_in_feet": "20", "iso_bay": "001", "lcg": 270.442, "max_weight_static": 98 },
        { "length_in_feet": "20", "iso_bay": "003", "lcg": 263.558, "max_weight_static": 98, "start_tier": 4 },
        { "length_in_feet": "40", "iso_bay": "002" }
      ]
    },
    {
      "iso_row": "07",
      "stowage_location": "hold",
      "hatch_covers_above": ["hc-02", "hc-03"],
      "hatch_covers_below": [],
      "lcg": 267,
      "tcg": -8.564,
      "base_height": 2.42,
      "max_stack_height": 26.13,
      "start_tier": 2,
      "end_tier": 16,
      "max_weight_static": 175,
      "loadable_types": [
        { "length_in_feet": "20", "iso_bay": "001", "lcg": 270.442, "max_weight_static": 98 },
        { "length_in_feet": "20", "iso_bay": "003", "lcg": 263.558, "max_weight_static": 98 },
        { "length_in_feet": "40", "iso_bay": "002" }
      ]
    },
    {
      "iso_row": "06",
      "stowage_location": "open_hold",
      "hatch_covers_above": [],
      "hatch_covers_below": [],
      "lcg": 267,
      "tcg": -7.132,
      "base_height": 2.42,
      "max_stack_height": 38.2,
      "start_tier": 2,
      "end_tier": 24,
      "max_weight_static": 190,
      "reefer": { "start_tier": 2, "end_tier": 8, "plug_position": "both" },
      "loadable_types": [
        { "length_in_feet": "40", "iso_bay": "002" },
        { "length_in_feet": "45", "iso_bay": "002", "start_tier": 8, "end_tier": 22 }
      ]
    },
    {
      "iso_row": "08",
      "stowage_location": "deck",
      "hatch_covers_above": [],
      "hatch_covers_below": ["hc-02"],
      "lcg": 267,
      "tcg": -9.996,
      "base_height": 27.538,
      "max_stack_height": 51.342,
      "start_tier": 72,
      "end_tier": 88,
      "max_weight_static": 160,
      "reefer": { "start_tier": 72, "end_tier": 76, "plug_position": "aft" },
      "loadable_types": [
        { "length_in_feet": "20", "iso_bay": "001", "lcg": 270.442, "max_weight_static": 90 },
        { "length_in_feet": "20", "iso_bay": "003", "lcg": 263.558, "max_weight_static": 90, "start_tier": 74 },
        { "length_in_feet": "40", "iso_bay": "002" },
        { "length_in_feet": "45", "iso_bay": "002", "start_tier": 78, "end_tier": 86 }
      ]
    },
    {
      "iso_row": "07",
      "stowage_location": "deck",
      "hatch_covers_above": [],
      "hatch_covers_below": ["hc-02", "hc-03"],
      "lcg": 267,
      "tcg": -8.564,
      "base_height": 27.538,
      "max_stack_height": 51.342,
      "start_tier": 72,
      "end_tier": 88,
      "max_weight_static": 160,
      "reefer": { "start_tier": 72, "end_tier": 78, "plug_position": "fore" },
      "loadable_types": [
        { "length_in_feet": "40", "iso_bay": "002" },
        { "length_in_feet": "45", "iso_bay": "002" }
      ]
    }
  ],
  "hatch_covers": [
    { "id": "hc-02" },
    { "id": "hc-03" }
  ]
}
```

- [ ] **Step 3: Validate both examples**

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/arrangement.schema.json -r schema/objects/container-stack.schema.json -r schema/objects/hatch-cover.schema.json -d examples/unpacked/minimal-arrangement-only/vessel/arrangement.json -d examples/unpacked/full-with-hydrostatics/vessel/arrangement.json
```

Expected: both files reported `valid`, exit code 0.

- [ ] **Step 4: Manually check the prose-only rules**

The schema cannot express rules 2, 3, 4, 5, 6, 8 and 9 from the design document §7. Verify each by reading the two example files:

1. `max_stack_height` is greater than `base_height` in every stack.
2. Every loadable type's tier range sits inside its stack's `start_tier`..`end_tier`.
3. Every loadable type's `max_weight_static` is less than or equal to its stack's.
4. Every `reefer` range sits inside the effective tier range at the level where it is declared.
5. Each `(length_in_feet, iso_bay)` pair appears at most once per stack.
6. Every id in `hatch_covers_above` and `hatch_covers_below` appears in the file's `hatch_covers` array.
7. Every `hold` stack has at least one entry in `hatch_covers_above`; every `open_hold` stack has an empty `hatch_covers_above`.

If an example violates a rule, fix the example — not the rule.

- [ ] **Step 5: Commit**

```powershell
git add examples/unpacked/minimal-arrangement-only/vessel/arrangement.json examples/unpacked/full-with-hydrostatics/vessel/arrangement.json
git commit -m "feat(examples): add container stack arrangements

Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>"
```

---

## Task 5: Specification prose

**Files:**
- Modify: `spec/03-arrangement.md`
- Modify: `spec/README.md` (line 17)

**Interfaces:**
- Consumes: the schema and examples from Tasks 1–4. Every field name and rule in the prose must match them exactly.
- Produces: nothing consumed by later tasks.

- [ ] **Step 1: Replace `spec/03-arrangement.md`**

Sections 3.1 and 3.2 stay stubs — ship data and the bay/row/tier structure are still unmodelled. Replace the whole file with:

````markdown
# 3. Arrangement

> Normative schema:
> [`../schema/arrangement.schema.json`](../schema/arrangement.schema.json).

An arrangement document describes the container-carrying capability of a vessel. It MUST
contain a `stacks` array with at least one container stack, and MAY contain a
`hatch_covers` array.

## 3.1 Ship data

_TODO: identity and high-level attributes. See
[`../schema/objects/ship-data.schema.json`](../schema/objects/ship-data.schema.json)._

## 3.2 Bay / row / tier structure

_TODO: coordinate system and topology. See
[`../schema/objects/bay.schema.json`](../schema/objects/bay.schema.json)._

## 3.3 Conventions

### 3.3.1 Units

Units are normative and are not carried in the data.

| Quantity | Unit |
|---|---|
| `lcg`, `tcg`, `base_height`, `max_stack_height` | metres |
| `max_weight_static` | tonnes |

`base_height` and `max_stack_height` are absolute values measured from the baseline/keel.

### 3.3.2 Field naming

Field names are `snake_case`.

## 3.4 Domain objects

Domain objects are added here one at a time via the compare-and-sign-off workflow.

### 3.4.1 Container stack

See
[`../schema/objects/container-stack.schema.json`](../schema/objects/container-stack.schema.json).

The container stack is the fundamental building block of the container arrangement.
Everything a stowage system needs to know about where and how containers may be placed is
expressed at stack level.

There is deliberately no slot object. A slot has no independent physical reality: a
"reefer slot" is not reefer because of anything intrinsic to the cell, but because the
stack has a power supply at its fore or aft end serving a particular tier range. Modelling
capabilities on the stack keeps the data aligned with the physical vessel.

A stack is a self-contained entry in the `stacks` array. It carries no identifier of its
own; it is identified by `iso_row` together with the ISO bays reachable through its
`loadable_types`. This is unambiguous because ISO tier numbering never overlaps between
hold and deck, so a hold stack and a deck stack in the same row and bay are distinguished
by their tier ranges.

#### Placement

| Field | Type | Required | Description |
|---|---|---|---|
| `iso_row` | string | yes | ISO row label, zero-padded, preserving the vessel's own labelling. |
| `stowage_location` | `hold` \| `deck` \| `open_hold` | yes | Vertical placement of the stack. |
| `hatch_covers_above` | array of string | yes | Identifiers of hatch covers obstructing the stack from above. |
| `hatch_covers_below` | array of string | yes | Identifiers of hatch covers the stack rests on or is obstructed by from below. |

A stack can be obstructed by more than one hatch cover — typically one, occasionally two.
Both arrays MUST be present; an empty array means there are none.

#### Shared properties

The following properties are declared on the stack and MAY be overridden on a loadable
type.

| Field | Type | Description |
|---|---|---|
| `lcg` | number (m) | Longitudinal centre of gravity. At stack level this is the 40ft/overall centre. |
| `tcg` | number (m) | Transverse centre of gravity. |
| `base_height` | number (m) | Height of the stack base above the baseline/keel. |
| `max_stack_height` | number (m) | Maximum height above the baseline/keel that stowed containers may reach. |
| `start_tier` | integer | Lowest tier. |
| `end_tier` | integer | Highest tier. |
| `max_weight_static` | number (t) | Total mass permitted in the stack or sub-stack. |
| `reefer` | object | Reefer capability. Omitted when there are no plugs. |

All of these except `reefer` MUST be present on the stack.

A stack is contiguous by definition: every even tier between `start_tier` and `end_tier`
exists. Structural obstructions are expressed by restricting an individual loadable type,
not by puncturing the stack range.

`max_weight_static` covers the static condition only. Dynamic, sea-condition limits are a
lashing calculation and are out of scope for this specification.

The `reefer` object has three members, all required:

| Field | Type | Description |
|---|---|---|
| `start_tier` | integer | Lowest tier served by the power supply. |
| `end_tier` | integer | Highest tier served by the power supply. |
| `plug_position` | `fore` \| `aft` \| `both` | End of the stack where the power supply sits. |

`plug_position` is stated at stack level and is sufficient there: plugs never sit on the
inner faces of two 20ft sub-stacks, so the stack-level position unambiguously determines
which sub-stack a plug serves.

#### Loadable types

`loadable_types` expresses what the stack can actually do. Each entry describes one
container length in one ISO bay, so each sub-stack can be constrained independently.

| Field | Type | Required | Description |
|---|---|---|---|
| `length_in_feet` | `"20"` \| `"40"` \| `"45"` | yes | Container length this entry describes. |
| `iso_bay` | string | yes | The ISO bay this capability occupies. |
| _any shared property_ | | no | Override of the stack-level value. |

**Absence is prohibition.** A length that is not listed MUST NOT be stowed in the stack.
`loadable_types` MUST contain at least one entry.

**Inheritance.** A shared property absent from a loadable type takes the value declared on
the stack.

Container height is not a dimension of `loadable_types`. High-cube handling follows from
`max_stack_height`; container height is a stowage-planning concern.

#### Validation rules

1. `end_tier` MUST be greater than or equal to `start_tier`.
2. `max_stack_height` MUST be greater than `base_height`.
3. A loadable type's tier range MUST fall within the stack's tier range. Overrides narrow,
   never widen.
4. A loadable type's `max_weight_static` MUST NOT exceed the stack's.
5. `reefer.start_tier` and `reefer.end_tier` MUST fall within the effective tier range at
   the level where `reefer` is declared.
6. The pair (`length_in_feet`, `iso_bay`) MUST be unique within a stack.
7. `loadable_types` MUST contain at least one entry.
8. `hatch_covers_above` and `hatch_covers_below` MUST reference hatch cover identifiers
   present in the package.
9. A `stowage_location` of `hold` implies at least one entry in `hatch_covers_above`; a
   `stowage_location` of `open_hold` implies an empty `hatch_covers_above`.

Rules 1 and 7 are enforced by the schema. Rules 2, 3, 4, 5, 6, 8 and 9 are cross-field or
cross-document; JSON Schema cannot express them, so they are normative prose constraints
that producers MUST satisfy and consumers MAY check.

#### Example

A deck stack over hatch cover `hc-02`, drawn from
[`../examples/unpacked/full-with-hydrostatics/vessel/arrangement.json`](../examples/unpacked/full-with-hydrostatics/vessel/arrangement.json).

```json
{
  "iso_row": "08",
  "stowage_location": "deck",
  "hatch_covers_above": [],
  "hatch_covers_below": ["hc-02"],
  "lcg": 267,
  "tcg": -9.996,
  "base_height": 27.538,
  "max_stack_height": 51.342,
  "start_tier": 72,
  "end_tier": 88,
  "max_weight_static": 160,
  "reefer": { "start_tier": 72, "end_tier": 76, "plug_position": "aft" },
  "loadable_types": [
    { "length_in_feet": "20", "iso_bay": "001", "lcg": 270.442, "max_weight_static": 90 },
    { "length_in_feet": "20", "iso_bay": "003", "lcg": 263.558, "max_weight_static": 90, "start_tier": 74 },
    { "length_in_feet": "40", "iso_bay": "002" },
    { "length_in_feet": "45", "iso_bay": "002", "start_tier": 78, "end_tier": 86 }
  ]
}
```

The aft 20ft sub-stack starts at tier 74 because vessel structure obstructs its bottom
slot, while the fore sub-stack starts at the stack's tier 72. The 45ft capability shares
bay `002` with the 40ft capability but is restricted to tiers 78 to 86.

### 3.4.2 Hatch cover

_PARTIAL — only the identifier is modeled. See
[`../schema/objects/hatch-cover.schema.json`](../schema/objects/hatch-cover.schema.json)._

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string | yes | Stable identifier, unique within the package. Referenced by container stacks. |

The remaining hatch cover attributes are still to be defined.
````

- [ ] **Step 2: Update the table of contents**

In `spec/README.md`, replace this line:

```markdown
| 03 | [Arrangement](03-arrangement.md) | Bay/row/tier structure and domain objects (hatch cover, …) |
```

with:

```markdown
| 03 | [Arrangement](03-arrangement.md) | Bay/row/tier structure and domain objects (container stack, hatch cover, …) |
```

- [ ] **Step 3: Verify the prose matches the schema**

Read `spec/03-arrangement.md` next to `schema/objects/container-stack.schema.json` and confirm:

- Every field named in the prose exists in the schema, spelled identically.
- Every property in the schema appears in the prose.
- The enum values match: `hold`/`deck`/`open_hold`, `fore`/`aft`/`both`, `"20"`/`"40"`/`"45"`.
- The required/optional column matches the schema's `required` arrays.

Fix any mismatch in whichever file is wrong relative to `docs/superpowers/specs/2026-08-09-container-stack-design.md`.

- [ ] **Step 4: Verify the embedded example matches the committed example**

The JSON block under "Example" MUST be identical to the fourth entry of the `stacks` array in `examples/unpacked/full-with-hydrostatics/vessel/arrangement.json` — the `iso_row` `08` deck stack. Compare them field by field. If they have drifted, correct the prose.

- [ ] **Step 5: Commit**

```powershell
git add spec/03-arrangement.md spec/README.md
git commit -m "docs(spec): describe the container stack object

Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>"
```

---

## Task 6: Changelog and cleanup

**Files:**
- Modify: `CHANGELOG.md`

**Interfaces:**
- Consumes: the complete change set from Tasks 1–5.
- Produces: nothing.

- [ ] **Step 1: Add the changelog entry**

In `CHANGELOG.md`, under `## [Unreleased]` → `### Added`, add these bullets after the existing "Initial repository structure" bullet:

```markdown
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
```

No `$id` version path change is needed: 1.0.0 is unreleased and still in development, so
these additive changes accumulate under `## [Unreleased]`.

- [ ] **Step 2: Remove the scratch directory**

```powershell
Remove-Item -Recurse -Force "$env:TEMP\vdx-stack-check"
```

- [ ] **Step 3: Confirm the repository is clean of scratch artefacts**

```powershell
git status --porcelain
```

Expected: only ` M CHANGELOG.md`. No untracked files. If a scratch fixture was accidentally written inside the repository, delete it.

- [ ] **Step 4: Re-run the full validation once more**

```powershell
npx --yes ajv-cli@5 validate --spec=draft2020 -s schema/arrangement.schema.json -r schema/objects/container-stack.schema.json -r schema/objects/hatch-cover.schema.json -d examples/unpacked/minimal-arrangement-only/vessel/arrangement.json -d examples/unpacked/full-with-hydrostatics/vessel/arrangement.json
```

Expected: both files reported `valid`, exit code 0.

- [ ] **Step 5: Commit**

```powershell
git add CHANGELOG.md
git commit -m "docs: record container stack in changelog

Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>"
```

---

## Follow-up work (not in this plan)

- A committed validation harness and a working `.github/workflows/validate.yml`. Open
  question OQ-2 (Node vs Python) must be settled first.
- The full hatch cover model beyond `id`.
- The ship data and bay/row/tier structure objects.
- `tools/pack.mjs` and packaged `.vdx` examples.
