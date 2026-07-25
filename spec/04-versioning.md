# 4. Versioning

> **STUB** — content to be drafted.

## 4.1 Format version

_TODO: `format_version` is the version of the VDX specification. Semantic versioning:_

- **Patch** (1.0.x) — clarifications, no schema changes.
- **Minor** (1.x.0) — backwards-compatible additions. **Any new field requires at least a
  minor bump.**
- **Major** (x.0.0) — breaking changes; parsers MUST reject unsupported major versions.

## 4.2 Vessel description version

_TODO: `provenance.version` is the producer's opaque revision identifier, scoped to the
producer and to a single vessel dataset. The `(producer, vessel_ref, version)` triple is
the revision identity; `version` is only comparable when `producer` and `vessel_ref` match._

## 4.3 Schema identity

_TODO: each schema's `$id` is a versioned URL so a package can pin the schema version it
was authored against. Base URL is an open question (GitHub Pages vs. custom domain)._
