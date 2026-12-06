import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import v8 from 'node:v8';
import vm from 'node:vm';
import { openWorkbook } from '../../src/core/workbook.js';
import { readUsedGrid } from '../../src/core/cells.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { combineOutputs } from '../../src/batch/execute/combine.js';
import { runFilePlan } from '../../src/batch/execute/run-file.js';
import { reportRows, releasedFiles } from '../../src/app/outputs.js';
import { buildFiftyFiles, FIFTY_PINS, CLEAN_SALES_M, WORKED_NOW } from '../fixtures/generators/worked-example.js';
import { root } from './helpers.js';

v8.setFlagsFromString('--expose-gc');
const collect = vm.runInNewContext('gc');

const CLOCK = new Date(WORKED_NOW);
const MODES = ['newFile', 'newSheet', 'combined'];
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const CLEAN_SALES = [['Item', 'Qty'], ['a', 1], ['c', 3]];
const MORE = [['Item', 'Qty'], ['x', 7], ['y', 8]];

let prepared = null;
async function prepare() {
  if (prepared) return prepared;
  const files = await buildFiftyFiles(new Uint8Array(readFileSync(join(root, 'tests', 'fixtures', 'workbooks', 'encrypted.xlsx'))));
  const indexes = [];
  for (const [i, f] of files.entries()) indexes.push(await indexWorkbook(f.bytes, { id: `f${String(i).padStart(2, '0')}`, name: f.name, relPath: f.relPath, size: f.bytes.length }));
  prepared = { files, indexes, inputHashes: files.map((f) => sha(f.bytes)) };
  return prepared;
}

const recipeFor = (mode) => parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope: { type: 'sheets', match: 'pattern', pattern: 'Data*' }, query: { source: 'inline', m: CLEAN_SALES_M }, output: mode === 'combined' ? { mode, name: '{file.name}__{unit.name}' } : { mode }, overrides: FIFTY_PINS })).recipe;

async function runBatch(mode, now = WORKED_NOW) {
  const set = await prepare();
  const recipe = recipeFor(mode);
  const plan = resolvePlan(recipe, set.indexes, { now });
  let results = new Map();
  for (const filePlan of plan.files) {
    if (!filePlan.actions.length) continue;
    const at = set.indexes.findIndex((i) => i.id === filePlan.fileId);
    const wb = await openWorkbook(set.files[at].bytes, set.files[at].name);
    results.set(filePlan.fileId, await executeFile(wb, filePlan, { now, recipe, meta: set.indexes[at], runId: 'r1' }));
  }
  let combined = null;
  if (mode === 'combined') {
    combined = await combineOutputs([...results.values()], { now: new Date(now) });
    results = new Map(combined.results.map((r) => [r.fileId, r]));
  }
  const perFile = new Map([...results].map(([id, r]) => [id, { outputs: r.outputs, rows: r.rows }]));
  return { set, recipe, plan, results, combined, rows: reportRows(plan, set.indexes, results, 'r1'), released: releasedFiles({ indexes: set.indexes, perFile }) };
}

const sortedByPath = (files) => [...files].sort((a, b) => (a.relPath < b.relPath ? -1 : 1));
const pinOf = (name) => FIFTY_PINS.find((p) => p.file === name);

function oracle(files) {
  const rows = [];
  for (const f of sortedByPath(files)) {
    const stem = f.name.replace(/\.[^.]+$/, '');
    if (f.name === 'bad-encrypted.xlsx') rows.push({ file: f.name, unit: '', verdict: 'refused', code: 'file.encrypted' });
    else if (f.name === 'old.xls') rows.push({ file: f.name, unit: '', verdict: 'skipped', code: 'file.unsupportedExtension' });
    else if (f.name === 'not-a-zip.xlsx' || f.name === 'truncated.xlsx') rows.push({ file: f.name, unit: '', verdict: 'refused', code: 'file.notWorkbook' });
    else if (pinOf(f.name)) {
      pinOf(f.name).units.forEach((u, i) => rows.push({ file: f.name, unit: u, index: i + 1, verdict: u === 'Extra' ? 'skipped' : 'changed', code: u === 'Extra' ? 'skip.missingColumn' : '', output: `${stem}__${u}.xlsx`, cells: u === 'Notes' || u === 'Tail' || u === 'Summary' ? MORE : null }));
    } else if (/^[abcd]\d\d\.xlsx$/.test(f.name)) rows.push({ file: f.name, unit: 'Data', index: 1, verdict: 'changed', code: '', output: `${stem}__Data.xlsx`, cells: CLEAN_SALES });
    else rows.push({ file: f.name, unit: '', verdict: 'skipped', code: 'skip.noMatchingUnit' });
  }
  return rows;
}

