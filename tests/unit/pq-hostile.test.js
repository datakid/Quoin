import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { QuoinError } from '../../src/core/errors.js';
import { base64Decode, base64Encode } from '../../src/core/bytes.js';
import { parseXml, applyEdits, textContentEdit } from '../../src/core/xml.js';
import { parseDataMashup, readSection, buildDataMashup } from '../../src/core/pq/datamashup.js';
import { splitSection } from '../../src/core/pq/section.js';
import { parseMetadata } from '../../src/core/pq/metadata.js';
import { DEFAULT_LIMITS } from '../../src/core/limits.js';
import { sha256Bytes } from '../../src/batch/index/hash.js';
import { fixture, generated } from './helpers.js';

const LIMIT_MS = 2000;
const SPREAD = 60;
const EXTREMES = [0, 1, 0x7FFFFFFF, 0x80000000, 0xFFFFFFFD, 0xFFFFFFFE, 0xFFFFFFFF];
const SOURCES = [['external', 'pq_simple.xlsx'], ['external', 'pq_vba_complex.xlsm'], ['external', 'ms_template_query.xlsx'], ['generated', 'big-grid.xlsx'], ['generated', 'csv-query.xlsx'], ['generated', 'long-run.xlsx'], ['generated', 'mixed.xlsm'], ['generated', 'signed.xlsm'], ['generated', 'unsupported.xlsx']];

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

function mashupFields(bytes) {
  const fields = [{ at: 0, name: 'version' }];
  let o = 4;
  for (const name of ['package', 'permissions', 'metadata', 'bindings']) {
    if (o + 4 > bytes.length) break;
    fields.push({ at: o, name: `${name} length` });
    const n = getU32(bytes, o);
    const bodyAt = o + 4;
    if (name === 'package' && bodyAt + n <= bytes.length) fields.push(...zipFields(bytes.subarray(bodyAt, bodyAt + n), bodyAt));
    if (name === 'metadata' && bodyAt + n <= bytes.length) fields.push(...metadataFields(bytes.subarray(bodyAt, bodyAt + n), bodyAt));
    o = bodyAt + n;
  }
  return fields;
}

function metadataFields(meta, base) {
  const fields = [{ at: base, name: 'metadata version' }];
  if (meta.length < 8) return fields;
  fields.push({ at: base + 4, name: 'metadata xml length' });
  const xmlLength = getU32(meta, 4);
  if (8 + xmlLength + 4 <= meta.length) fields.push({ at: base + 8 + xmlLength, name: 'metadata content length' });
  return fields;
}

