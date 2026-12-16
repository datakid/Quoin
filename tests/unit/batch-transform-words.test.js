import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { readZip } from '../../src/core/zip-read.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { executeTransform } from '../../src/batch/execute/transform.js';
import { failedResult } from '../../src/batch/execute/collect.js';
import { reportRows } from '../../src/app/outputs.js';
import { errorMessage, S } from '../../src/ui/strings.js';
import { writeThroughPicker } from '../../src/app/file-save.js';
import { fixture } from './helpers.js';
import * as h from '../fixtures/generators/hostile.js';

const NOW = '2026-11-14T10:00:00.000Z';
const CURRENT = 'Excel.CurrentWorkbook(){[Name="{unit.name}"]}[Content]';
const PQ = fixture('pq_simple.xlsx');
const ONE = '#table({"A"}, {{1}})';

const recipeOf = (m, output = { mode: 'newFile' }, extra = {}) => parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope: { type: 'tables', match: 'all' }, query: { source: 'inline', m }, output, ...extra })).recipe;

async function rowsFor(name, bytes, recipe, { runBytes, limits, hooks } = {}) {
  const meta = { id: 'f0001', name, relPath: name, size: bytes.length };
  const ix = await indexWorkbook(bytes, meta, limits ? { limits } : undefined);
  const plan = resolvePlan(recipe, [ix], { now: NOW });
  const results = new Map();
  for (const fp of plan.files) {
    if (fp.skipped) continue;
    let wb;
    try {
      wb = await openWorkbook(runBytes || bytes, name);
    } catch (e) {
      results.set(fp.fileId, failedResult(meta, fp, e, { runId: 'r1' }));
      continue;
    }
    results.set(fp.fileId, await executeFile(wb, fp, { now: NOW, recipe, meta: ix, runId: 'r1', ...hooks }));
  }
  return { rows: reportRows(plan, [ix], results, 'r1'), plan };
}

const firstRow = async (...args) => (await rowsFor(...args)).rows[0];

function inWords(row, code, verdict) {
  assert.equal(row.reason_code, code);
  assert.equal(row.verdict, verdict);
  assert.equal(row.reason, errorMessage(code), code);
  assert.notEqual(row.reason, S.readFailed, code);
  assert.equal(/[{}]/.test(row.reason), false, code);
  assert.notEqual(row.reason, code);
  assert.match(row.reason, /^[A-Z].{24,}[.]$/, code);
}

const FILE_CASES = [
  ['file.unsupportedExtension', 'old.xls', () => new Uint8Array([1, 2, 3])],
  ['file.lockFile', '~$a.xlsx', () => new Uint8Array([1, 2, 3])],
  ['file.xls', 'a.xlsx', () => h.xlsLike()],
  ['file.xlsb', 'a.xlsx', () => h.xlsbLike()],
  ['file.ods', 'a.xlsx', () => h.odsLike()],
  ['file.strict', 'a.xlsx', () => h.strictWorkbook()],
  ['file.encrypted', 'a.xlsx', () => h.encryptedOffice()],
  ['file.encrypted', 'a.xlsx', () => h.zipEncrypted()],
  ['file.notWorkbook', 'a.xlsx', () => h.notAWorkbook()],
  ['file.notWorkbook', 'a.xlsx', () => h.zipNoEocd()]
];

test('S11: every refusal of a file at indexing is a row whose words are its own sentence', async () => {
  for (const [code, name, make] of FILE_CASES) {
    const bytes = await make();
    inWords(await firstRow(name, bytes, recipeOf(CURRENT)), code, code === 'file.unsupportedExtension' || code === 'file.lockFile' ? 'skipped' : 'refused');
  }
});

test('S11: a file over the size limit, and one that expands past the limits, are rows with the too-large sentence', async () => {
  inWords(await firstRow('a.xlsx', PQ, recipeOf(CURRENT), { limits: { maxFileBytes: 10 } }), 'file.tooLarge', 'refused');
  inWords(await firstRow('a.xlsx', await h.zipBomb(), recipeOf(CURRENT)), 'file.tooLarge', 'refused');
});

