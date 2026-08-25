# 0. Introduction

> **STUB** — content to be drafted. See [`spec/README.md`](README.md) for the table of
> contents.

## 0.1 Purpose

VDX is a portable, self-describing description of a container vessel's cargo-carrying
capability — its structure, its constraints, and its hydrostatic data — carried in a single
file that any tool can read and validate. Carriers, terminals, terminal operating systems,
stowage-planning systems and stability systems all need the same picture of a vessel. VDX
is the artefact they exchange to share it.

One artefact travels between parties in place of a conversion built for each pairing.
Because a package is schema-validated and versioned, a consumer can establish what it holds,
and whether it is well-formed, before acting on it. A profile produced once is usable by
every conforming consumer.

This repository is the normative source for the standard: the specification prose, the JSON
Schemas, and the canonical examples. Conformance is defined against the schemas and the
requirements of [§5](05-conformance.md), never against an implementation. The language SDKs
are generated from these schemas and carry no authority of their own; where an SDK and this
specification disagree, this specification is correct.

## 0.2 Scope

_TODO: what is in and out of scope for this version._

## 0.3 Terminology

_TODO: key terms. The full domain glossary is maintained in the working-group governance
repo and linked here rather than duplicated._

## 0.4 Conformance language

The key words **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, and **MAY** are to be
interpreted as described in RFC 2119 / RFC 8174.

## 0.5 Naming conventions

These conventions apply to **every** VDX schema and example in this repository, not just
the manifest. They are normative.

- **Field names use `snake_case`.** All property (field/attribute) names defined by VDX
  schemas MUST be lower-case `snake_case` — words separated by a single underscore, e.g.
  `format_version`, `vessel_names`, `production_date`, `content_type`. Producers MUST emit
  the exact casing defined by the schema, and schemas validate strictly (a mis-cased key
  such as `formatVersion` or `Format_Version` is an unknown property and MUST fail
  validation).
- **Identifier-system keys are also `snake_case`.** Keys that name an external
  identification system — `imo`, `mmsi`, `callsign`, `eni`, `yardhull`, `lloyds` — are
  lower-cased like every other VDX field name, even though the *values* they hold are
  externally defined codes that preserve their own formatting (e.g. a call-sign value may be
  upper-case). Custom identifier keys use the `<authority>:<code>` namespaced form (see
  [§2.2](02-manifest.md)); the `<authority>` prefix is producer-chosen and its casing is not
  constrained by this rule.
- **Enumerated string *values* are not field names** and follow the casing defined by their
  own field. Where VDX defines a controlled vocabulary of role-like tokens (e.g. the file
  `role` values `vessel-arrangement`, `release-notes`), those tokens use `kebab-case`.

> **Note.** JSON object keys are strings; this convention constrains the names VDX assigns,
> not the JSON syntax. Consumers MUST treat keys case-sensitively.
