# 4. Versioning

VDX carries two independent version numbers. `format_version` is the version of this
specification, and of its schemas, that a package conforms to. `provenance.version` is the
producer's revision of one vessel's data. They change for unrelated reasons and MUST NOT be
compared with each other.

## 4.1 Format version

`format_version` is a [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html)
string `MAJOR.MINOR.PATCH`. Every release of the specification carries one, and every
package declares the one it conforms to ([§2.6](02-manifest.md#26-format-version)). The
increment is fixed by the nature of the change, not chosen by preference.

**Patch** (`1.0.x`) — editorial changes only: corrected wording, clarified intent, fixed
examples, and corrected descriptions or comments in a schema. A patch release MUST NOT
change the set of documents that validate against any schema, and MUST NOT add, remove or
change a normative requirement.

**Minor** (`1.x.0`) — backward-compatible additions. Every package valid under `1.n` MUST
remain valid, with the same meaning, under `1.m` for any m > n. A minor release may:

- add an optional member to an object;
- add a value to an enumeration, including a new file `role`;
- add a new optional document, domain object or schema file;
- relax a constraint, so that more documents validate;
- add a SHOULD-level recommendation.

**Any new member, however small, requires at least a minor version.**

**Major** (`x.0.0`) — every other change. In particular, each of the following is breaking
and requires a new major version:

- removing or renaming a member, enumeration value, role or document;
- making an optional member required;
- tightening a constraint, so that a document valid before no longer validates;
- adding a new MUST-level requirement on producers;
- changing the meaning, unit or datum of an existing member.

A consumer MUST reject a package whose major version it does not support
([§1.3](01-package-format.md#13-forward-compatibility)). Within a supported major version,
a consumer that encounters a higher minor version than it was built for SHOULD validate
against that minor's schema, MUST NOT validate against an older minor's schema, and MUST
ignore what it does not recognise, as set out in
[§1.3](01-package-format.md#13-forward-compatibility) and
[§2.6](02-manifest.md#26-format-version).

Every change to the specification is recorded in
[`CHANGELOG.md`](../CHANGELOG.md), and every release is published as a git tag
`vMAJOR.MINOR.PATCH` with a matching GitHub Release. A published release is never altered;
a correction is a new release.

## 4.2 Vessel description version

`provenance.version` is the producer's revision identifier for one vessel dataset. It is
opaque: VDX does not constrain its format, and a consumer MUST NOT assume it is numeric or
otherwise ordered beyond what the producer documents.

A revision is identified by the **`(producer, vessel_ref, version)` triple**
([§2.4](02-manifest.md#24-provenance)). `version` is comparable only between packages whose
`producer` and `vessel_ref` are both equal; across different producers or different vessel
datasets it carries no relationship at all.

A producer MUST NOT issue the same triple for two packages whose file contents differ;
any change to the data therefore carries a new `version`.

## 4.3 Schema identity

Each schema's `$id` is a stable, versioned URL of the form

```
https://smdg-org.github.io/vdx-specification/schema/<MAJOR>.<MINOR>/<path>
```

where `<path>` is the schema's location under [`schema/`](../schema/) in this repository —
for example `https://smdg-org.github.io/vdx-specification/schema/1.0/manifest.schema.json`
or `…/schema/1.0/objects/container-stack.schema.json`. Cross-file `$ref`s between schemas
are relative, so they resolve against whichever base the `$id` declares.

The version segment is `MAJOR.MINOR` only. Patch releases never change what a schema
accepts ([§4.1](#41-format-version)), so every `1.0.x` package validates against the `1.0`
schemas. A consumer selects the schema set from the `MAJOR.MINOR` of the package's
`format_version`.

The schemas of a released `MAJOR.MINOR` are published at their `$id` URLs and, once
published, their validation behaviour never changes; a patch release may update only their
descriptions and comments. A consumer that receives a package with a higher minor version
than it was built for obtains that minor's schemas from these URLs, or from the
corresponding release of this repository.

The `$schema` member of a manifest or arrangement document, when present, SHOULD be the
`$id` of the schema the document was authored against
([§2.7](02-manifest.md#27-schema-pointer)).