function zipFields(zip, base) {
  const fields = [];
  let eocd = -1;
  for (let i = zip.length - 22; i >= 0; i--) if (getU32(zip, i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return fields;
  fields.push({ at: base + eocd + 10, name: 'zip entry count', size: 2 }, { at: base + eocd + 12, name: 'zip directory size' }, { at: base + eocd + 16, name: 'zip directory offset' });
  let at = getU32(zip, eocd + 16);
  for (let k = 0; k < 6 && at + 46 <= zip.length && getU32(zip, at) === 0x02014b50; k++) {
    fields.push({ at: base + at + 20, name: `zip entry ${k} compressed size` }, { at: base + at + 24, name: `zip entry ${k} size` }, { at: base + at + 28, name: `zip entry ${k} name length`, size: 2 }, { at: base + at + 30, name: `zip entry ${k} extra length`, size: 2 }, { at: base + at + 42, name: `zip entry ${k} offset` });
    const local = getU32(zip, at + 42);
    if (local + 30 <= zip.length && getU32(zip, local) === 0x04034b50) fields.push({ at: base + local + 18, name: `zip entry ${k} local compressed size` }, { at: base + local + 22, name: `zip entry ${k} local size` });
    at += 46 + zip[at + 28] + (zip[at + 29] << 8) + zip[at + 30] + (zip[at + 31] << 8) + zip[at + 32] + (zip[at + 33] << 8);
  }
  return fields;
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

async function readMashup(bytes) {
  const model = parseDataMashup(bytes);
  const section = await readSection(model);
  splitSection(section.text);
  parseMetadata(model.metadata.xml);
  const rebuilt = await buildDataMashup(model, { text: section.text, bom: section.bom });
  return { model, section, rebuilt, inputLength: bytes.length };
}

function producedBytes({ model, section, rebuilt, inputLength }) {
  const grown = rebuilt.length > Math.max(2 * inputLength, 65536) ? rebuilt.length * DEFAULT_LIMITS.maxRatio : 0;
  return section.text.length + model.metadata.xml.length + model.packageParts.inflatedTotal + grown;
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

async function distinctMashups() {
  const seen = new Map();
  for (const [kind, name] of SOURCES) {
    const wb = await openWorkbook(kind === 'external' ? fixture(name) : generated(name), name);
    if (!wb.mashup || wb.mashup.error) continue;
    const text = parseXml(wb.mashup.text.text, wb.mashup.part).root.text();
    const bytes = base64Decode(text);
    const key = await sha256Bytes(bytes);
    if (!seen.has(key)) seen.set(key, { name, bytes, wb });
  }
  return [...seen.values()];
}

const mashups = await distinctMashups();

test('the fixtures give several different DataMashup parts to attack', () => {
  assert.ok(mashups.length >= 5, `only ${mashups.length}`);
  for (const m of mashups) assert.ok(mashupFields(m.bytes).length >= 8, m.name);
});

for (const m of mashups) {
  test(`pq hostile: ${m.name}: truncation, bit flips and extreme length fields give a refusal with a code or a normal result`, async () => {
    const defects = [];
    const cases = [...truncations(m.bytes), ...bitFlips(m.bytes), ...extremes(m.bytes, mashupFields(m.bytes))];
    assert.ok(cases.length >= 2 * SPREAD + 30);
    for (const c of cases) await probe(defects, `${m.name}: ${c.label}`, () => readMashup(c.bytes), c.bytes.length, producedBytes);
    assert.deepEqual(defects.slice(0, 12), [], `${defects.length} defects`);
  });
}

async function openDamaged(defects, label, file, counts) {
  const started = performance.now();
  try {
    const opened = await openWorkbook(file, 'hostile.xlsx');
    if (opened.sheets.length < 1) defects.push(`${label}: opened with no sheets`);
    if (!opened.mashup) defects.push(`${label}: opened with no query data record`);
    else if (opened.mashup.error) {
      counts.unreadable++;
      if (typeof opened.mashup.error !== 'string' || !opened.mashup.error) defects.push(`${label}: unreadable without a named reason`);
      if (opened.queries.length) defects.push(`${label}: unreadable query data still lists ${opened.queries.length} queries`);
    } else if (!opened.mashup.model || !opened.mashup.section || !opened.mashup.split || !opened.mashup.meta) defects.push(`${label}: readable query data with a missing part`);
    else counts.readable++;
  } catch (e) {
    defects.push(`${label}: rejected with ${e && e.code ? e.code : e && e.constructor && e.constructor.name}`);
  }
  const ms = performance.now() - started;
  if (ms > LIMIT_MS) defects.push(`${label}: took ${Math.round(ms)} ms`);
}

test('pq hostile: a workbook whose DataMashup part is damaged always opens, and names the damage when the query data cannot be read', async () => {
  const defects = [];
  const counts = { unreadable: 0, readable: 0 };
  for (const m of mashups.slice(0, 4)) {
    const doc = parseXml(m.wb.mashup.text.text, m.wb.mashup.part);
    const cases = [...truncations(m.bytes), ...bitFlips(m.bytes)].filter((_, i) => i % 5 === 0);
    for (const c of cases) {
      const pkg = m.wb.pkg.clone();
      await pkg.setText(m.wb.mashup.part, applyEdits(m.wb.mashup.text.text, [textContentEdit(doc.root, base64Encode(c.bytes))]), m.wb.mashup.text);
      const file = await pkg.write({ now: new Date(2026, 10, 14, 10, 0, 0) });
      await openDamaged(defects, `${m.name} in a workbook: ${c.label}`, file, counts);
    }
  }
  assert.deepEqual(defects.slice(0, 12), [], `${defects.length} defects`);
  assert.ok(counts.unreadable > 0, 'no damaged case made the query data unreadable, so the test checks nothing');
});
