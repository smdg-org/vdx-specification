# Examples

Canonical VDX examples. These are **stubs** during the scaffold stage — concrete payloads
are added once the schemas are defined.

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
