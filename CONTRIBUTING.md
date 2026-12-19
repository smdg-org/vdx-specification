# Contributing to the VDX Vessel Profile Specification

Thank you for helping build the VDX standard. This repository is the normative source of
truth for the specification, so changes follow a deliberate, transparent process.

## Where discussion happens

Design discussion and decisions happen in
[GitHub Discussions](https://github.com/smdg-org/vdx-specification/discussions) of this
repository, under the **lazy-consensus** model:

- A proposal passes if no blocking objection (👎 with a written reason) is raised within
  the stated review window (typically 72 hours; longer when a decision should span a
  sub-group meeting).
- 👍 signals support, 👀 signals acknowledgement without a strong opinion.
- A 👎 without a written reason is not a blocking veto.

Open a Discussion for anything that changes the shape of the standard **before** opening a
pull request.

## The compare-and-sign-off workflow for domain objects

Domain objects (hatch cover, bay, etc.) are modeled one at a time:

1. **Pick an object** and open a *New domain object* issue.
2. **Compare** the business requirements against a draft schema.
3. **Sign off** — the business and technical sub-groups agree the model is correct.
4. **Wire it in** — add `schema/objects/<object>.schema.json` and reference it via `$ref`
   from the relevant package schema; add the corresponding prose and examples.

## Making a change

1. Open (or reference) an issue describing the change. Use the issue templates.
2. Branch from `main`.
3. Make the change:
   - **Schema:** keep schemas modular — one file per package file, one file per domain
     object under `schema/objects/`. Every change to a schema **requires a version bump**,
     sized as [§4.1](spec/04-versioning.md#41-format-version) fixes it: **patch** for
     corrected descriptions or comments that change neither what validates nor any
     normative requirement; **minor** for a backward-compatible addition (an optional
     member, an enumeration value, a new schema file, a relaxed constraint, a SHOULD-level
     recommendation); **major** for any other change (removing or renaming, making a member
     required, tightening a constraint, changing a meaning, unit or datum).
   - **Prose:** update the relevant `spec/NN-*.md` section and the index in
     `spec/README.md`.
   - **Examples:** add or update the unpacked JSON under `examples/unpacked/`, then
     regenerate the packaged `.vdx` with `npm run pack` (do not hand-edit the `.vdx`).
   - **Changelog:** add an entry under `## [Unreleased]` in `CHANGELOG.md`.
4. Open a pull request that links the issue. CI must pass (schemas compile, examples
   validate, packaged examples are up to date).

## Validating schemas locally

Requires Node 20 or newer. Run the same checks CI runs:

```sh
npm ci
npm run validate:schemas   # JSON Schema 2020-12 conformance, strict mode, $ref and $id checks
npm run validate:examples  # example manifests, file hashes and payloads under examples/unpacked/
npm run format:check       # Prettier formatting of schema/**/*.json
npm run pack:check         # committed examples/packaged/*.vdx match their sources
npm run format             # auto-fix formatting
npm run pack               # rebuild examples/packaged/*.vdx
```

`validate:schemas` requires every file under `schema/` to be well-formed JSON, to compile
against the JSON Schema draft 2020-12 meta-schema under Ajv strict mode, to declare a
`$schema`, `$id`, `title` and `description`, to have an `$id` path that matches its
location under `schema/`, and to have all `$ref`s resolve.

`validate:examples` requires every example under `examples/unpacked/` to have a
`manifest.json` that validates against `schema/manifest.schema.json`, whose `files`
inventory lists exactly the files present in the example directory, whose `sha256` values
match the bytes on disk, and whose payloads validate against the schema implied by their
`role`. Roles without a schema (such as `release-notes`) are reported as
explicitly skipped. If you change an example payload, update its manifest hash — you can
get the correct value from the mismatch the script reports.

## Scope — what does not belong here

- **Language bindings** will live in separate SDK repositories, not here.
- **Conformance test vectors**, if published, will live in a separate repository, not here.
- The **domain glossary** is not duplicated here; domain terms carry their established
  industry meaning ([§0.3](spec/00-introduction.md#03-terminology)).

## License

By contributing, you agree that your contributions are licensed under the
[Apache License 2.0](LICENSE).