function rebuilt(patch) {
  const zip = readZip(PQ);
  return Promise.all(zip.entries.map(async (e) => ({ name: e.name, data: await e.read() }))).then((entries) => patch(entries));
}
const first = (entries, name) => entries.find((e) => e.name === name);
const u32 = (bytes, o, v) => new DataView(bytes.buffer, bytes.byteOffset).setUint32(o, v, true);
const centralOf = (bytes, name) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  let eocd = bytes.length - 22;
  while (view.getUint32(eocd, true) !== 0x06054b50) eocd -= 1;
  let o = view.getUint32(eocd + 16, true);
  while (o < eocd) {
    const len = view.getUint16(o + 28, true);
    if (new TextDecoder().decode(bytes.subarray(o + 46, o + 46 + len)) === name) return o;
    o += 46 + len + view.getUint16(o + 30, true) + view.getUint16(o + 32, true);
  }
  throw new Error(`no central entry ${name}`);
};

const DAMAGES = {
  'zip.crc': () => rebuilt((es) => { first(es, '[Content_Types].xml').crc = 123; return h.rawZip(es); }),
  'zip.size': () => rebuilt((es) => { first(es, '[Content_Types].xml').size = first(es, '[Content_Types].xml').data.length + 1; return h.rawZip(es); }),
  'zip.range': () => rebuilt((es) => { const bytes = h.rawZip(es); u32(bytes, centralOf(bytes, '[Content_Types].xml') + 20, 0x7ffffff0); return bytes; }),
  'zip.local': () => rebuilt((es) => { const bytes = h.rawZip(es); u32(bytes, centralOf(bytes, '[Content_Types].xml') + 42, 3); return bytes; }),
  'zip.inflate': () => rebuilt((es) => { const e = first(es, '[Content_Types].xml'); e.method = 8; e.compressed = new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff]); return h.rawZip(es); }),
  'zip.method': () => rebuilt((es) => { first(es, '[Content_Types].xml').method = 12; return h.rawZip(es); }),
  'zip.duplicate': () => rebuilt((es) => h.rawZip([...es, { name: first(es, '[Content_Types].xml').name.toUpperCase(), data: new Uint8Array(1) }])),
  'zip.name': () => rebuilt((es) => h.rawZip([...es, { name: '../evil.txt', data: new Uint8Array(1) }])),
  'zip.central': () => rebuilt((es) => h.rawZip(es, { eocdPatch: (e) => u32(e, 16, 3) })),
  'zip.zip64': () => rebuilt((es) => h.rawZip(es, { eocdPatch: (e) => { e[10] = 0xff; e[11] = 0xff; } })),
  'zip.encrypted': () => rebuilt((es) => h.rawZip(es.map((e) => ({ ...e, flags: 1 }))))
};

test('S11: a workbook damaged after it was indexed fails with the words of the damage, not a code', async () => {
  const seen = [];
  for (const [code, damage] of Object.entries(DAMAGES)) {
    const row = await firstRow('pq_simple.xlsx', PQ, recipeOf(CURRENT), { runBytes: await damage() });
    seen.push(row.reason_code);
    inWords(row, row.reason_code, 'failed');
    assert.equal(row.reason_code, code, code);
  }
  assert.equal(new Set(seen).size, Object.keys(DAMAGES).length);
});

test('S11: a part that is not XML, and a part with a DOCTYPE, fail with their own words', async () => {
  const bad = await rebuilt((es) => { first(es, 'xl/workbook.xml').data = new TextEncoder().encode('<workbook'); return h.rawZip(es); });
  inWords(await firstRow('pq_simple.xlsx', PQ, recipeOf(CURRENT), { runBytes: bad }), 'xml.parse', 'failed');
  const doctype = await rebuilt((es) => { first(es, 'xl/workbook.xml').data = new TextEncoder().encode('<?xml version="1.0"?><!DOCTYPE x [<!ENTITY a "b">]><workbook/>'); return h.rawZip(es); });
  inWords(await firstRow('pq_simple.xlsx', PQ, recipeOf(CURRENT), { runBytes: doctype }), 'xml.doctype', 'failed');
});

