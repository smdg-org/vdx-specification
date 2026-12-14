#!/usr/bin/env node
// Deterministically assembles each example under examples/unpacked/<name>/ into
// examples/packaged/<name>.vdx, following spec/01-package-format.md section 1.1.
//
//   node tools/pack.mjs            write every package
//   node tools/pack.mjs --check    verify the committed packages are up to date (CI)
//
// Output is byte-reproducible: manifest.json first, remaining entries sorted by name as
// UTF-8 bytes, a fixed 1980-01-01 00:00 timestamp, the UTF-8 name flag (bit 11) set, no
// extra fields, no directory entries, no data descriptors and no archive comment. Entries
// are stored (method 0) rather than deflated, so the bytes do not depend on the zlib
// version of the Node runtime.

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const unpackedDir = join(root, 'examples', 'unpacked');
const packagedDir = join(root, 'examples', 'packaged');
const check = process.argv.includes('--check');

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

const DOS_TIME = 0x0000; // 00:00:00
const DOS_DATE = 0x0021; // 1980-01-01
const FLAGS = 0x0800; // bit 11: entry name is UTF-8
const VERSION = 20; // 2.0, MS-DOS attribute compatibility

function buildZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(VERSION, 4);
    local.writeUInt16LE(FLAGS, 6);
    local.writeUInt16LE(0, 8); // method: store
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28); // extra field length
    locals.push(local, nameBuf, data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(VERSION, 4); // version made by
    central.writeUInt16LE(VERSION, 6); // version needed
    central.writeUInt16LE(FLAGS, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(DOS_TIME, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    // extra length, comment length, disk number, internal and external attributes: 0
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBuf);

    offset += local.length + nameBuf.length + data.length;
  }

  const centralBuf = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuf, end]);
}

function pack(exampleDir) {
  const names = listFiles(exampleDir).map((f) => relative(exampleDir, f).split(sep).join('/'));
  if (!names.includes('manifest.json')) throw new Error(`${exampleDir}: no manifest.json`);
  const rest = names
    .filter((n) => n !== 'manifest.json')
    .sort((a, b) => Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8')));
  return buildZip(
    ['manifest.json', ...rest].map((name) => ({
      name,
      data: readFileSync(join(exampleDir, ...name.split('/'))),
    })),
  );
}

const examples = readdirSync(unpackedDir, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort();

let failed = false;
if (!check) mkdirSync(packagedDir, { recursive: true });

for (const name of examples) {
  const target = join(packagedDir, `${name}.vdx`);
  const built = pack(join(unpackedDir, name));
  const shown = relative(root, target).split(sep).join('/');
  if (!check) {
    writeFileSync(target, built);
    console.log(`wrote ${shown} (${built.length} bytes)`);
  } else if (!existsSync(target)) {
    console.error(`missing ${shown}`);
    failed = true;
  } else if (!readFileSync(target).equals(built)) {
    console.error(`out of date ${shown}`);
    failed = true;
  } else {
    console.log(`up to date ${shown}`);
  }
}

if (check) {
  const expected = new Set(examples.map((n) => `${n}.vdx`));
  for (const f of existsSync(packagedDir) ? readdirSync(packagedDir) : []) {
    if (f.endsWith('.vdx') && !expected.has(f)) {
      console.error(`stale examples/packaged/${f} has no source under examples/unpacked/`);
      failed = true;
    }
  }
  if (failed) {
    console.error('Run `npm run pack` and commit the result.');
    process.exit(1);
  }
}