test('done 1: a batch of 50 files with mixed sheets, one scope rule and three pins is planned before it runs as the set was built', async () => {
  const set = await prepare();
  assert.equal(set.files.length, 50);
  const plan = resolvePlan(recipeFor('newFile'), set.indexes, { now: WORKED_NOW });
  assert.deepEqual(plan.errors, []);
  assert.deepEqual(plan.orphanPins, []);
  assert.deepEqual(plan.summary, { files: 43, units: 44, groups: [{ unitsPerFile: 1, files: 42 }, { unitsPerFile: 2, files: 1 }] });
  assert.deepEqual(plan.files.map((f) => set.indexes.find((i) => i.id === f.fileId).name), sortedByPath(set.files).map((f) => f.name), 'every file is in the plan once, in path order');
  const expected = oracle(set.files);
  const planned = plan.files.flatMap((f) => {
    const name = set.indexes.find((i) => i.id === f.fileId).name;
    if (f.skipped) return [{ file: name, unit: '', code: f.skipped.code }];
    return f.actions.map((a) => ({ file: name, unit: a.unit.name, index: a.unit.index, output: a.output.name }));
  });
  assert.deepEqual(planned.map(({ file, unit, code, index, output }) => ({ file, unit, ...(code ? { code } : { index, output }) })), expected.map(({ file, unit, code, index, output, verdict }) => ({ file, unit, ...(verdict === 'refused' || (verdict === 'skipped' && unit === '') ? { code } : { index, output }) })));
  assert.deepEqual(plan.files.find((f) => set.indexes.find((i) => i.id === f.fileId).name === 'a05.xlsx').units.map((u) => u.name), ['Notes'], 'the pin replaces the rule');
  assert.deepEqual(plan.files.find((f) => set.indexes.find((i) => i.id === f.fileId).name === 'd37.xlsx').units.map((u) => u.name), ['Data'], 'the hidden sheet that matches the pattern is left out');
});

for (const mode of MODES) {
  test(`done 2, ${mode}: what the plan said is what the run did, name by name`, async () => {
    const r = await runBatch(mode);
    const unitRows = r.rows.filter((x) => x.unit !== '');
    const plannedUnits = r.plan.files.flatMap((f) => f.actions.map((a) => [r.set.indexes.find((i) => i.id === f.fileId).name, a.unit.name, a.output.name]));
    assert.equal(unitRows.length, plannedUnits.length);
    assert.deepEqual(unitRows.map((x) => [x.file, x.unit]), plannedUnits.map(([file, unit]) => [file, unit]));
    const changed = unitRows.filter((x) => x.verdict === 'changed');
    const stem = (file) => file.replace(/\.[^.]+$/, '');
    const want = {
      newFile: plannedUnits.filter(([file, unit]) => !(file === 'c30.xlsx' && unit === 'Extra')).map(([, , name]) => name),
      newSheet: changed.map((x) => `${stem(x.file)} (edited).xlsx [Result]`),
      combined: changed.map((x) => `Combined.xlsx [${stem(x.file)}__${x.unit}]`)
    }[mode];
    assert.equal(changed.length, 43);
    assert.deepEqual(changed.map((x) => x.output), want);
    assert.deepEqual(Object.fromEntries(['changed', 'skipped', 'refused'].map((v) => [v, r.rows.filter((x) => x.verdict === v).length])), { changed: 43, skipped: 5, refused: 3 });
    assert.equal(r.released.length, mode === 'combined' ? 0 : 43);
  });

  test(`done 3, ${mode}: the same set and recipe at the same clock release the same bytes twice, and another clock changes them`, async () => {
    const hashes = async (r) => {
      if (r.combined) return [r.combined.sha256];
      return [...r.results.values()].flatMap((x) => x.outputs.map((o) => o.sha256));
    };
    const first = await runBatch(mode);
    const second = await runBatch(mode);
    const a = await hashes(first);
    assert.ok(a.length > 0);
    assert.deepEqual(await hashes(second), a);
    assert.deepEqual(second.released.map((x) => [x.fileId, x.path, sha(x.data)]), first.released.map((x) => [x.fileId, x.path, sha(x.data)]));
    assert.deepEqual(second.rows.map(({ duration_ms: _d, ...x }) => x), first.rows.map(({ duration_ms: _d, ...x }) => x));
    const later = await runBatch(mode, '2026-11-15T10:00:00.000Z');
    assert.notDeepEqual(await hashes(later), a);
  });
}

