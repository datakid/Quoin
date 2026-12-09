import test from 'node:test';
import assert from 'node:assert/strict';
import { readZip } from '../../src/core/zip-read.js';
import { Package } from '../../src/core/opc.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { readVbaProject } from '../../src/core/vba/vba-project.js';
import { writeCfb } from '../../src/core/vba/cfb-write.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { buildDataMashup } from '../../src/core/pq/datamashup.js';
import { executeFilePlan } from '../../src/batch/execute/collect.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { reportRows } from '../../src/app/outputs.js';
import { errorMessage, S } from '../../src/ui/strings.js';
import { sha256Text } from '../../src/batch/index/hash.js';
import { fixture, generated } from './helpers.js';
const NOW = '2026-11-14T10:00:00.000Z';
const encryptField = (data, seed = 0x4B) => { const plain = [...Array((seed & 6) >> 1).fill(0), data.length & 255, (data.length >> 8) & 255, 0, 0, ...data]; const out = [seed, seed ^ 2, seed ^ 0x5A]; let u1 = 0x5A, e1 = out[2], e2 = out[1]; for (const b of plain) { const e = b ^ ((e2 + u1) & 255); out.push(e); e2 = e1; e1 = e; u1 = b; } return out.map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase(); };
const cloneNode = (n) => ({ ...n, children: n.children ? n.children.map(cloneNode) : undefined });
async function lockedCopy(bytes) { const wb = await openWorkbook(bytes, 'x.xlsm'); const root = cloneNode(readVbaProject(wb.vba.bytes).cfb.root); const node = root.children.find((c) => c.name === 'PROJECT'); node.data = Uint8Array.from(Buffer.from(Buffer.from(node.data).toString('latin1').replace(/CMG="[^"]*"/, `CMG="${encryptField([4, 0, 0, 0])}"`), 'latin1')); const pkg = new Package(readZip(bytes)); pkg.set('xl/vbaProject.bin', writeCfb(root)); return pkg.write(); }
async function withPart(bytes, part, change) { const pkg = new Package(readZip(bytes)); pkg.set(part, change(new Uint8Array(await pkg.bytes(part)))); return pkg.write(); }
const DAMAGED_MASHUP = Uint8Array.from(Buffer.from('<?xml version="1.0" encoding="utf-16"?><DataMashup xmlns="http://schemas.microsoft.com/DataMashup">***</DataMashup>', 'utf16le'));
const flipFirst = (b) => { const c = b.slice(); c[0] ^= 0xFF; return c; };
const mixed = generated('mixed.xlsm');
const cases = { healthy: mixed, queries: await withPart(mixed, 'customXml/item1.xml', () => DAMAGED_MASHUP), macros: await withPart(mixed, 'xl/vbaProject.bin', flipFirst), locked: await lockedCopy(mixed) };
cases.both = await withPart(cases.queries, 'xl/vbaProject.bin', flipFirst);
cases.noqueries = fixture('xw_macro01.xlsm');
cases.nomacros = fixture('pq_simple.xlsx');
const ALIGN_M = 'let\n    Source = 2\nin\n    Source';
const ALIGN_HASH = await sha256Text(ALIGN_M);
const inject = (over) => ({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, inject: { target: 'query', op: 'replace', match: 'name', name: 'RawInput', newName: null, source: 'inline', text: 'let\n    Source = 1\nin\n    Source', refreshOnLoad: true, ...over } });
const RECIPES = {
  'query replace by name': inject({}),
  'query replace by pattern': inject({ match: 'pattern', name: 'Raw*' }),
  'query rename': inject({ op: 'rename', name: 'RawInput', newName: 'Raw2' }),
  'query remove': inject({ op: 'remove', name: 'RawInput' }),
  'query add': inject({ op: 'add', name: 'AddedQuery' }),
  'align query': { recipe: 'align', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, align: { target: 'query', name: 'RawInput', hash: ALIGN_HASH } },
  'align module': { recipe: 'align', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, align: { target: 'module', name: 'Module1', hash: ALIGN_HASH } },
  'code in m': { recipe: 'replace', v: 1, replace: { in: ['m'], find: 'Source', with: 'Src', kind: 'text', matchCase: true } },
  'code in vba': { recipe: 'replace', v: 1, replace: { in: ['vba'], find: 'Source', with: 'Src', kind: 'text', matchCase: true } },
  'code in m and vba': { recipe: 'replace', v: 1, replace: { in: ['m', 'vba'], find: 'Source', with: 'Src', kind: 'text', matchCase: true } },
  'module replace': inject({ target: 'module', name: 'Module1', text: 'Option Explicit\r\n' }),
  'module replace by pattern': inject({ target: 'module', match: 'pattern', name: 'Module*', text: 'Option Explicit\r\n' }),
  'module add': inject({ target: 'module', op: 'add', name: 'Module9', text: 'Option Explicit\r\n' }),
  'module remove': inject({ target: 'module', op: 'remove', name: 'Module1' })
};
async function rowsOf(bytes, spec) {
  const recipe = parseRecipe(JSON.stringify(spec)).recipe;
  const meta = { id: 'f0001', name: 'case.xlsm', relPath: 'case.xlsm', size: bytes.length };
  const ix = await indexWorkbook(bytes, meta);
  const plan = resolvePlan(recipe, [ix], { now: NOW });
  const results = new Map();
  for (const fp of plan.files) { if (fp.skipped) continue; const wb = await openWorkbook(bytes, 'case.xlsm'); results.set(fp.fileId, await executeFile(wb, fp, { now: NOW, recipe, meta: ix, runId: 'r1', acknowledgeSignature: true, alignText: ALIGN_M })); }
  return { ix, rows: reportRows(plan, [ix], results, 'r1') };
}

const R = (verdict, code, unit) => `${verdict}${code ? `:${code}` : ''}@${unit}`;
const C = (unit) => R('changed', '', unit);
const U = (unit) => R('unchanged', '', unit);
const PQ = (unit) => R('refused', 'pq.format', unit);
const CFB = (unit) => R('refused', 'cfb.header', unit);
const LOCKED = (unit) => R('refused', 'vba.locked', unit);
const MODULES_UNCHANGED = [U('Module1'), U('ThisWorkbook'), U('Sheet1')];
const QUERIES_AS_ALWAYS = [U('fGetNamedRange'), C('RawInput'), U('FinalTable')];

const HEALTHY_ROWS = {
  'query replace by name': [C('RawInput')],
  'query replace by pattern': [C('RawInput')],
  'query rename': [R('refused', 'refused.renameLoaded', 'RawInput')],
  'query remove': [R('refused', 'refused.loaded', 'RawInput')],
  'query add': [C('AddedQuery')],
  'align query': [C('RawInput')],
  'align module': [C('Module1')],
  'code in m': QUERIES_AS_ALWAYS,
  'code in vba': MODULES_UNCHANGED,
  'code in m and vba': [...QUERIES_AS_ALWAYS, ...MODULES_UNCHANGED],
  'module replace': [C('Module1')],
  'module replace by pattern': [C('Module1')],
  'module add': [C('Module9')],
  'module remove': [C('Module1')]
};

const NA = (unit) => R('skipped', 'skip.notApplicable', unit);
const EXPECTED = {
  healthy: HEALTHY_ROWS,
  noqueries: {
    'query replace by name': [NA('RawInput')],
    'query replace by pattern': [NA('')],
    'query rename': [NA('RawInput')],
    'query remove': [NA('RawInput')],
    'query add': [R('refused', 'pq.none', 'AddedQuery')],
    'align query': [NA('')],
    'align module': [C('Module1')],
    'code in m': [NA('')],
    'code in vba': MODULES_UNCHANGED,
    'code in m and vba': MODULES_UNCHANGED,
    'module replace': [C('Module1')],
    'module replace by pattern': [C('Module1')],
    'module add': [C('Module9')],
    'module remove': [C('Module1')]
  },
  nomacros: {
    'query replace by name': [NA('RawInput')],
    'query replace by pattern': [NA('')],
    'query rename': [NA('RawInput')],
    'query remove': [NA('RawInput')],
    'query add': [C('AddedQuery')],
    'align query': [NA('')],
    'align module': [NA('')],
    'code in m': [C('StudentResults')],
    'code in vba': [NA('')],
    'code in m and vba': [C('StudentResults')],
    'module replace': [NA('Module1')],
    'module replace by pattern': [NA('')],
    'module add': [R('refused', 'refused.noMacros', 'Module9')],
    'module remove': [NA('Module1')]
  },
  queries: {
    ...HEALTHY_ROWS,
    'query replace by name': [PQ('RawInput')],
    'query replace by pattern': [PQ('Raw*')],
    'query rename': [PQ('RawInput')],
    'query remove': [PQ('RawInput')],
    'query add': [PQ('AddedQuery')],
    'align query': [PQ('RawInput')],
    'code in m': [PQ('(queries)')],
    'code in vba': MODULES_UNCHANGED,
    'code in m and vba': [PQ('(queries)'), ...MODULES_UNCHANGED]
  },
  macros: {
    ...HEALTHY_ROWS,
    'align module': [CFB('Module1')],
    'code in vba': [CFB('(macros)')],
    'code in m and vba': [...QUERIES_AS_ALWAYS, CFB('(macros)')],
    'module replace': [CFB('Module1')],
    'module replace by pattern': [CFB('Module*')],
    'module add': [CFB('Module9')],
    'module remove': [CFB('Module1')]
  },
  both: {
    ...HEALTHY_ROWS,
    'query replace by name': [PQ('RawInput')],
    'query replace by pattern': [PQ('Raw*')],
    'query rename': [PQ('RawInput')],
    'query remove': [PQ('RawInput')],
    'query add': [PQ('AddedQuery')],
    'align query': [PQ('RawInput')],
    'align module': [CFB('Module1')],
    'code in m': [PQ('(queries)')],
    'code in vba': [CFB('(macros)')],
    'code in m and vba': [PQ('(queries)'), CFB('(macros)')],
    'module replace': [CFB('Module1')],
    'module replace by pattern': [CFB('Module*')],
    'module add': [CFB('Module9')],
    'module remove': [CFB('Module1')]
  },
  locked: {
    ...HEALTHY_ROWS,
    'align module': [LOCKED('Module1')],
    'module replace': [LOCKED('Module1')],
    'module replace by pattern': [LOCKED('Module1')],
    'module add': [LOCKED('Module9')],
    'module remove': [LOCKED('Module1')]
  }
};

for (const [caseName, bytes] of Object.entries(cases)) {
  test(`S15: a ${caseName} file against every kind of recipe says what each half of the recipe met`, async () => {
    for (const [recipeName, spec] of Object.entries(RECIPES)) {
      const { rows } = await rowsOf(bytes, spec);
      assert.deepEqual(rows.map((r) => R(r.verdict, r.reason_code, r.unit)), EXPECTED[caseName][recipeName], `${caseName} / ${recipeName}`);
      for (const row of rows.filter((r) => r.verdict === 'refused' || r.verdict === 'skipped')) {
        if (['pq.format', 'cfb.header', 'vba.locked', 'skip.notApplicable'].includes(row.reason_code)) assert.equal(row.reason, errorMessage(row.reason_code), `${caseName} / ${recipeName}: ${row.reason_code}`);
        assert.notEqual(row.reason, S.readFailed, `${caseName} / ${recipeName}: ${row.reason_code}`);
        assert.equal(/[{}]/.test(row.reason), false, `${caseName} / ${recipeName}: ${row.reason}`);
      }
    }
  });
}

test('S15: every code a macro project or the query data can be unreadable with has a sentence of its own', () => {
  for (const code of ['pq.format', 'cfb.loop', 'cfb.range', 'cfb.header', 'cfb.short', 'cfb.type', 'cfb.root', 'cfb.chain', 'ovba.chunk', 'ovba.offset', 'ovba.signature', 'vba.unreadable', 'vba.locked']) {
    const words = errorMessage(code);
    assert.notEqual(words, S.readFailed, code);
    assert.equal(/[{}]/.test(words), false, code);
    assert.match(words, /^[A-Z].{20,}[.]$/, code);
  }
});

test('S15: the files the cases are made of say what the index says', async () => {
  const seen = {};
  for (const [name, bytes] of Object.entries(cases)) seen[name] = (await indexWorkbook(bytes, { id: 'f0001', name: 'case.xlsm', relPath: 'case.xlsm', size: bytes.length }));
  assert.deepEqual([seen.healthy.pq.reason, seen.healthy.vba.error], [null, undefined]);
  assert.deepEqual([seen.queries.pq.reason, seen.queries.vba.error], ['pq.format', undefined]);
  assert.deepEqual([seen.macros.pq.reason, seen.macros.vba.error], [null, 'cfb.header']);
  assert.deepEqual([seen.both.pq.reason, seen.both.vba.error], ['pq.format', 'cfb.header']);
  assert.deepEqual([seen.locked.vba.locked, seen.locked.vba.error], [true, undefined]);
  assert.deepEqual([seen.noqueries.pq.reason, seen.noqueries.vba.present], ['pq.none', true]);
  assert.deepEqual([seen.nomacros.pq.reason, seen.nomacros.vba.present], [null, false]);
});

const wrapMashup = (bytes) => Uint8Array.from(Buffer.from(`<?xml version="1.0" encoding="utf-16"?><DataMashup xmlns="http://schemas.microsoft.com/DataMashup">${Buffer.from(bytes).toString('base64')}</DataMashup>`, 'utf16le'));

async function warnedMashup(sectionText) {
  const wb = await openWorkbook(cases.healthy, 'mixed.xlsm');
  const bin = (await buildDataMashup(wb.mashup.model, sectionText === null ? null : { text: sectionText, bom: false })).slice();
  bin[0] = 1;
  return withPart(cases.healthy, 'customXml/item1.xml', () => wrapMashup(bin));
}

test('S16-2: query data that reads with model warnings is refused for every recipe that would write to it, whether it holds queries or not', async () => {
  const withQueries = await warnedMashup(null);
  const first = await rowsOf(withQueries, RECIPES['query add']);
  assert.deepEqual([first.ix.pq.reason, first.ix.queries.length, first.ix.warnings.map((w) => w.code)], ['pq.format', 3, ['pq.version']]);
  const rowsFor = async (bytes, name) => (await rowsOf(bytes, RECIPES[name])).rows.map((r) => R(r.verdict, r.reason_code, r.unit));
  assert.deepEqual(await rowsFor(withQueries, 'query replace by name'), ['refused:pq.format@RawInput']);
  assert.deepEqual(await rowsFor(withQueries, 'query add'), ['refused:pq.format@AddedQuery']);
  assert.deepEqual(await rowsFor(withQueries, 'align query'), ['refused:pq.format@RawInput']);
  assert.deepEqual(await rowsFor(withQueries, 'code in m'), ['refused:pq.format@fGetNamedRange', 'refused:pq.format@RawInput', 'refused:pq.format@FinalTable']);
  const none = await warnedMashup('section Section1;\r\n');
  const empty = await rowsOf(none, RECIPES['query add']);
  assert.deepEqual([empty.ix.pq.reason, empty.ix.queries.length], ['pq.format', 0]);
  assert.deepEqual(await rowsFor(none, 'query replace by name'), ['refused:pq.format@RawInput']);
  assert.deepEqual(await rowsFor(none, 'code in m'), ['refused:pq.format@(queries)']);
  assert.deepEqual(await rowsFor(none, 'query add'), ['refused:pq.format@AddedQuery']);
});

test('S16-4: a collect run over a file whose queries or macros cannot be read refuses that half and still collects the other', async () => {
  const collect = parseRecipe(JSON.stringify({ recipe: 'collect', v: 1 })).recipe;
  const out = {};
  for (const name of ['healthy', 'queries', 'macros', 'both']) {
    const bytes = cases[name];
    const meta = { id: 'f0001', name: 'c.xlsm', relPath: 'c.xlsm', size: bytes.length };
    const ix = await indexWorkbook(bytes, meta);
    const plan = resolvePlan(collect, [ix], { now: NOW });
    const res = await executeFilePlan(bytes, meta, plan.files[0], { now: NOW, runId: 'r1', recipe: collect });
    out[name] = res.rows.map((r) => r.verdict + (r.reason_code ? `:${r.reason_code}` : ''));
  }
  assert.deepEqual(out, {
    healthy: Array(6).fill('unchanged'),
    queries: ['refused:pq.format', ...Array(3).fill('unchanged')],
    macros: [...Array(3).fill('unchanged'), 'refused:cfb.header'],
    both: ['refused:pq.format', 'refused:cfb.header']
  });
});
