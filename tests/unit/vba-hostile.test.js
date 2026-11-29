import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { QuoinError } from '../../src/core/errors.js';
import { readCfb } from '../../src/core/vba/cfb-read.js';
import { decompress } from '../../src/core/vba/ovba-decompress.js';
import { readVbaProject } from '../../src/core/vba/vba-project.js';
import { writeVbaProject } from '../../src/core/vba/writeback.js';
import { DEFAULT_LIMITS } from '../../src/core/limits.js';
import { sha256Bytes } from '../../src/batch/index/hash.js';
import { fixture, generated } from './helpers.js';

const LIMIT_MS = 2000;
const SPREAD = 60;
const EXTREMES = [0, 1, 0x7FFFFFFF, 0x80000000, 0xFFFFFFFD, 0xFFFFFFFE, 0xFFFFFFFF];
const WORKBOOKS = [['external', 'pq_vba_complex.xlsm'], ['external', 'xw_button07.xlsm'], ['external', 'xw_macro01.xlsm'], ['external', 'xw_macro02.xlsm'], ['external', 'xw_macro03.xlsm'], ['external', 'xw_macro04.xlsm'], ['generated', 'mixed.xlsm'], ['generated', 'signed.xlsm']];
const BINS = ['xw_vbaProject01.bin', 'xw_vbaProject02.bin', 'xw_vbaProject03.bin', 'xw_vbaProject04.bin', 'xw_vbaProject05.bin'];

const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const getU32 = (b, o) => view(b).getUint32(o, true);
const setU32 = (b, o, v) => view(b).setUint32(o, v >>> 0, true);

function truncations(bytes) {
  return Array.from({ length: SPREAD }, (_, i) => ({ label: `truncated to ${Math.floor((i * bytes.length) / SPREAD)} bytes`, bytes: bytes.slice(0, Math.floor((i * bytes.length) / SPREAD)) }));
}

function bitFlips(bytes) {
  return Array.from({ length: SPREAD }, (_, i) => {
    const at = Math.floor(((i + 0.5) * bytes.length) / SPREAD);
    const out = bytes.slice();
    out[at] ^= 1 << (i % 8);
    return { label: `bit ${i % 8} of byte ${at} flipped`, bytes: out };
  });
}

function cfbFields(bytes) {
  const shift = bytes[30];
  const size = 1 << shift;
  const at = (n) => (n + 1) * size;
  const fields = [26, 28, 30, 32, 40, 44, 48, 56, 60, 64, 68, 72, 76, 80, 84, 88].map((o) => ({ at: o, name: `header ${o}`, size: o === 26 || o === 28 || o === 30 || o === 32 ? 2 : 4 }));
  const fatSectors = [];
  for (let k = 0; k < Math.min(getU32(bytes, 44), 109); k++) fatSectors.push(getU32(bytes, 76 + 4 * k));
  const fat = (n) => {
    const sector = fatSectors[Math.floor(n / (size / 4))];
    return sector === undefined || at(sector) + 4 * (n % (size / 4)) + 4 > bytes.length ? null : getU32(bytes, at(sector) + 4 * (n % (size / 4)));
  };
  const chain = (start) => {
    const list = [];
    for (let s = start, guard = 0; s !== undefined && s !== null && s < 0xFFFFFFF0 && guard < 64; guard++) {
      list.push(s);
      s = fat(s);
    }
    return list;
  };
  for (let k = 0; k < 24 && fatSectors.length; k++) fields.push({ at: at(fatSectors[0]) + 4 * k, name: `FAT entry ${k}` });
  const dir = chain(getU32(bytes, 48));
  let entry = 0;
  for (const s of dir) {
    for (let i = 0; i < size / 128 && entry < 12; i++, entry++) {
      const base = at(s) + 128 * i;
      for (const [o, name, width] of [[64, 'name length', 2], [68, 'left', 4], [72, 'right', 4], [76, 'child', 4], [116, 'start', 4], [120, 'size', 4], [124, 'size high', 4]]) fields.push({ at: base + o, name: `directory entry ${entry} ${name}`, size: width });
    }
  }
  const mini = chain(getU32(bytes, 60));
  for (let k = 0; k < 16 && mini.length; k++) fields.push({ at: at(mini[Math.floor(k / (size / 4))] ?? mini[0]) + 4 * (k % (size / 4)), name: `MiniFAT entry ${k}` });
  return fields.filter((f) => f.at + (f.size || 4) <= bytes.length);
}

function extremes(bytes, fields) {
  const out = [];
  for (const f of fields) {
    for (const value of EXTREMES) {
      const copy = bytes.slice();
      if (f.size === 2) {
        copy[f.at] = value & 0xFF;
        copy[f.at + 1] = (value >>> 8) & 0xFF;
      } else setU32(copy, f.at, value);
      out.push({ label: `${f.name} set to ${value}`, bytes: copy });
    }
  }
  return out;
}

