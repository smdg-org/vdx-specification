#!/usr/bin/env node
/**
 * Validates every unpacked example package under examples/unpacked/ .
 *
 * This is check 2 of .github/workflows/validate.yml. For each example directory:
 *   1. manifest.json is well-formed JSON and validates against schema/manifest.schema.json
 *   2. every files[].path exists on disk
 *   3. every files[].sha256 matches the actual file contents
 *   4. no file in the example directory is missing from the files[] inventory
 *      (manifest.json itself is never listed — it cannot hash itself)
 *   5. each payload validates against the schema implied by its role, where such a
 *      schema exists; roles without a schema are reported as explicitly skipped
 *
 * Hashes are taken over the bytes on disk. .gitattributes pins `* text=auto eol=lf`,
 * so those bytes are LF-normalised in every checkout, on every platform.
 *
 * All failures are collected and reported; the process exits 1 if any exist.
 */

import { readFile } from 'node:fs/promises';
import { readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_DIR = path.join(REPO_ROOT, 'schema');
const EXAMPLES_DIR = path.join(REPO_ROOT, 'examples', 'unpacked');
const MANIFEST_FILE = 'manifest.json';

/** Manifest `role` -> schema file under schema/, or null when no schema exists yet. */
const ROLE_SCHEMAS = {
  'vessel-arrangement': 'arrangement.schema.json',
  'vessel-hydrostatics': null,
  'release-notes': null,
  'media-photo': null,
  'media-diagram': null,
  extension: null,
};

const failures = [];
const skipped = [];
const fail = (file, message) => failures.push({ file, message });

/** Path relative to the repo root, always with forward slashes. */
const rel = (file) => path.relative(REPO_ROOT, file).split(path.sep).join('/');

/** Recursively collect files under `dir`, as paths relative to `dir` with forward slashes. */
function collectFiles(dir, prefix = '') {
  const found = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = path.join(dir, entry);
    const relative = prefix ? `${prefix}/${entry}` : entry;
    if (statSync(full).isDirectory()) {
      found.push(...collectFiles(full, relative));
    } else {
      found.push(relative);
    }
  }
  return found;
}

/** Recursively collect *.schema.json files, sorted for deterministic output. */
function collectSchemaFiles(dir) {
  const found = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      found.push(...collectSchemaFiles(full));
    } else if (entry.endsWith('.schema.json')) {
      found.push(full);
    }
  }
  return found;
}

// --- Ajv setup ----------------------------------------------------------------
// Mirrors tools/validate-schemas.mjs: every schema is registered up front so that
// cross-file $refs resolve offline, with no network access.
const ajv = new Ajv2020({
  strict: true,
  allErrors: true,
  loadSchema: async (uri) => {
    throw new Error(`Unresolved external $ref: ${uri}`);
  },
});
addFormats(ajv);

/** schema file name relative to schema/ -> $id, so roles can be mapped to compiled schemas. */
const schemaIdsByPath = new Map();
for (const file of collectSchemaFiles(SCHEMA_DIR)) {
  const schema = JSON.parse(await readFile(file, 'utf8'));
  if (typeof schema?.$id !== 'string') continue;
  ajv.addSchema(schema, schema.$id);
  schemaIdsByPath.set(path.relative(SCHEMA_DIR, file).split(path.sep).join('/'), schema.$id);
}

/** Compile a schema by its path under schema/, reporting compilation problems as failures. */
function validatorFor(schemaPath) {
  const id = schemaIdsByPath.get(schemaPath);
  if (id === undefined) {
    fail(`schema/${schemaPath}`, 'Schema not found; cannot validate examples that depend on it.');
    return null;
  }
  try {
    return ajv.getSchema(id);
  } catch (error) {
    fail(`schema/${schemaPath}`, `Failed to compile: ${error.message}`);
    return null;
  }
}

const errorsOf = (validate) =>
  ajv.errorsText(validate.errors, { separator: '\n    - ', dataVar: 'data' });

// --- Collect examples ---------------------------------------------------------
if (!existsSync(EXAMPLES_DIR)) {
  console.error(`No examples directory at ${rel(EXAMPLES_DIR)}. Refusing to pass vacuously.`);
  process.exit(1);
}

