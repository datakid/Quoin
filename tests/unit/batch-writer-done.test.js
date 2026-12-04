import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readZip } from '../../src/core/zip-read.js';
import { Package } from '../../src/core/opc.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { readVbaProject } from '../../src/core/vba/vba-project.js';
import { writeCfb } from '../../src/core/vba/cfb-write.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { sha256Text } from '../../src/batch/index/hash.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { runFilePlan } from '../../src/batch/execute/run-file.js';
import { reportRows, reportCsvBytes, releasedFiles } from '../../src/app/outputs.js';
import { reasonWords } from '../../src/ui/strings.js';
import { fixture, generated } from './helpers.js';

const NOW = '2026-11-14T10:00:00.000Z';
const ALIGN_M = 'let\n    Source = 2\nin\n    Source';
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const FOLDERS = ['east', 'west', 'north'];

const encryptField = (data, seed = 0x4B) => {
  const plain = [...Array((seed & 6) >> 1).fill(0), data.length & 255, (data.length >> 8) & 255, 0, 0, ...data];
  const out = [seed, seed ^ 2, seed ^ 0x5A];
  let unencrypted1 = 0x5A;
  let encrypted1 = out[2];
  let encrypted2 = out[1];
  for (const b of plain) {
    const e = b ^ ((encrypted2 + unencrypted1) & 255);
    out.push(e);
    encrypted2 = encrypted1;
    encrypted1 = e;
    unencrypted1 = b;
  }
  return out.map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
};
const cloneNode = (n) => ({ ...n, children: n.children ? n.children.map(cloneNode) : undefined });