test('S11: a unit that cannot run is a row that says why, in the words of the query or of the app', async () => {
  const run = (m, extra) => firstRow('pq_simple.xlsx', PQ, recipeOf(m, undefined, extra));
  const parse = await run('let');
  assert.deepEqual([parse.verdict, parse.reason_code, parse.reason], ['failed', 'unit.parse', 'Expected a variable name after "let". (line 1, column 4)']);
  const error = await run('error "boom"');
  assert.deepEqual([error.verdict, error.reason_code, error.reason], ['failed', 'unit.error', 'boom']);
  const missing = await run(`Table.SelectColumns(${CURRENT}, {"Nope"})`);
  assert.deepEqual([missing.verdict, missing.reason_code, missing.reason], ['skipped', 'skip.missingColumn', "The column 'Nope' of the table wasn't found."]);
  assert.equal((await run('1')).reason, 'The query returned a value of type number, not a table, so there is nothing to write for this sheet or table.');
  assert.equal((await run('List.Numbers(1, 5)')).reason, 'The query returned a value of type list, not a table, so there is nothing to write for this sheet or table.');
  assert.equal((await run('Web.Contents("http://example.com")')).reason, 'The query needs the source http://example.com, which Quoin cannot open itself when it runs on many files. Nothing was written.');
});

test('S11: a unit stopped by the row limit or the recursion limit says so', async () => {
  const rows = await firstRow('pq_simple.xlsx', PQ, recipeOf('Table.FromList(List.Numbers(1, 50))', undefined, { more: { limits: { maxRows: 5 } } }));
  assert.deepEqual([rows.verdict, rows.reason_code], ['failed', 'm.rows']);
  assert.equal(rows.reason, 'The result has more than 5 rows, the most one unit may hold. Filter the table or raise the row limit in the recipe.');
  const deep = await firstRow('pq_simple.xlsx', PQ, recipeOf('let f = (n) => if n = 0 then 0 else 1 + f(n - 1) in #table({"A"}, {{f(100000)}})'));
  inWords(deep, 'm.depth', 'failed');
});

test('S11: a sheet that shares its name with a table, and a unit that is gone from the file, are rows that name the sheet', async () => {
  const clash = parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope: { type: 'sheets', match: 'all' }, query: { source: 'inline', m: CURRENT }, output: { mode: 'newFile' } })).recipe;
  const rows = (await rowsFor('pq_simple.xlsx', PQ, clash)).rows;
  const named = rows.find((r) => r.reason_code === 'unit.nameCollision');
  assert.equal(named.reason, errorMessage('unit.nameCollision', { detail: named.unit }));
  assert.equal(/[{}]/.test(named.reason), false);
  assert.notEqual(named.reason, S.readFailed);
  const other = fixture('plain_table.xlsx');
  const gone = (await rowsFor('pq_simple.xlsx', PQ, recipeOf(CURRENT), { runBytes: other })).rows.find((r) => r.reason_code === 'unit.missing');
  assert.equal(gone.reason, errorMessage('unit.missing', { detail: gone.unit }));
  assert.notEqual(gone.reason, S.readFailed);
  assert.equal(/[{}]/.test(gone.reason), false);
});

test('S11: what a sheet cannot hold and what cannot be written in place are rows with their own sentence', async () => {
  const run = (m, output, extra) => firstRow('pq_simple.xlsx', PQ, recipeOf(m, output, extra));
  inWords(await run(ONE, { mode: 'inPlace', range: 'A1' }), 'refused.overlapsTable', 'refused');
  inWords(await run(ONE, { mode: 'inPlace', range: 'E1', name: 'NoSuchQuery' }, { compute: 'excel' }), 'refused.noQuery', 'refused');
  inWords(await run('#table({"A"}, {{Text.Repeat("x", 32768)}})'), 'refused.cellTooLong', 'refused');
  inWords(await run('Table.FromRows({List.Numbers(1, 16385)}, List.Transform(List.Numbers(1, 16385), each "c" & Text.From(_)))'), 'refused.tooLarge', 'refused');
  inWords(await run('#table({"A"}, {{"a#(d83d)b"}})'), 'refused.cellInvalid', 'refused');
});

