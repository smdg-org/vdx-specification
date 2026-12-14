# Examples

Canonical VDX examples. Both examples carry real, schema-valid content for their
`manifest.json` and `vessel/arrangement.json`.

## The examples

- **`minimal-arrangement-only`** — a grid-only profile: container stacks with stowage
  locations only, no geometry, no weight limits, no hatch covers.
- **`full-arrangement`** — geometry, weight limits, reefer capability, hatch covers and
  a cover dependency.

One file is still a stub, because the content it needs does not exist yet:

- `full-arrangement/release-notes.md` — placeholder text.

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
  `npm run pack` after changing anything under `unpacked/`; CI runs `npm run pack:check`
  and fails if a committed package differs from what its sources produce.
- Packages are byte-reproducible ([§1.1.4](../spec/01-package-format.md#114-determinism)):
  `manifest.json` first, the other entries sorted by name, a fixed timestamp, and entries
  stored uncompressed so the bytes do not depend on the zlib version of the runtime.
