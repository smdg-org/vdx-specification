# VDX Introduction Content Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Draft §0.1 Purpose, §0.2 Scope and §0.3 Terminology in `spec/00-introduction.md`, remove the `STUB` banner, and record the change in `CHANGELOG.md`.

**Architecture:** A documentation-only change to one specification file plus a changelog entry. No schemas, examples, or tooling are touched. Each of the three sections is drafted, verified and committed independently; the banner removal is folded into the last section's task because it is only correct once all three are written.

**Tech Stack:** Markdown. Verification is `Select-String` and `Test-Path` in PowerShell — the repository has no markdown linter, and `npm run validate:schemas` covers `schema/` only.

## Global Constraints

- Source of truth for content: `docs/superpowers/specs/2026-08-25-vdx-introduction-design.md`. Do not invent content beyond it.
- Do not modify §0.4 Conformance language or §0.5 Naming conventions.
- Do not modify any other file under `spec/`, `schema/`, `examples/`, or `tools/`.
- Do not renumber sections. The heading `## 0.5 Naming conventions` must stay byte-identical: `spec/README.md` links to its generated anchor `#05-naming-conventions`.
- Prose wraps at 95 columns or less, matching the existing file. Markdown table rows and bare URLs are exempt.
- Follow the existing file's spelling: `metres`, `recognise`, `modeled`, `artefact`.
- Field names appear in `snake_case` (`format_version`, `max_weight_static`) per §0.5.
- Cross-references use relative markdown links to files in the same directory, e.g. `[§5](05-conformance.md)`.
- No `TODO`, `TBD`, or `STUB` markers may remain in `spec/00-introduction.md` when the plan is complete.
- Commit messages follow the existing convention: lower-case type prefix, e.g. `docs: ...`.

---

### Task 1: §0.1 Purpose

