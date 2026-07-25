# 0. Introduction

> **STUB** — content to be drafted. See [`spec/README.md`](README.md) for the table of
> contents.

## 0.1 Purpose

_TODO: what VDX is and the interoperability problem it solves._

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