test('done 4, newFile: every output verifies against its input and no input is touched', async () => {
  const r = await runBatch('newFile');
  const expected = oracle(r.set.files).filter((x) => x.verdict === 'changed');
  const outputs = [...r.results.values()].flatMap((x) => x.outputs);
  assert.equal(outputs.length, 43);
  assert.deepEqual(outputs.map((o) => o.name), expected.map((x) => x.output));
  for (const [i, o] of outputs.entries()) {
    const back = await openWorkbook(o.bytes, o.name);
    assert.deepEqual(back.sheets.map((s) => s.name), ['Result']);
    assert.deepEqual((await readUsedGrid(back, 'Result')).map((row) => row.map((c) => c.v)), expected[i].cells, o.name);
    assert.equal(sha(o.bytes), o.sha256);
  }
  assert.ok(r.rows.filter((x) => x.verdict === 'changed').every((x) => x.verified === true && x.new_hash.length === 64));
  assert.deepEqual(r.set.files.map((f) => sha(f.bytes)), r.set.inputHashes);
});

test('done 4, newSheet: every added sheet verifies against its input, the sheets that were there are unchanged and no input is touched', async () => {
  const r = await runBatch('newSheet');
  const expected = oracle(r.set.files).filter((x) => x.verdict === 'changed');
  let seen = 0;
  for (const result of r.results.values()) {
    if (!result.outputs.length) continue;
    const at = r.set.indexes.findIndex((i) => i.id === result.fileId);
    const source = await openWorkbook(r.set.files[at].bytes, r.set.files[at].name);
    const back = await openWorkbook(result.outputs[0].bytes, result.outputs[0].name);
    assert.deepEqual(back.sheets.slice(0, source.sheets.length).map((s) => s.name), source.sheets.map((s) => s.name));
    for (const s of source.sheets) assert.deepEqual(await readUsedGrid(back, s.name), await readUsedGrid(source, s.name), `${result.outputs[0].name}: ${s.name}`);
    const added = back.sheets.slice(source.sheets.length).map((s) => s.name);
    assert.equal(added.length, result.rows.filter((x) => x.verdict === 'changed').length);
    for (const name of added) {
      const want = expected[seen++];
      assert.deepEqual((await readUsedGrid(back, name)).map((row) => row.map((c) => c.v)), want.cells, `${result.outputs[0].name}: ${name}`);
    }
  }
  assert.equal(seen, 43);
  assert.ok(r.rows.filter((x) => x.verdict === 'changed').every((x) => x.verified === true));
  assert.deepEqual(r.set.files.map((f) => sha(f.bytes)), r.set.inputHashes);
});

test('done 4, combined: every sheet of the combined workbook verifies against its input', async () => {
  const r = await runBatch('combined');
  const expected = oracle(r.set.files).filter((x) => x.verdict === 'changed');
  const back = await openWorkbook(r.combined.bytes, 'Combined.xlsx');
  assert.equal(back.sheets.length, 43);
  assert.deepEqual(back.sheets.map((s) => s.name), expected.map((x) => `${x.file.replace(/\.[^.]+$/, '')}__${x.unit}`));
  for (const [i, s] of back.sheets.entries()) assert.deepEqual((await readUsedGrid(back, s.name)).map((row) => row.map((c) => c.v)), expected[i].cells, s.name);
  assert.ok(r.rows.filter((x) => x.verdict === 'changed').every((x) => x.verified === true && x.new_hash === r.combined.sha256));
  assert.deepEqual(r.set.files.map((f) => sha(f.bytes)), r.set.inputHashes);
});