**Files:**
- Modify: `spec/00-introduction.md:6-8` (replace the `## 0.1 Purpose` heading's TODO body)

**Interfaces:**
- Consumes: nothing.
- Produces: the voice and vocabulary (`package`, `producer`, `consumer`, `conforming consumer`) that Tasks 2 and 3 reuse. Task 3 defines these terms formally; this task must not contradict those definitions.

- [ ] **Step 1: Confirm the current placeholders are present**

Run:

```powershell
Select-String -Path spec\00-introduction.md -Pattern 'TODO' | Select-Object LineNumber, Line
```

Expected: three matches, on the lines under §0.1, §0.2 and §0.3.

- [ ] **Step 2: Replace the §0.1 body**

Find this text in `spec/00-introduction.md`:

```markdown
## 0.1 Purpose

_TODO: what VDX is and the interoperability problem it solves._
```

Replace it with:

```markdown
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
```

- [ ] **Step 3: Verify the §0.1 placeholder is gone and the link target exists**

Run:

```powershell
Select-String -Path spec\00-introduction.md -Pattern 'what VDX is and the interoperability'
Test-Path spec\05-conformance.md
```

Expected: no match from `Select-String`; `True` from `Test-Path`.

- [ ] **Step 4: Verify prose line width**

Run:

```powershell
Get-Content spec\00-introduction.md | Where-Object { $_.Length -gt 95 } | ForEach-Object { $_.Length }
```

Expected: no output.

- [ ] **Step 5: Commit**

```powershell
git add spec/00-introduction.md
git commit -m "docs: draft the introduction purpose section

Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>"
```

---

### Task 2: §0.2 Scope

**Files:**
- Modify: `spec/00-introduction.md` (replace the `## 0.2 Scope` TODO body)

**Interfaces:**
- Consumes: the voice established in Task 1.
- Produces: the out-of-scope list that later boundary questions cite. Uses bold run-in labels (`**In scope:**`, `**Out of scope.**`, `**Relationship to existing standards.**`) rather than `###` sub-headings, because sub-headings at that depth are numbered elsewhere in this specification (`### 3.3.1 Units`) and an unnumbered one would be inconsistent.

- [ ] **Step 1: Replace the §0.2 body**

Find this text in `spec/00-introduction.md`:

```markdown
## 0.2 Scope

_TODO: what is in and out of scope for this version._
```

Replace it with:

```markdown
## 0.2 Scope

VDX describes a vessel — what it can carry and where — not a voyage and not a stow.

**In scope:**

- Vessel identity and provenance: who produced the description, of which vessel, and in
  which revision.
- The container arrangement: bay, row and tier structure, and the capabilities and
  constraints of each container stack.
- Hydrostatic and stability reference data.
- Supporting media and producer-defined extensions.
- The package format, the manifest, and the versioning rules that make all of the above
  discoverable and validatable.

**Out of scope.** Each exclusion below is deliberate, and the reason is recorded with it,
because an unexplained boundary invites the same argument twice.

- **Stowage plans and cargo data.** VDX describes capability, not occupancy. What is
  actually stowed on a given voyage is carried by BAPLIE and equivalent messages.
- **Dynamic and sea-condition limits.** These are the output of a lashing calculation, as
  [§3.3](03-arrangement.md) already states for `max_weight_static`.
- **Operational state.** Actual loading condition, ballast, draught and voyage particulars
  change from voyage to voyage; a vessel profile does not.
- **Commercial and regulatory data.** Certificates, class records and ownership belong to
  other systems.
- **Transport and API semantics.** How a package is delivered, authenticated or stored is a
  deployment concern, and constraining it here would narrow the ways VDX can be used.
- **Non-container vessel types.** This specification models container-carrying capability
  only.

**Relationship to existing standards.** VDX reuses established standards rather than
replacing them. The bay, row and tier numbering of ISO 9711-1 and the tier conventions of
[SMDG Recommendation 01](https://smdg.org/wp-content/uploads/Recommendations/SMDG-Recommendation-01.pdf)
are adopted as they stand, and are specified in [§3.2](03-arrangement.md). External
identification systems — IMO, MMSI, call sign and others — are referenced by their own
identifiers and are not redefined here. Where an established standard already covers a
concept, VDX cites it and constrains how it is used.
```

- [ ] **Step 2: Verify the §0.2 placeholder is gone and link targets exist**

Run:

```powershell
Select-String -Path spec\00-introduction.md -Pattern 'what is in and out of scope'
Test-Path spec\03-arrangement.md
```

Expected: no match from `Select-String`; `True` from `Test-Path`.

- [ ] **Step 3: Verify the `max_weight_static` claim matches §3.3**

Run:

```powershell
Select-String -Path spec\03-arrangement.md -Pattern 'lashing calculation'
```

Expected: a match reading "Dynamic, sea-condition limits are a lashing calculation and are out of scope for this specification." If it does not match, correct §0.2 to agree with §3.3 rather than the reverse.

- [ ] **Step 4: Verify prose line width**

Run:

```powershell
Get-Content spec\00-introduction.md | Where-Object { $_.Length -gt 95 -and $_ -notmatch '^\|' -and $_ -notmatch 'smdg.org' } | ForEach-Object { $_.Length }
```

Expected: no output. The SMDG Recommendation 01 URL is a single unbreakable token and is exempt, as it already is in `spec/03-arrangement.md`.

- [ ] **Step 5: Commit**

```powershell
git add spec/00-introduction.md
git commit -m "docs: draft the introduction scope section

Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>"
```

---

### Task 3: §0.3 Terminology and removal of the STUB banner

**Files:**
- Modify: `spec/00-introduction.md` (replace the `## 0.3 Terminology` TODO body; delete the `STUB` banner at lines 3–4)

**Interfaces:**
- Consumes: the terms used in Tasks 1 and 2 — `package`, `producer`, `consumer`, `conforming consumer`, `vessel profile`, `revision`.
- Produces: the definitive definitions of those terms. Nothing later depends on this task.

- [ ] **Step 1: Replace the §0.3 body**

Find this text in `spec/00-introduction.md`:

```markdown
## 0.3 Terminology

_TODO: key terms. The full domain glossary is maintained in the working-group governance
repo and linked here rather than duplicated._
```

Replace it with:

```markdown
## 0.3 Terminology

This section defines only the terms this specification uses in a specific, constrained
sense. Domain vocabulary — bay, row, tier, hatch cover, hydrostatics — is not defined here.

| Term | Definition |
|---|---|
| **package** | A `.vdx` archive; the unit of exchange. |
| **manifest** | `manifest.json`, the first entry in a package, describing its contents. |
| **vessel profile** | The complete vessel description carried by one package. |
| **arrangement** | The document describing a vessel's container-carrying capability ([§3](03-arrangement.md)). |
| **domain object** | A modeled entity within a document, such as a container stack or a hatch cover. |
| **producer** | The party that creates a package and is accountable for its contents. |
| **consumer** | Any party that reads a package. |
| **revision** | A producer-scoped version of one vessel's data, distinct from `format_version` ([§4](04-versioning.md)). |
| **conforming producer**, **conforming consumer** | A producer or consumer that satisfies the requirements of [§5](05-conformance.md). |

Domain terminology is maintained by the SMDG VDX Working Group rather than duplicated here.
A link to the published glossary will be added to this section once it is available.
```

- [ ] **Step 2: Remove the STUB banner**

Find this text at the top of `spec/00-introduction.md`, directly below the `# 0. Introduction` heading:

```markdown
> **STUB** — content to be drafted. See [`spec/README.md`](README.md) for the table of
> contents.
```

Delete those two lines and the blank line that follows them, so `# 0. Introduction` is
followed by a single blank line and then `## 0.1 Purpose`.

- [ ] **Step 3: Verify no placeholder markers remain**

Run:

```powershell
Select-String -Path spec\00-introduction.md -Pattern 'TODO|TBD|STUB'
```

Expected: no output.

- [ ] **Step 4: Verify the file opens correctly and link targets exist**

Run:

```powershell
Get-Content spec\00-introduction.md -TotalCount 4
Test-Path spec\03-arrangement.md, spec\04-versioning.md, spec\05-conformance.md
```

Expected: the first four lines are `# 0. Introduction`, an empty line, `## 0.1 Purpose`, an empty line. `Test-Path` returns `True` three times.

- [ ] **Step 5: Verify the §0.5 anchor is intact**

Run:

```powershell
Select-String -Path spec\00-introduction.md -Pattern '^## 0\.5 Naming conventions$'
```

Expected: exactly one match. `spec/README.md` links to `00-introduction.md#05-naming-conventions`, which is generated from this heading; if the match is missing, that link is broken.

- [ ] **Step 6: Verify prose line width**

Run:

```powershell
Get-Content spec\00-introduction.md | Where-Object { $_.Length -gt 95 -and $_ -notmatch '^\|' -and $_ -notmatch 'smdg.org' } | ForEach-Object { $_.Length }
```

Expected: no output.

- [ ] **Step 7: Commit**

```powershell
git add spec/00-introduction.md
git commit -m "docs: draft the introduction terminology section and drop the stub banner

Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>"
```

---

### Task 4: Changelog entry

**Files:**
- Modify: `CHANGELOG.md` (append to the `### Added` list under `## [Unreleased]`)

**Interfaces:**
- Consumes: the content written in Tasks 1–3.
- Produces: nothing.

`CONTRIBUTING.md` step 3 requires a changelog entry for every change, and prose-only changes
are recorded there already — the §0.5 naming-conventions entry is the precedent. No version
bump is required: only schema changes require one.

- [ ] **Step 1: Locate the insertion point**

Run:

```powershell
Select-String -Path CHANGELOG.md -Pattern '^### Changed$' | Select-Object -First 1
```

Expected: one match. The new entry goes immediately before this line, as the last bullet of
the `### Added` list, separated from `### Changed` by one blank line.

- [ ] **Step 2: Add the entry**

Insert this bullet as the final item of the `### Added` list, directly after the
`mix_stow_allowed` bullet that ends `...so a loadable type cannot declare it.`:

```markdown
- **Introduction content** (`spec/00-introduction.md` §0.1–§0.3): purpose, scope and
  terminology, replacing the section stubs. Scope is stated durably rather than per-version
  and records the reason for each exclusion — stowage plans and cargo data, dynamic and
  sea-condition limits, operational state, commercial and regulatory data, transport and API
  semantics, and non-container vessel types — along with how VDX relates to ISO 9711-1 and
  SMDG Recommendation 01. Terminology defines only the terms VDX uses in a constrained sense
  (`package`, `manifest`, `vessel profile`, `arrangement`, `domain object`, `producer`,
  `consumer`, `revision`); domain vocabulary stays with the working group.
```

- [ ] **Step 3: Verify placement**

Run:

```powershell
Select-String -Path CHANGELOG.md -Pattern 'Introduction content' -Context 0,2
```

Expected: the entry appears, and the two lines shown after it are the continuation of the
bullet — not a `### Changed` heading on the very next line.

- [ ] **Step 4: Verify line width**

Run:

```powershell
Get-Content CHANGELOG.md | Where-Object { $_.Length -gt 95 } | ForEach-Object { $_.Length }
```

Expected: no output.

- [ ] **Step 5: Full-file review**

Run:

```powershell
Get-Content spec\00-introduction.md
```

Read the whole file top to bottom. Confirm §0.1 through §0.5 read as one document, that
§0.3's definitions match how §0.1 and §0.2 use those terms, and that no section contradicts
another.

- [ ] **Step 6: Confirm no unintended files changed**

Run:

```powershell
git status --porcelain
git --no-pager diff --stat HEAD
```

Expected: only `CHANGELOG.md` is modified. No changes under `schema/`, `examples/`, or
`tools/`.

- [ ] **Step 7: Commit**

```powershell
git add CHANGELOG.md
git commit -m "docs: changelog entry for the introduction content

Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>"
```
