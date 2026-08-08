#!/usr/bin/env node
/**
 * Validates every JSON Schema under schema/ .
 *
 * Layers enforced (see issue "CI: validate all JSON Schemas in schema/"):
 *   1. Well-formed JSON
 *   2. Valid JSON Schema draft 2020-12 (meta-schema)
 *   3. Ajv strict mode (unknown / ignored / misplaced keywords are errors)
 *   4. Repository conventions ($schema, $id, $id matches file path, title, description)
 *   5. $ref integrity across files
 *
 * Cosmetic formatting (layer 6) is handled separately by `prettier --check`.
 *
 * All failures are collected and reported; the process exits 1 if any exist.
 */

import { readFile } from 'node:fs/promises';
import { readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_DIR = path.join(REPO_ROOT, 'schema');
const META_SCHEMA = 'https://json-schema.org/draft/2020-12/schema';
const ID_BASE = 'https://smdg-org.github.io/vdx-specification/schema/';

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

const failures = [];
const fail = (file, message) => failures.push({ file, message });

/** Path relative to the repo root, always with forward slashes. */
const rel = (file) => path.relative(REPO_ROOT, file).split(path.sep).join('/');

/** Path relative to schema/, always with forward slashes. */
const relToSchemaDir = (file) => path.relative(SCHEMA_DIR, file).split(path.sep).join('/');

const files = collectSchemaFiles(SCHEMA_DIR);

if (files.length === 0) {
  console.error('No *.schema.json files found under schema/. Refusing to pass vacuously.');
  process.exit(1);
}

// --- Layer 1: parse -----------------------------------------------------------
const documents = [];
for (const file of files) {
  const raw = await readFile(file, 'utf8');
  try {
    documents.push({ file, schema: JSON.parse(raw) });
  } catch (error) {
    fail(rel(file), `Not well-formed JSON: ${error.message}`);
  }
}

// --- Layer 4: repository conventions -----------------------------------------
for (const { file, schema } of documents) {
  const name = rel(file);

  if (schema === null || typeof schema !== 'object' || Array.isArray(schema)) {
    fail(name, 'Root of a JSON Schema document must be a JSON object.');
    continue;
  }

  if (schema.$schema !== META_SCHEMA) {
    fail(name, `"$schema" must be exactly "${META_SCHEMA}" (found ${JSON.stringify(schema.$schema)}).`);
  }

  if (typeof schema.$id !== 'string' || schema.$id.length === 0) {
    fail(name, '"$id" is required and must be a non-empty string.');
  } else if (!schema.$id.startsWith(ID_BASE)) {
    fail(name, `"$id" must start with "${ID_BASE}" (found "${schema.$id}").`);
  } else {
    // Strip the "<version>/" segment that follows the base, then compare the
    // remainder with the file's location under schema/.
    const afterBase = schema.$id.slice(ID_BASE.length);
    const slash = afterBase.indexOf('/');
    if (slash === -1) {
      fail(name, `"$id" must contain a version segment, e.g. "${ID_BASE}1.0/${relToSchemaDir(file)}".`);
    } else {
      const version = afterBase.slice(0, slash);
      const idPath = afterBase.slice(slash + 1);
      const expected = relToSchemaDir(file);
      if (idPath !== expected) {
        fail(name, `"$id" path "${idPath}" does not match file location; expected "${ID_BASE}${version}/${expected}".`);
      }
    }
  }

  for (const field of ['title', 'description']) {
    if (typeof schema[field] !== 'string' || schema[field].trim().length === 0) {
      fail(name, `"${field}" is required and must be a non-empty string.`);
    }
  }
}

// --- Layers 2, 3 and 5: meta-schema, strict mode and $ref resolution ----------
const ajv = new Ajv2020({
  strict: true,
  allErrors: true,
  validateSchema: true,
  // Schemas are registered up front so cross-file $refs resolve offline.
  loadSchema: async (uri) => {
    throw new Error(`Unresolved external $ref: ${uri}`);
  },
});
addFormats(ajv);

const registered = [];
for (const { file, schema } of documents) {
  if (typeof schema?.$id !== 'string') continue;
  try {
    ajv.addSchema(schema, schema.$id);
    registered.push({ file, schema });
  } catch (error) {
    fail(rel(file), `Could not register schema with Ajv: ${error.message}`);
  }
}

for (const { file, schema } of registered) {
  const name = rel(file);

  if (!ajv.validateSchema(schema)) {
    const detail = ajv.errorsText(ajv.errors, { separator: '\n    - ', dataVar: 'schema' });
    fail(name, `Does not conform to JSON Schema 2020-12:\n    - ${detail}`);
    continue;
  }

  try {
    ajv.getSchema(schema.$id);
  } catch (error) {
    fail(name, `Failed to compile (strict mode / $ref resolution): ${error.message}`);
  }
}

// --- Report -------------------------------------------------------------------
if (failures.length > 0) {
  console.error(`\n${failures.length} problem(s) found in ${files.length} schema file(s):\n`);
  for (const { file, message } of failures) {
    console.error(`  ✗ ${file}\n    ${message}\n`);
  }
  process.exit(1);
}

console.log(`✓ ${files.length} schema file(s) validated successfully:`);
for (const file of files) console.log(`    ${rel(file)}`);
