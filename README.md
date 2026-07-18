# VDX VesselProfile Specification

**VDX (Vessel Data Exchange)** is an open standard for exchanging container-vessel
description data — bay/row/tier structure, operational constraints, and hydrostatic data —
between terminal operating systems, stowage planning tools, carriers, and terminals.

This repository is the **normative, citable source of truth** for the standard: the
specification prose, the JSON Schemas, canonical examples, and the version history. It is
maintained by the [SMDG](https://smdg.org) VDX Working Group.

> **Status: early development.** The structure is in place; the normative content is being
> filled in incrementally as the working group models each domain object. Files marked as
> stubs are placeholders. Nothing here is stable until the first tagged `1.0.0` release.

## What's in this repository

```
spec/       Normative specification prose (Markdown, one file per section)
schema/     JSON Schemas — modular, wired together with $ref
examples/   Canonical examples: unpacked JSON sources and packaged (.vdx)
tools/      Small utilities (e.g. building .vdx packages from example sources)
```

Start with [`spec/README.md`](spec/README.md) — the master table of contents for the
specification.

## The `.vdx` package

A VDX package is a ZIP archive with the `.vdx` extension containing a `manifest.json`
(always the first entry), vessel data files under `vessel/`, and optional media and
extensions. The manifest enables discovery and validation without unpacking the full
archive. See [`spec/01-package-format.md`](spec/01-package-format.md).

## Versioning

The specification is versioned with [Semantic Versioning](https://semver.org). Released
versions are published as **git tags and GitHub Releases** — `main` always holds the
current working version. Any new field bumps the version (additive change → minor;
breaking change → major). See [`CHANGELOG.md`](CHANGELOG.md) and
[`spec/05-versioning.md`](spec/05-versioning.md).

## Related repositories

| Repository | Purpose |
|---|---|
| `vdx-specification` | This repo — the normative standard |
| `vdx-sdk-dotnet` / `vdx-sdk-java` / `vdx-sdk-typescript` | Language SDKs generated from these schemas |
| `vdx-conformance-suite` | Language-agnostic conformance test vectors |
| [`Vessel-profile`](https://github.com/smdg-org/Vessel-profile) | Working-group repo and GitHub Discussions |

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md). Proposals and decisions are discussed in
[GitHub Discussions](https://github.com/smdg-org/Vessel-profile/discussions) under the
lazy-consensus model.

## License

Licensed under the [Apache License 2.0](LICENSE).
