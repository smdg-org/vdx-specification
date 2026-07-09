#!/usr/bin/env node
// tools/pack.mjs — STUB
//
// Deterministically assemble the unpacked example directories under examples/valid/ and
// examples/invalid/ into .vdx ZIP archives written to examples/packaged/.
//
// Requirements for the real implementation:
//   - `manifest.json` MUST be the first entry in each archive.
//   - Deterministic output: fixed entry order, no timestamps, stable compression — so that
//     re-running produces byte-identical archives and CI can diff them.
//   - Also used by CI to verify committed examples/packaged/*.vdx match their sources.
//
// Runtime is assumed to be Node (see open question OQ-2: Node vs. Python). No dependency
// has been committed yet; a ZIP library or a stdlib approach will be chosen when this is
// implemented.
//
// Usage (planned):
//   node tools/pack.mjs            # pack all examples
//   node tools/pack.mjs --check    # verify committed .vdx are up to date (CI)

console.error('tools/pack.mjs is not yet implemented (repository scaffold stage).');
process.exit(1);
