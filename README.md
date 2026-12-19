# VDX Vessel Profile Specification

**VDX (Vessel Data Exchange)** is an open standard for exchanging container-vessel
description data — bay/row/tier structure and operational constraints —
between terminal operating systems, stowage planning tools, carriers, and terminals.

This repository is the **normative, citable source of truth** for the standard: the
specification prose, the JSON Schemas, canonical examples, and the version history. It is
maintained by the [SMDG](https://smdg.org) VDX Working Group.

> **Status: version 1.0.** This is the first published version of the standard. Changes
> follow the versioning rules of [`spec/04-versioning.md`](spec/04-versioning.md); the
> version history is in [`CHANGELOG.md`](CHANGELOG.md).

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
[`spec/04-versioning.md`](spec/04-versioning.md).

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md). Proposals and decisions are discussed in
[GitHub Discussions](https://github.com/smdg-org/vdx-specification/discussions) under the
lazy-consensus model.

## License

Licensed under the [Apache License 2.0](LICENSE).
