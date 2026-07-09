# Invalid example — missing manifest

**Rule violated:** A VDX package MUST contain a `manifest.json`, and it MUST be the first
entry in the ZIP archive.

**This example:** contains vessel data under `vessel/` but no `manifest.json`. A conformant
consumer MUST reject it.

> **STUB** — the offending payload files are added once the schemas and package rules are
> defined. This README records the intent so the fixture can be completed later.
