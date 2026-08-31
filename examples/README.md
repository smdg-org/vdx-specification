# Examples

Canonical VDX examples. Both examples carry real, schema-valid content for their
`manifest.json` and `vessel/arrangement.json`.

## The examples

- **`minimal-arrangement-only`** — a grid-only profile: container stacks with stowage
  locations only, no geometry, no weight limits, no hatch covers.
- **`full-with-hydrostatics`** — geometry, weight limits, reefer capability, hatch covers and
  a cover dependency.

Two files are still stubs, because the content they need does not exist yet:

- `full-with-hydrostatics/vessel/hydrostatics.json` — a placeholder pending
  `hydrostatics.schema.json`.
- `full-with-hydrostatics/release-notes.md` — placeholder text.

## Layout

```
examples/
├── unpacked/    Packages that MUST validate. Committed as unpacked JSON (the source of truth).
└── packaged/    Assembled .vdx archives, generated from the sources above by tools/pack.mjs.
```

## Conventions

- The **unpacked JSON under `unpacked/` is the source of truth** — readable and
  diffable in git.
- The `.vdx` files under `packaged/` are **generated, not hand-edited**. Rebuild them with
  `node tools/pack.mjs` and let CI verify they match their sources.