async function lockedCopy(bytes) {
  const wb = await openWorkbook(bytes, 'x.xlsm');
  const root = cloneNode(readVbaProject(wb.vba.bytes).cfb.root);
  const node = root.children.find((c) => c.name === 'PROJECT');
  node.data = Uint8Array.from(Buffer.from(Buffer.from(node.data).toString('latin1').replace(/CMG="[^"]*"/, `CMG="${encryptField([4, 0, 0, 0])}"`), 'latin1'));
  const pkg = new Package(readZip(bytes));
  pkg.set('xl/vbaProject.bin', writeCfb(root));
  return pkg.write();
}

async function withPart(bytes, part, change) {
  const pkg = new Package(readZip(bytes));
  pkg.set(part, change(new Uint8Array(await pkg.bytes(part))));
  return pkg.write();
}

const DAMAGED_MASHUP = Uint8Array.from(Buffer.from('<?xml version="1.0" encoding="utf-16"?><DataMashup xmlns="http://schemas.microsoft.com/DataMashup">***</DataMashup>', 'utf16le'));
const flipFirst = (b) => {
  const c = b.slice();
  c[0] ^= 0xFF;
  return c;
};

const GROUPS = [['simple', 10], ['mixed', 13], ['macro', 6], ['plain', 4], ['complex', 3], ['signed', 2], ['added', 5], ['source', 1]];

async function buildBases() {
  const mixed = generated('mixed.xlsm');
  const wb = await openWorkbook(mixed, 'mixed.xlsm');
  const plan = { fileId: 'b', source: 'rule', units: [{ fileId: 'b', kind: 'workbook', name: 'mixed', index: 1 }], actions: [] };
  plan.actions = [{ unit: plan.units[0], op: 'add', target: { type: 'query', name: 'Extra' }, compute: null, output: null, replaces: null }];
  const recipe = parseRecipe(JSON.stringify({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all' }, inject: { target: 'query', op: 'add', match: 'name', name: 'Extra', source: 'inline', text: 'let Source = 1 in Source', refreshOnLoad: false } })).recipe;
  const added = await executeFile(wb, plan, { now: NOW, recipe });
  assert.equal(added.rows[0].verdict, 'changed');
  const rawInput = wb.queries.find((q) => q.name === 'RawInput');
  const aligned = await executeFile(await openWorkbook(mixed, 'mixed.xlsm'), { ...plan, actions: [{ ...plan.actions[0], op: 'replace', target: { type: 'query', name: 'RawInput' } }] }, { now: NOW, recipe: parseRecipe(JSON.stringify({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all' }, inject: { target: 'query', op: 'replace', match: 'name', name: 'RawInput', source: 'inline', text: ALIGN_M, refreshOnLoad: false } })).recipe });
  assert.equal(aligned.rows[0].verdict, 'changed');
  assert.notEqual(rawInput.original, ALIGN_M);
  return { source: aligned.bytes, simple: fixture('pq_simple.xlsx'), mixed, macro: fixture('xw_macro01.xlsm'), plain: fixture('plain_table.xlsx'), complex: fixture('pq_vba_complex.xlsm'), signed: generated('signed.xlsm'), added: added.bytes };
}

let prepared = null;
export async function prepare() {
  if (prepared) return prepared;
  const bases = await buildBases();
  const files = [];
  const add = (group, name, bytes) => files.push({ group, name, relPath: `${FOLDERS[files.length % FOLDERS.length]}/${name}`, bytes });
  for (const [group, n] of GROUPS) for (let i = 0; i < n; i++) add(group, `${group}-${String(i).padStart(2, '0')}.${group === 'simple' || group === 'plain' ? 'xlsx' : 'xlsm'}`, bases[group]);
  add('truncated', 'bad-truncated.xlsx', bases.mixed.slice(0, 900));
  add('notzip', 'bad-notzip.xlsx', new TextEncoder().encode('this is not a workbook'));
  add('mashup', 'bad-mashup.xlsm', await withPart(bases.mixed, 'customXml/item1.xml', () => DAMAGED_MASHUP));
  add('vba', 'bad-vba.xlsm', await withPart(bases.mixed, 'xl/vbaProject.bin', flipFirst));
  add('locked', 'bad-locked.xlsm', await lockedCopy(bases.mixed));
  add('encrypted', 'bad-encrypted.xlsx', generated('encrypted.xlsx'));
  assert.equal(files.length, 50);
  const indexes = [];
  for (const [i, f] of files.entries()) indexes.push(await indexWorkbook(f.bytes, { id: `f${String(i).padStart(2, '0')}`, name: f.name, relPath: f.relPath, size: f.bytes.length }));
  const infos = {};
  for (const group of Object.keys(bases)) {
    const wb = await openWorkbook(bases[group], 'b.xlsm');
    infos[group] = { queries: wb.queries.map((q) => ({ name: q.name, text: q.original })), modules: wb.vba && wb.vba.project ? wb.vba.project.modules.map((m) => ({ name: m.name, text: m.model.visible })) : [] };
  }
  prepared = { files, indexes, bases, infos, inputHashes: files.map((f) => sha(f.bytes)) };
  return prepared;
}

const inject = (over) => ({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, inject: { target: 'query', op: 'replace', match: 'name', name: 'RawInput', newName: null, source: 'inline', text: 'let Source = 1 in Source', refreshOnLoad: false, ...over } });
const PINS = [{ file: 'mixed-00.xlsm', path: 'east/mixed-00.xlsm', units: ['Module1'] }, { file: 'simple-03.xlsx', path: 'west/simple-03.xlsx', units: ['StudentResults'] }, { file: 'gone.xlsx', path: 'north/gone.xlsx', units: ['Data'] }];

export const OPS = {
  'query add': inject({ op: 'add', name: 'AddedQuery' }),
  'query replace': inject({ match: 'pattern', name: 'Raw*' }),
  'query remove': inject({ op: 'remove', name: 'Extra' }),
  'query rename': inject({ op: 'rename', name: 'Extra', newName: 'Extra2' }),
  'module add': inject({ target: 'module', op: 'add', name: 'Module2', text: 'Option Explicit\r\n' }),
  'module replace': inject({ target: 'module', op: 'replace', name: 'Module1', text: 'Option Explicit\r\n' }),
  'module remove': inject({ target: 'module', op: 'remove', name: 'Module1' }),
  'module rename': inject({ target: 'module', op: 'rename', name: 'Module1', newName: 'Module9' }),
  'replace code': { recipe: 'replace', v: 1, replace: { in: ['m', 'vba'], find: 'Source', with: 'Src', kind: 'text', matchCase: true } },
  'align query': { recipe: 'align', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, align: { target: 'query', name: 'RawInput', hash: null } }
};

const C = ['changed', ''];
const S = ['skipped', 'skip.notApplicable'];
const NOMACROS = ['refused', 'refused.noMacros'];
const SIGNED = ['refused', 'vba.signature'];
const LOCKED = ['refused', 'vba.locked'];
const BADVBA = ['refused', 'cfb.header'];
const FILE_REFUSED = { truncated: ['refused', 'file.notWorkbook'], notzip: ['refused', 'file.notWorkbook'], encrypted: ['refused', 'file.encrypted'] };

const EXPECTED = {
  'query add': { source: C, simple: C, mixed: C, complex: C, signed: C, added: C, vba: C, locked: C, macro: ['refused', 'pq.none'], plain: ['refused', 'pq.none'], mashup: ['refused', 'pq.format'] },
  'query replace': { source: C, simple: S, mixed: C, complex: C, signed: C, added: C, vba: C, locked: C, macro: S, plain: S, mashup: S },
  'query remove': { source: S, added: C, simple: S, mixed: S, complex: S, signed: S, vba: S, locked: S, macro: S, plain: S, mashup: S },
  'query rename': { source: S, added: C, simple: S, mixed: S, complex: S, signed: S, vba: S, locked: S, macro: S, plain: S, mashup: S },
  'module add': { source: C, simple: NOMACROS, plain: NOMACROS, macro: C, mixed: C, complex: C, signed: SIGNED, added: C, mashup: C, vba: BADVBA, locked: LOCKED },
  'module replace': { source: C, simple: S, plain: S, macro: C, mixed: C, complex: S, signed: SIGNED, added: C, mashup: C, vba: BADVBA, locked: LOCKED },
  'module remove': { source: C, simple: S, plain: S, macro: C, mixed: C, complex: S, signed: SIGNED, added: C, mashup: C, vba: BADVBA, locked: LOCKED },
  'module rename': Object.fromEntries(['simple', 'plain', 'macro', 'mixed', 'complex', 'signed', 'added', 'source', 'mashup', 'vba', 'locked'].map((g) => [g, ['refused', 'refused.unsupported']])),
  'align query': { source: ['unchanged', ''], simple: S, mixed: C, complex: C, signed: C, added: C, vba: C, locked: C, macro: S, plain: S, mashup: S }
};

const PLAN_SKIPPED = new Set(['query replace', 'align query']);

export function expectedRows(op, file, infos) {
  if (FILE_REFUSED[file.group]) return [FILE_REFUSED[file.group]];
  if (op !== 'replace code') return [EXPECTED[op][file.group]];
  const base = { vba: 'mixed', mashup: 'mixed', locked: 'mixed' }[file.group] || file.group;
  const info = infos[base];
  const members = [];
  if (file.group !== 'mashup') for (const q of info.queries) members.push(q.text);
  if (file.group !== 'vba') for (const m of info.modules) members.push(m.text);
  if (!members.length) return [S];
  return members.map((text) => (text.includes('Source') ? C : ['unchanged', '']));
}

export async function recipeOf(op) {
  const raw = structuredClone(OPS[op]);
  if (op === 'align query') raw.align.hash = await sha256Text(ALIGN_M);
  return parseRecipe(JSON.stringify(raw)).recipe;
}

export async function runSet(op, { acknowledgeSignature = false, withPins = false, shouldStop, now = NOW } = {}) {
  const set = await prepare();
  const raw = structuredClone(OPS[op]);
  if (op === 'align query') raw.align.hash = await sha256Text(ALIGN_M);
  if (withPins) raw.overrides = PINS;
  const parsed = parseRecipe(JSON.stringify(raw));
  assert.ok(parsed.ok, JSON.stringify(parsed.error || parsed.errors));
  const recipe = parsed.recipe;
  const plan = resolvePlan(recipe, set.indexes, { now });
  const results = new Map();
  for (const fp of plan.files) {
    if (!fp.actions.length) continue;
    const at = set.indexes.findIndex((i) => i.id === fp.fileId);
    results.set(fp.fileId, await runFilePlan(set.files[at].bytes, set.indexes[at], fp, { now, recipe, runId: 'r1', acknowledgeSignature, alignText: ALIGN_M, shouldStop }));
  }
  return { set, recipe, plan, results, rows: reportRows(plan, set.indexes, results, 'r1') };
}

const byFile = (rows) => {
  const m = new Map();
  for (const r of rows) m.set(r.file, [...(m.get(r.file) || []), r]);
  return m;
};

const PER_OP = Object.keys(OPS);

test('done 1: a batch of 50 files with mixed queries and modules, one rule and three pins is planned before it runs as the set was built', async () => {
  const set = await prepare();
  assert.equal(set.files.length, 50);
  assert.equal(set.indexes.filter((i) => i.status === 'refused').map((i) => i.name).sort().join(), 'bad-encrypted.xlsx,bad-notzip.xlsx,bad-truncated.xlsx');
  for (const op of PER_OP) {
    const recipe = await recipeOf(op);
    const plan = resolvePlan(recipe, set.indexes, { now: NOW });
    assert.deepEqual(plan.errors, [], op);
    assert.deepEqual(plan.files.map((f) => f.fileId), set.indexes.slice().sort((a, b) => (a.relPath < b.relPath ? -1 : 1)).map((i) => i.id), `${op}: every file once, in path order`);
    const withPins = resolvePlan({ ...recipe, overrides: PINS }, set.indexes, { now: NOW });
    assert.deepEqual({ ...withPins, orphanPins: [], recipe: null }, { ...plan, orphanPins: [], recipe: null }, `${op}: pins change nothing for a query or module recipe`);
    assert.deepEqual(withPins.orphanPins, [{ file: 'north/gone.xlsx', units: ['Data'] }], op);
    for (const fp of plan.files) {
      const at = set.indexes.findIndex((i) => i.id === fp.fileId);
      const file = set.files[at];
      const want = expectedRows(op, file, set.infos);
      if (FILE_REFUSED[file.group]) assert.equal(fp.skipped.code, want[0][1], `${op} ${file.name}`);
      else if (want.length === 1 && want[0] === S && (PLAN_SKIPPED.has(op) || op === 'replace code')) assert.deepEqual([fp.actions.length, fp.skipped.code], [0, 'skip.notApplicable'], `${op} ${file.name}`);
      else assert.equal(fp.actions.length, want.length, `${op} ${file.name}`);
    }
    const planned = plan.files.filter((f) => f.units.length);
    assert.equal(plan.summary.files, planned.length, op);
    assert.equal(plan.summary.units, planned.length, op);
  }
});

test('done 2: the run releases what the plan named, row for row, and a second plan and run change nothing', async () => {
  for (const op of PER_OP) {
    const first = await runSet(op);
    const again = await runSet(op);
    assert.deepEqual(again.plan, first.plan, `${op}: the same recipe and set plan the same`);
    const planned = first.plan.files.reduce((n, f) => n + (f.actions.length || 1), 0);
    assert.equal(first.rows.length, planned, `${op}: one report row for every planned action and one for every file with none`);
    for (const fp of first.plan.files) {
      const res = first.results.get(fp.fileId);
      if (!res) continue;
      assert.deepEqual(res.rows.map((r) => [r.action, r.unit, r.unit_index]), fp.actions.map((a) => [a.op, a.unit.name, a.unit.index]), `${op} ${fp.fileId}`);
    }
    assert.deepEqual([...first.results].map(([id, r]) => [id, r.sha256, r.rows.map((x) => [x.verdict, x.reason_code, x.old_hash, x.new_hash, x.output])]), [...again.results].map(([id, r]) => [id, r.sha256, r.rows.map((x) => [x.verdict, x.reason_code, x.old_hash, x.new_hash, x.output])]), op);
  }
});

test('done 5: the report has a row for all 50 files and for every action, says what happened to each in words, and counts to the plan', async () => {
  const set = await prepare();
  for (const op of PER_OP) {
    const run = await runSet(op);
    const files = byFile(run.rows);
    assert.equal(files.size, 50, `${op}: every file appears`);
    for (const f of set.files) {
      const rows = files.get(f.name);
      const want = expectedRows(op, f, set.infos);
      assert.deepEqual(rows.map((r) => [r.verdict, r.reason_code]), want, `${op} ${f.name}`);
      for (const r of rows) {
        if (r.verdict === 'skipped' || r.verdict === 'refused' || r.verdict === 'failed') {
          const words = reasonWords({ verdict: r.verdict, reason_code: r.reason_code, reason: r.reason });
          assert.ok(words && words !== r.reason_code && words.length > 12, `${op} ${f.name} ${r.reason_code}`);
        }
      }
    }
    const counts = {};
    for (const r of run.rows) counts[r.verdict] = (counts[r.verdict] || 0) + 1;
    assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), run.rows.length, op);
    const csv = new TextDecoder().decode(reportCsvBytes(run.rows));
    assert.equal(csv.split('\r\n').filter(Boolean).length, run.rows.length + 1, `${op}: the CSV has the header and one line per row`);
    const released = releasedFiles({ indexes: set.indexes, perFile: new Map([...run.results].map(([id, r]) => [id, { outputs: r.bytes ? [{ name: set.indexes.find((i) => i.id === id).name, bytes: r.bytes, sha256: r.sha256 }] : [], rows: r.rows }])) });
    assert.deepEqual(released.map((r) => r.name || r.path).map((n) => String(n).split('/').pop()).sort(), [...new Set(run.rows.filter((r) => r.verdict === 'changed').map((r) => r.file))].sort(), `${op}: a file is released exactly when one of its rows changed`);
  }
});

async function partsOf(bytes) {
  const pkg = new Package(readZip(bytes));
  const out = new Map();
  for (const name of pkg.names()) out.set(name, sha(await pkg.bytes(name)));
  return out;
}

export function diffParts(before, after) {
  const names = new Set([...before.keys(), ...after.keys()]);
  const changed = [];
  for (const n of [...names].sort()) {
    if (!before.has(n)) changed.push(`+${n}`);
    else if (!after.has(n)) changed.push(`-${n}`);
    else if (before.get(n) !== after.get(n)) changed.push(`~${n}`);
  }
  return changed;
}


const stable = (rows) => rows.map(({ duration_ms: _d, ...rest }) => rest);
const outcomeOf = (run) => [...run.results].map(([id, r]) => [id, r.sha256, stable(r.rows)]);

test('done 3: the same set, recipe and clock release the same bytes and the same report twice, for every query and module operation, and another clock changes them', async () => {
  for (const op of PER_OP) {
    const first = await runSet(op);
    const second = await runSet(op);
    assert.deepEqual(outcomeOf(second), outcomeOf(first), op);
    for (const [id, r] of first.results) assert.equal(r.bytes ? sha(r.bytes) : null, r.sha256, `${op} ${id}`);
    assert.deepEqual(stable(second.rows), stable(first.rows), op);
    const released = [...first.results.values()].filter((r) => r.bytes).length;
    assert.equal(released > 0, op !== 'module rename', `${op}: the set releases something exactly when the operation is supported`);
    const later = await runSet(op, { now: '2026-11-15T10:00:00.000Z' });
    for (const [id, r] of first.results) if (r.bytes) assert.notEqual(later.results.get(id).sha256, r.sha256, `${op} ${id}: another clock gives other bytes`);
  }
});

const SIGNATURE_LOSS = ['+[Content_Types].xml'.replace('+', '~'), '-xl/_rels/vbaProject.bin.rels', '~xl/vbaProject.bin', '-xl/vbaProjectSignature.bin'];

function expectedParts(op, group) {
  if (op.startsWith('query') || op === 'replace code' || op === 'align query') return ['~customXml/item1.xml'];
  return group === 'signed' ? SIGNATURE_LOSS : ['~xl/vbaProject.bin'];
}

const nl = (t) => t.replace(/\r\n?/g, '\n');

function expectedState(op, group, infos) {
  const base = infos[{ vba: 'mixed', mashup: 'mixed', locked: 'mixed' }[group] || group];
  const queries = new Map(base.queries.map((q) => [q.name, nl(q.text)]));
  const modules = new Map(base.modules.map((m) => [m.name, nl(m.text)]));
  if (op === 'query add') queries.set('AddedQuery', 'let Source = 1 in Source');
  else if (op === 'query replace') queries.set('RawInput', 'let Source = 1 in Source');
  else if (op === 'query remove') queries.delete('Extra');
  else if (op === 'query rename') {
    queries.set('Extra2', queries.get('Extra'));
    queries.delete('Extra');
  } else if (op === 'module add') modules.set('Module2', 'Option Explicit\n');
  else if (op === 'module replace') modules.set('Module1', 'Option Explicit\n');
  else if (op === 'module remove') modules.delete('Module1');
  else if (op === 'replace code') {
    for (const [k, v] of queries) queries.set(k, v.replaceAll('Source', 'Src'));
    for (const [k, v] of modules) modules.set(k, v.replaceAll('Source', 'Src'));
  } else if (op === 'align query') queries.set('RawInput', nl(ALIGN_M));
  return { queries, modules };
}

const mapOf = (entries) => [...entries].sort((a, b) => (a[0] < b[0] ? -1 : 1));

test('done 4: every output verifies against its input: only the declared parts differ, the queries and modules read back as the recipe says, no input byte changes, and each row says verified', async () => {
  const set = await prepare();
  for (const op of PER_OP) {
    const run = await runSet(op, { acknowledgeSignature: true });
    let checked = 0;
    for (const [id, res] of run.results) {
      const at = set.indexes.findIndex((i) => i.id === id);
      const file = set.files[at];
      if (!res.bytes) {
        assert.ok(res.rows.every((r) => r.verdict !== 'changed'), `${op} ${file.name}: nothing is released for a file with no change`);
        continue;
      }
      checked += 1;
      assert.deepEqual(diffParts(await partsOf(file.bytes), await partsOf(res.bytes)), expectedParts(op, file.group), `${op} ${file.name}`);
      assert.ok(res.rows.filter((r) => r.verdict === 'changed').every((r) => r.verified === true), `${op} ${file.name}: verified`);
      assert.deepEqual(res.rows.map((r) => r.signature_removed), res.rows.map((r) => op.startsWith('module') && file.group === 'signed' && r.verdict === 'changed'), `${op} ${file.name}: the signature is reported removed only where it was`);
      const out = await openWorkbook(res.bytes, file.name);
      assert.deepEqual(out.warnings, [], `${op} ${file.name}: the output opens with no warning`);
      const want = expectedState(op, file.group, set.infos);
      if (file.group !== 'mashup') assert.deepEqual(mapOf(out.queries.map((q) => [q.name, nl(q.original)])), mapOf(want.queries), `${op} ${file.name}: queries`);
      if (file.group !== 'vba') assert.deepEqual(mapOf(out.vba && out.vba.project ? out.vba.project.modules.map((m) => [m.name, nl(m.model.visible)]) : []), mapOf(want.modules), `${op} ${file.name}: modules`);
    }
    assert.equal(checked > 0, op !== 'module rename', op);
  }
  for (const [i, f] of set.files.entries()) assert.equal(sha(f.bytes), set.inputHashes[i], `${f.name}: the input is untouched`);
});