test('done 5, newFile: the report has a row for every one of the 50 files and for every unit, and says what happened to each', async () => {
  const r = await runBatch('newFile');
  const expected = oracle(r.set.files);
  assert.equal(r.rows.length, 51);
  assert.deepEqual(r.rows.map((x) => [x.file, x.unit, x.verdict, x.reason_code]), expected.map((x) => [x.file, x.unit, x.verdict, x.code]));
  assert.equal(new Set(r.rows.map((x) => x.file)).size, 50);
  assert.equal(new Set(r.rows.filter((x) => x.unit !== '').map((x) => `${x.file}\t${x.unit_index}`)).size, 44);
  const outputs = new Map([...r.results.values()].flatMap((x) => x.outputs.map((o) => [o.name, o.sha256])));
  assert.ok(r.rows.filter((x) => x.verdict === 'changed').every((x) => outputs.get(x.output) === x.new_hash && x.old_hash === ''));
  assert.ok(r.rows.filter((x) => x.verdict !== 'changed').every((x) => x.output === '' && x.new_hash === '' && x.verified === false && x.reason !== ''));
  assert.equal(r.rows.find((x) => x.file === 'c30.xlsx' && x.unit === 'Extra').reason, "The field 'Qty' of the record wasn't found.");
});

test('done 6: the four files that cannot be read get their own reason, three refused and the .xls skipped, and the other 46 are planned and run as if they were not there', async () => {
  const withBad = await runBatch('newFile');
  const set = withBad.set;
  const good = { ...set, files: set.files.filter((f) => !/^(bad-|old|not-a|trunc)/.test(f.name)) };
  const goodIndexes = set.indexes.filter((i) => good.files.some((f) => f.relPath === i.relPath));
  const goodPlan = resolvePlan(recipeFor('newFile'), goodIndexes, { now: WORKED_NOW });
  assert.deepEqual(goodPlan.summary, withBad.plan.summary);
  assert.deepEqual(goodPlan.files.filter((f) => f.actions.length).map((f) => f.actions.map((a) => a.output.name)), withBad.plan.files.filter((f) => f.actions.length).map((f) => f.actions.map((a) => a.output.name)));
  assert.deepEqual(withBad.rows.filter((x) => x.verdict === 'refused').map((x) => [x.file, x.reason_code]), [['bad-encrypted.xlsx', 'file.encrypted'], ['not-a-zip.xlsx', 'file.notWorkbook'], ['truncated.xlsx', 'file.notWorkbook']]);
  assert.deepEqual(withBad.rows.filter((x) => x.verdict === 'skipped' && x.reason_code.startsWith('file.')).map((x) => [x.file, x.reason_code]), [['old.xls', 'file.unsupportedExtension']]);
  assert.equal(withBad.released.length, 43);
});

test('done 8: main-thread memory after a warm-up run stays within 10% over repeated 50-file runs', async () => {
  await runBatch('newFile');
  const used = () => {
    collect();
    const m = process.memoryUsage();
    return m.heapUsed + m.arrayBuffers;
  };
  const baseline = used();
  for (let i = 0; i < 3; i++) {
    await runBatch('newFile');
    const now = used();
    assert.ok(now <= baseline * 1.1 + 4 * 1024 * 1024, `run ${i + 2}: ${Math.round(now / 1048576)} MiB against ${Math.round(baseline / 1048576)} MiB`);
  }
});

const strip = (r) => ({ ...r, bytes: null, sha256: null, outputs: r.outputs && r.outputs.map(({ bytes: _b, ...o }) => o), sheetParts: r.sheetParts && r.sheetParts.map(({ bytes: _b, xml: _x, ...p }) => p), rows: r.rows.map(({ duration_ms: _d, ...x }) => x) });

async function workerRuns(mode, options = {}, damaged = new Map()) {
  const set = await prepare();
  const recipe = recipeFor(mode);
  const plan = resolvePlan(recipe, set.indexes, { now: WORKED_NOW });
  const out = new Map();
  for (const filePlan of plan.files) {
    if (!filePlan.actions.length) continue;
    const at = set.indexes.findIndex((i) => i.id === filePlan.fileId);
    const bytes = damaged.get(set.files[at].name) || set.files[at].bytes;
    out.set(set.files[at].name, await runFilePlan(bytes, set.indexes[at], filePlan, { recipe, now: WORKED_NOW, runId: 'r1', limits: { timeoutMs: 30000 }, ...options }));
  }
  return { set, plan, out };
}

for (const mode of MODES) {
  test(`done 2, ${mode}: the Preview run of each file in the worker gives the rows, names and hashes that the Get run then releases`, async () => {
    const preview = await workerRuns(mode, { dryRun: true });
    const get = await workerRuns(mode);
    assert.equal(preview.out.size, 43);
    for (const [name, result] of get.out) assert.deepEqual(strip(preview.out.get(name)), strip(result), name);
    assert.ok([...preview.out.values()].every((r) => r.outputs.every((o) => o.bytes === undefined || o.bytes === null)), 'a Preview carries no output bytes');
    assert.ok([...get.out.values()].filter((r) => r.outputs.length).every((r) => r.outputs.every((o) => o.bytes && o.bytes.length > 0 && sha(o.bytes) === o.sha256)));
  });
}

