# Examples

Canonical VDX examples. These are **stubs** during the scaffold stage — concrete payloads
are added once the schemas are defined.

## Layout

```
examples/
├── valid/       Packages that MUST validate. Committed as unpacked JSON (the source of truth).
├── invalid/     Packages that MUST be rejected. Each carries a README naming the rule it breaks.
└── packaged/    Assembled .vdx archives, generated from the sources above by tools/pack.mjs.
```

## Conventions

- The **unpacked JSON under `valid/` and `invalid/` is the source of truth** — readable and
  diffable in git.
- Each `invalid/` case includes a `README.md` stating exactly which rule it violates, so it
  doubles as a negative conformance fixture.
- The `.vdx` files under `packaged/` are **generated, not hand-edited**. Rebuild them with
  `node tools/pack.mjs` and let CI verify they match their sources.
