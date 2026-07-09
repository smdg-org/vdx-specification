# Invalid example — bad SHA-256

**Rule violated:** Every entry in the manifest `files` inventory MUST carry a `sha256` that
matches the actual contents of the referenced file.

**This example:** the manifest declares a `sha256` for `vessel/arrangement.json` that does
not match the file's real hash. A conformant consumer MUST reject it (integrity failure).

> **STUB** — the offending payload files are added once the schemas and package rules are
> defined. This README records the intent so the fixture can be completed later.
