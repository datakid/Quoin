import test from 'node:test';
import assert from 'node:assert/strict';
import v8 from 'node:v8';
import vm from 'node:vm';
import { openWorkbook } from '../../src/core/workbook.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { reportRows, releasedFiles } from '../../src/app/outputs.js';
import { buildWorkedExample, CLEAN_SALES_M, WORKED_NOW } from '../fixtures/generators/worked-example.js';

const READABLE = 300;
const SHEETS = 4;
const STOP_AFTER = 120;

v8.setFlagsFromString('--expose-gc');
const collect = vm.runInNewContext('gc');

let prepared = null;
async function prepare() {
  if (prepared) return prepared;
  const files = await buildWorkedExample({ size: READABLE, sheetsPerFile: SHEETS });
  const indexes = [];
  for (const [i, f] of files.entries()) indexes.push(await indexWorkbook(f.bytes, { id: `f${String(i).padStart(4, '0')}`, name: f.name, relPath: f.relPath, size: f.bytes.length }));
  const recipe = parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope: { type: 'sheets', match: 'all' }, query: { source: 'inline', m: CLEAN_SALES_M }, output: { mode: 'newFile' } })).recipe;
  prepared = { files, indexes, recipe, plan: resolvePlan(recipe, indexes, { now: WORKED_NOW }) };
  return prepared;
}

async function run(set, stopAfter = Infinity) {
  const results = new Map();
  let started = 0;
  let stopped = false;
  for (const filePlan of set.plan.files) {
    if (!filePlan.actions.length) continue;
    if (stopped) break;
    const at = set.indexes.findIndex((i) => i.id === filePlan.fileId);
    const wb = await openWorkbook(set.files[at].bytes, set.files[at].name);
    const result = await executeFile(wb, filePlan, { now: WORKED_NOW, recipe: set.recipe, meta: set.indexes[at], runId: 'r1' });
    started++;
    if (started > stopAfter) {
      stopped = true;
      continue;
    }
    results.set(filePlan.fileId, result);
  }
  const perFile = new Map([...results].map(([id, r]) => [id, { outputs: r.outputs, rows: r.rows }]));
  return { results, rows: reportRows(set.plan, set.indexes, results, 'r1'), released: releasedFiles({ indexes: set.indexes, perFile }), started, stopped };
}

const stable = (rows) => rows.map(({ duration_ms: _ignored, ...rest }) => rest);

test('the scale set is 300 workbooks, 1,200 units and the two files that cannot be read', async () => {
  const set = await prepare();
  assert.equal(set.files.length, READABLE + 2);
  assert.deepEqual([set.plan.summary.files, set.plan.summary.units], [READABLE, READABLE * SHEETS]);
  assert.deepEqual(set.plan.summary.groups, [{ unitsPerFile: SHEETS, files: READABLE }]);
  assert.deepEqual(set.plan.files.map((f) => f.fileId), [...set.indexes].sort((a, b) => (a.relPath < b.relPath ? -1 : 1)).map((i) => i.id));
  assert.deepEqual(set.plan.files.filter((f) => f.skipped).map((f) => f.skipped.code), ['file.unsupportedExtension', 'file.unsupportedExtension']);
});

test('a run over every file accounts for each of the 1,200 units once, writes one output per changed unit and releases nothing else', async () => {
  const set = await prepare();
  const full = await run(set);
  const units = full.rows.filter((r) => r.unit !== '');
  assert.equal(units.length, READABLE * SHEETS);
  assert.deepEqual(Object.fromEntries(['changed', 'skipped'].map((v) => [v, units.filter((r) => r.verdict === v).length])), { changed: 1140, skipped: 60 });
  assert.ok(units.filter((r) => r.verdict === 'changed').every((r) => r.verified === true && r.output !== ''));
  assert.ok(units.filter((r) => r.verdict === 'skipped').every((r) => r.reason_code === 'skip.missingColumn' && r.output === '' && r.verified === false));
  assert.equal(new Set(units.map((r) => `${r.folder}${r.file}\t${r.unit_index}`)).size, units.length);
  assert.equal(full.rows.filter((r) => r.unit === '' && r.verdict === 'skipped').length, 2);
  assert.equal(full.released.length, 1140);
  assert.equal(new Set(full.released.map((x) => x.path.toLowerCase())).size, 1140);
  const pathOf = new Map(set.indexes.map((i) => [i.id, i.relPath]));
  const released = full.released.map((x) => pathOf.get(x.fileId));
  assert.deepEqual(released, [...released].sort());
});

test('a stop in the middle leaves no partial output, accounts for every file and gives the same result when repeated', async () => {
  const set = await prepare();
  const first = await run(set, STOP_AFTER);
  assert.equal(first.stopped, true);
  assert.equal(first.started, STOP_AFTER + 1);
  const done = new Set(first.results.keys());
  assert.equal(done.size, STOP_AFTER);
  const unitRows = first.rows.filter((r) => r.verdict !== 'cancelled' && r.unit !== '');
  assert.equal(unitRows.length, STOP_AFTER * SHEETS);
  const cancelled = first.rows.filter((r) => r.verdict === 'cancelled');
  assert.equal(cancelled.length, (READABLE - STOP_AFTER) * SHEETS);
  assert.ok(cancelled.every((r) => r.reason_code === 'pool.cancelled' && r.output === '' && r.verified === false && r.unit !== ''));
  assert.equal(new Set(first.rows.map((r) => `${r.folder}${r.file}`)).size, READABLE + 2, 'every file has a row');
  assert.ok(first.released.every((x) => done.has(x.fileId)), 'nothing from a file that did not finish is released');
  assert.equal(first.released.length, unitRows.filter((r) => r.verdict === 'changed').length);
  for (const r of first.results.values()) assert.ok(r.rows.every((x) => x.verdict !== 'changed' || r.outputs.some((o) => o.name === x.output && o.sha256 === x.new_hash)));
  const second = await run(set, STOP_AFTER);
  assert.deepEqual(stable(second.rows), stable(first.rows));
  assert.deepEqual(second.released.map((x) => [x.fileId, x.path]), first.released.map((x) => [x.fileId, x.path]));
  assert.deepEqual(second.released.map((x) => x.data.length), first.released.map((x) => x.data.length));
});

test('main-thread memory after a warm-up run stays within 10% across repeated stopped runs', async () => {
  const set = await prepare();
  await run(set, STOP_AFTER / 2);
  const used = () => {
    collect();
    const m = process.memoryUsage();
    return m.heapUsed + m.arrayBuffers;
  };
  const baseline = used();
  for (let i = 0; i < 2; i++) {
    await run(set, STOP_AFTER / 2);
    const now = used();
    assert.ok(now <= baseline * 1.1 + 4 * 1024 * 1024, `run ${i + 2}: ${Math.round(now / 1048576)} MiB against a baseline of ${Math.round(baseline / 1048576)} MiB`);
  }
});