test('done 6: a file that is damaged after it was indexed fails its own units with a code, and the other 41 files run exactly as in a clean run', async () => {
  const clean = await workerRuns('newFile');
  const set = clean.set;
  const truncated = set.files.find((f) => f.name === 'b21.xlsx').bytes.slice(0, 150);
  const garbage = await (async () => {
    const wb = await openWorkbook(set.files.find((f) => f.name === 'b22.xlsx').bytes, 'x.xlsx');
    const pkg = wb.pkg.clone();
    const text = await pkg.text('xl/worksheets/sheet1.xml');
    await pkg.setText('xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>', text);
    return pkg.write({ now: CLOCK });
  })();
  const damaged = await workerRuns('newFile', {}, new Map([['b21.xlsx', truncated], ['b22.xlsx', garbage]]));
  assert.deepEqual(damaged.out.get('b21.xlsx').rows.map((x) => [x.unit, x.verdict, x.reason_code, x.output, x.verified]), [['Data', 'failed', 'file.notWorkbook', '', false]]);
  assert.deepEqual(damaged.out.get('b22.xlsx').rows.map((x) => [x.unit, x.verdict, x.reason_code, x.output, x.verified]), [['Data', 'failed', 'xml.parse', '', false]]);
  assert.deepEqual([damaged.out.get('b21.xlsx').outputs, damaged.out.get('b22.xlsx').outputs], [undefined, undefined]);
  const others = [...clean.out.keys()].filter((n) => n !== 'b21.xlsx' && n !== 'b22.xlsx');
  assert.equal(others.length, 41);
  for (const name of others) assert.deepEqual(strip(damaged.out.get(name)), strip(clean.out.get(name)), name);
});

async function workerOne(name, options = {}) {
  const set = await prepare();
  const recipe = recipeFor('newFile');
  const plan = resolvePlan(recipe, set.indexes, { now: WORKED_NOW });
  const at = set.files.findIndex((f) => f.name === name);
  const filePlan = plan.files.find((f) => f.fileId === set.indexes[at].id);
  return runFilePlan(set.files[at].bytes, set.indexes[at], filePlan, { recipe, now: WORKED_NOW, runId: 'r1', limits: { timeoutMs: 30000 }, ...options });
}

test('done 7: a deadline that passes in the middle of a two-unit file reports the unit not started as m.timeout, releases nothing half written, and a fresh deadline for the next file does not inherit it', async () => {
  let calls = 0;
  const stopped = await workerOne('c30.xlsx', { shouldStop: () => calls++ >= 1 });
  assert.deepEqual(stopped.rows.map((x) => [x.unit, x.verdict, x.reason_code, x.output, x.verified]), [['Extra', 'skipped', 'skip.missingColumn', '', false], ['Tail', 'failed', 'm.timeout', '', false]]);
  assert.equal(stopped.rows[1].reason, 'the deadline passed before the next unit');
  assert.deepEqual([stopped.outputs, stopped.bytes, stopped.sha256], [[], null, null]);
  let first = 0;
  const lands = await workerOne('c30.xlsx', { shouldStop: () => first++ >= 2 });
  assert.deepEqual(lands.rows.map((x) => [x.unit, x.verdict, x.reason_code, x.verified]), [['Extra', 'skipped', 'skip.missingColumn', false], ['Tail', 'changed', '', true]]);
  assert.deepEqual(lands.outputs.map((o) => o.name), ['c30__Tail.xlsx']);
  const next = await workerOne('d37.xlsx', { shouldStop: () => false });
  assert.deepEqual(next.rows.map((x) => [x.unit, x.verdict]), [['Data', 'changed']]);
});

test('done 7: the deadline at the first unit of a one-unit file is a failed row with m.timeout and no output', async () => {
  const none = await workerOne('b23.xlsx', { shouldStop: () => true });
  assert.deepEqual(none.rows.map((x) => [x.unit, x.verdict, x.reason_code, x.output, x.verified]), [['Data', 'failed', 'm.timeout', '', false]]);
  assert.deepEqual([none.outputs, none.bytes, none.sha256], [[], null, null]);
});