test('S11: a file with no matching sheet is skipped, one with no result is cancelled and a worker that stopped is failed, each in words', async () => {
  const nothing = parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope: { type: 'sheets', match: 'pattern', pattern: 'NoSuchSheet*' }, query: { source: 'inline', m: ONE }, output: { mode: 'newFile' } })).recipe;
  inWords(await firstRow('pq_simple.xlsx', PQ, nothing), 'skip.noMatchingUnit', 'skipped');
  const meta = { id: 'f0001', name: 'pq_simple.xlsx', relPath: 'pq_simple.xlsx', size: PQ.length };
  const ix = await indexWorkbook(PQ, meta);
  const plan = resolvePlan(recipeOf(CURRENT), [ix], { now: NOW });
  inWords(reportRows(plan, [ix], new Map(), 'r1')[0], 'pool.cancelled', 'cancelled');
  const stopped = new Map([[plan.files[0].fileId, failedResult(meta, plan.files[0], { code: 'pool.failed' }, { runId: 'r1' })]]);
  inWords(reportRows(plan, [ix], stopped, 'r1')[0], 'pool.failed', 'failed');
});

async function transformRow(recipe, hooks) {
  const meta = { id: 'f0001', name: 'pq_simple.xlsx', relPath: 'pq_simple.xlsx', size: PQ.length };
  const ix = await indexWorkbook(PQ, meta);
  const plan = resolvePlan(recipe, [ix], { now: NOW });
  const wb = await openWorkbook(PQ, 'pq_simple.xlsx');
  const results = new Map([[plan.files[0].fileId, await executeTransform(wb, plan.files[0], recipe, { now: NOW, meta: ix, runId: 'r1', ...hooks })]]);
  return reportRows(plan, [ix], results, 'r1')[0];
}

test('S11: a result that does not read back, and a file the writer refuses at the end, are rows with their own sentence', async () => {
  const { tableToXlsx } = await import('../../src/core/export/xlsx.js');
  const { runOnce } = await import('../../src/core/m/engine.js');
  const { QuoinError } = await import('../../src/core/errors.js');
  const other = runOnce({ sectionText: 'section Section1;\r\n\r\nshared Result =\r\n#table({"Other"}, {{"x"}});', queryName: 'Result', now: new Date(2026, 10, 14, 10, 0, 0), previewRows: 1 }).value;
  inWords(await transformRow(recipeOf(CURRENT), { writeFile: (table, culture, opts) => tableToXlsx(other, culture, opts) }), 'verify.readBack', 'not-released');
  inWords(await transformRow(recipeOf(ONE, { mode: 'newSheet', name: 'S{unit.index}' }), { apply: async () => { throw new QuoinError('write.selfcheck', 'x'); } }), 'write.selfcheck', 'not-released');
});

test('S11: a save whose file reads back different is refused with the code whose words say the file may be damaged', async () => {
  const written = new Uint8Array([1, 2, 3, 4]);
  const handle = { name: 'out.xlsx', createWritable: async () => ({ write: async () => {}, close: async () => {} }), getFile: async () => ({ arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer }) };
  const had = globalThis.window;
  globalThis.window = { showSaveFilePicker: async () => handle };
  try {
    await assert.rejects(() => writeThroughPicker({ bytes: written, name: 'out.xlsx', mime: 'x', extension: 'xlsx', description: 'x', confirmReplace: async () => true }), (e) => {
      assert.equal(e.code, 'write.verify');
      assert.equal(errorMessage(e.code), 'The saved file did not read back the same as what was written, so it may be damaged. Save it again or download it instead.');
      return true;
    });
  } finally {
    if (had === undefined) delete globalThis.window;
    else globalThis.window = had;
  }
});

test('S11: a recipe that names a query the file does not have skips the file with the sentence that says so', async () => {
  const inject = parseRecipe(JSON.stringify({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, inject: { target: 'query', op: 'replace', match: 'name', name: 'NoSuchQuery', newName: null, source: 'inline', text: 'let\n    Source = 1\nin\n    Source', refreshOnLoad: true } })).recipe;
  inWords(await firstRow('pq_simple.xlsx', PQ, inject), 'skip.notApplicable', 'skipped');
});