const examples = readdirSync(EXAMPLES_DIR)
  .sort()
  .filter((entry) => statSync(path.join(EXAMPLES_DIR, entry)).isDirectory());

if (examples.length === 0) {
  console.error(`No example directories under ${rel(EXAMPLES_DIR)}. Refusing to pass vacuously.`);
  process.exit(1);
}

const validateManifest = validatorFor('manifest.schema.json');

for (const example of examples) {
  const dir = path.join(EXAMPLES_DIR, example);
  const manifestPath = path.join(dir, MANIFEST_FILE);
  const manifestName = rel(manifestPath);

  if (!existsSync(manifestPath)) {
    fail(rel(dir), `Example directory has no ${MANIFEST_FILE}.`);
    continue;
  }

  let manifest;
  try {
    manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch (error) {
    fail(manifestName, `Not well-formed JSON: ${error.message}`);
    continue;
  }

  // --- 1. Manifest against the manifest schema --------------------------------
  if (validateManifest && !validateManifest(manifest)) {
    fail(manifestName, `Does not validate against schema/manifest.schema.json:\n    - ${errorsOf(validateManifest)}`);
  }

  const entries = Array.isArray(manifest.files) ? manifest.files : [];
  const declared = new Set();

  for (const entry of entries) {
    if (typeof entry?.path !== 'string') continue; // already reported by the schema check
    const filePath = entry.path;
    declared.add(filePath);

    if (filePath === MANIFEST_FILE) {
      fail(manifestName, `"${MANIFEST_FILE}" must not list itself in "files".`);
      continue;
    }

    const onDisk = path.join(dir, ...filePath.split('/'));

    // --- 2. Declared file exists ----------------------------------------------
    if (!existsSync(onDisk) || !statSync(onDisk).isFile()) {
      fail(manifestName, `"files" declares "${filePath}", which does not exist in the example.`);
      continue;
    }

    const contents = await readFile(onDisk);

    // --- 3. Declared hash matches the bytes on disk ----------------------------
    const actual = createHash('sha256').update(contents).digest('hex');
    if (entry.sha256 !== actual) {
      fail(
        manifestName,
        `sha256 mismatch for "${filePath}":\n      declared ${entry.sha256}\n      actual   ${actual}`,
      );
    }

    // --- 5. Payload against the schema implied by its role ---------------------
    if (!(entry.role in ROLE_SCHEMAS)) continue; // unknown role: reported by the schema check
    const schemaPath = ROLE_SCHEMAS[entry.role];
    if (schemaPath === null) {
      skipped.push(`${rel(onDisk)} (role "${entry.role}" has no schema yet)`);
      continue;
    }

    let payload;
    try {
      payload = JSON.parse(contents.toString('utf8'));
    } catch (error) {
      fail(rel(onDisk), `Not well-formed JSON: ${error.message}`);
      continue;
    }

    const validatePayload = validatorFor(schemaPath);
    if (validatePayload && !validatePayload(payload)) {
      fail(rel(onDisk), `Does not validate against schema/${schemaPath}:\n    - ${errorsOf(validatePayload)}`);
    }
  }

  // --- 4. No undeclared files in the example directory -------------------------
  for (const present of collectFiles(dir)) {
    if (present === MANIFEST_FILE || declared.has(present)) continue;
    fail(manifestName, `"${present}" exists in the example but is missing from the "files" inventory.`);
  }
}

// --- Report -------------------------------------------------------------------
if (failures.length > 0) {
  console.error(`\n${failures.length} problem(s) found in ${examples.length} example(s):\n`);
  for (const { file, message } of failures) {
    console.error(`  ✗ ${file}\n    ${message}\n`);
  }
  process.exit(1);
}

console.log(`✓ ${examples.length} example(s) validated successfully:`);
for (const example of examples) console.log(`    examples/unpacked/${example}`);
if (skipped.length > 0) {
  console.log('\n  Payloads not schema-validated (no schema for their role yet):');
  for (const note of skipped) console.log(`    - ${note}`);
}