function chunkFields(container) {
  const fields = [];
  let pos = 1;
  for (let k = 0; k < 40 && pos + 2 <= container.length; k++) {
    fields.push(pos);
    pos += (container[pos] | (container[pos + 1] << 8)) % 0x1000 + 3;
  }
  return fields;
}

async function probe(defects, label, run, inputLength, measure) {
  const started = performance.now();
  let result = null;
  let error = null;
  try {
    result = await run();
  } catch (e) {
    error = e;
  }
  const ms = performance.now() - started;
  if (error && !(error instanceof QuoinError && typeof error.code === 'string' && error.code)) defects.push(`${label}: uncaught ${error && error.constructor && error.constructor.name}: ${String(error && error.message).slice(0, 100)}`);
  if (ms > LIMIT_MS) defects.push(`${label}: took ${Math.round(ms)} ms`);
  if (result && measure) {
    const size = measure(result);
    const bound = Math.max(DEFAULT_LIMITS.maxRatio * inputLength, DEFAULT_LIMITS.ratioFloorBytes);
    if (size > bound) defects.push(`${label}: produced ${size} bytes from ${inputLength}`);
  }
}

async function distinctCompoundFiles() {
  const seen = new Map();
  const add = async (name, bytes) => {
    const key = await sha256Bytes(bytes);
    if (!seen.has(key)) seen.set(key, { name, bytes });
  };
  for (const name of BINS) await add(name, fixture(name));
  for (const [kind, name] of WORKBOOKS) {
    const wb = await openWorkbook(kind === 'external' ? fixture(name) : generated(name), name);
    if (wb.vba && wb.vba.part) await add(`${name} (${wb.vba.part})`, new Uint8Array(await wb.pkg.bytes(wb.vba.part)));
  }
  return [...seen.values()];
}

const files = await distinctCompoundFiles();

const readAndRewrite = async (bytes) => {
  const project = readVbaProject(bytes);
  const rewritten = project.writable ? writeVbaProject(project, new Map()) : null;
  return { project, rewritten };
};

const producedBytes = ({ project, rewritten }) => project.modules.reduce((n, m) => n + (m.text ? m.text.length : 0), 0) + (rewritten ? rewritten.length : 0);

test('the fixtures give several different compound files to attack, each with enough fields to set', () => {
  assert.ok(files.length >= 5, `only ${files.length}`);
  for (const f of files) assert.ok(cfbFields(f.bytes).length >= 60, `${f.name}: ${cfbFields(f.bytes).length} fields`);
});

for (const f of files) {
  test(`vba hostile: ${f.name}: truncation, bit flips and extreme sector and length fields give a refusal with a code or a normal result`, async () => {
    const defects = [];
    const cases = [...truncations(f.bytes), ...bitFlips(f.bytes), ...extremes(f.bytes, cfbFields(f.bytes))];
    assert.ok(cases.length >= 2 * SPREAD + 240);
    for (const c of cases) {
      await probe(defects, `${f.name}: ${c.label}`, () => readCfb(c.bytes), c.bytes.length, null);
      await probe(defects, `${f.name}: ${c.label}: project`, () => readAndRewrite(c.bytes), c.bytes.length, producedBytes);
    }
    assert.deepEqual(defects.slice(0, 12), [], `${defects.length} defects`);
  });

  test(`vba hostile: ${f.name}: the compressed streams inside refuse truncation, bit flips and extreme chunk headers with a code`, async () => {
    const defects = [];
    const cfb = readCfb(f.bytes);
    const project = readVbaProject(f.bytes);
    const streams = [cfb.find('VBA/dir').data];
    for (const m of project.modules) {
      const node = cfb.find(`VBA/${m.streamName}`);
      if (node && node.data && m.offset !== undefined) streams.push(node.data.subarray(m.offset));
    }
    for (const [k, container] of streams.entries()) {
      const cases = [...truncations(container), ...bitFlips(container)];
      for (const at of chunkFields(container)) for (const value of [0, 0x0FFF, 0x8FFF, 0xB000, 0xFFFF]) {
        const copy = container.slice();
        copy[at] = value & 0xFF;
        copy[at + 1] = (value >>> 8) & 0xFF;
        cases.push({ label: `chunk header at ${at} set to ${value}`, bytes: copy });
      }
      for (const c of cases) await probe(defects, `${f.name}: stream ${k}: ${c.label}`, () => decompress(c.bytes), c.bytes.length, (out) => out.length);
    }
    assert.ok(streams.length >= 2, `${f.name}: ${streams.length} streams`);
    assert.deepEqual(defects.slice(0, 12), [], `${defects.length} defects`);
  });
}
