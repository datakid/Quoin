import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { readUsedGrid } from '../../src/core/cells.js';
import { expectedGrid, sameGrid } from '../../src/core/sheet/grid.js';
import { buildBindingWorkbook } from '../../src/core/snapshot.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { combineOutputs } from '../../src/batch/execute/combine.js';
import { buildWorkedExample, WORKED_NOW } from '../fixtures/generators/worked-example.js';
import { fixture } from './helpers.js';

const CURRENT = 'Excel.CurrentWorkbook(){[Name="{unit.name}"]}[Content]';
const CLOCK = new Date(WORKED_NOW);
const MODES = ['newFile', 'newSheet', 'combined'];
const DEADLINE = 'the deadline passed before the next unit';

let source = null;
async function sheets4() {
  if (source) return source;
  const file = (await buildWorkedExample({ size: 10, sheetsPerFile: 4 }))[0];
  source = { name: file.name, relPath: file.relPath, bytes: file.bytes };
  return source;
}

const recipeOf = (m, scope, output) => parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope, query: { source: 'inline', m }, output })).recipe;

async function runWith(file, recipe, shouldStop) {
  const wb = await openWorkbook(file.bytes, file.name);
  const index = await indexWorkbook(file.bytes, { id: 'f1', name: file.name, relPath: file.relPath, size: file.bytes.length });
  const plan = resolvePlan(recipe, [index], { now: WORKED_NOW });
  const result = await executeFile(wb, plan.files[0], { now: WORKED_NOW, recipe, meta: index, runId: 'r1', shouldStop });
  return { wb, index, plan, result, binding: await buildBindingWorkbook(wb) };
}

const stopAfter = (k) => {
  let calls = 0;
  return () => calls++ >= k;
};

const expectedOf = (binding, name) => {
  const item = binding.items.find((i) => i.name === name && i.kind === 'Sheet');
  return [item.columns.map((c) => ({ t: 's', v: c })), ...item.rows];
};

async function landed(mode, r) {
  if (mode === 'newFile') return r.result.outputs.map((o) => ({ bytes: o.bytes, sheet: 'Result', unit: o.unit.name }));
  if (mode === 'newSheet') {
    if (!r.result.outputs.length) return [];
    const back = await openWorkbook(r.result.outputs[0].bytes, 'out.xlsx');
    return back.sheets.slice(r.wb.sheets.length).map((s) => ({ bytes: r.result.outputs[0].bytes, sheet: s.name }));
  }
  if (!r.result.sheetParts.length) return [];
  const combined = await combineOutputs([r.result], { now: CLOCK });
  return combined.sheetNames.map((sheet) => ({ bytes: combined.bytes, sheet }));
}

const SCOPE = { type: 'sheets', match: 'all' };

test('the scope of these tests is one workbook with four sheet units', async () => {
  const r = await runWith(await sheets4(), recipeOf(CURRENT, SCOPE, { mode: 'newFile' }));
  assert.deepEqual(r.plan.files[0].units.map((u) => u.name), ['Data', 'Notes', 'Tail', 'More']);
  assert.deepEqual(r.result.rows.map((x) => x.verdict), ['changed', 'changed', 'changed', 'changed']);
});

for (const mode of MODES) {
  for (const k of [0, 1, 3]) {
    test(`${mode}: a deadline after unit ${k} of 4 lands ${k} units and reports the other ${4 - k} as failed with m.timeout`, async () => {
      const file = await sheets4();
      const recipe = recipeOf(CURRENT, SCOPE, { mode });
      const r = await runWith(file, recipe, stopAfter(k));
      assert.equal(r.result.rows.length, 4);
      assert.deepEqual(r.result.rows.map((x) => x.verdict), ['changed', 'changed', 'changed', 'changed'].map((v, i) => (i < k ? v : 'failed')));
      assert.deepEqual(r.result.rows.slice(k).map((x) => [x.unit, x.reason_code, x.reason, x.verified, x.output]), ['Data', 'Notes', 'Tail', 'More'].slice(k).map((name) => [name, 'm.timeout', DEADLINE, false, '']));
      assert.ok(r.result.rows.slice(0, k).every((x) => x.verified === true && x.reason_code === ''));
      assert.equal(r.result.failures.length, 4 - k);
      const parts = await landed(mode, r);
      assert.equal(parts.length, k, 'only the units that finished are written');
      for (const [i, part] of parts.entries()) {
        const back = await openWorkbook(part.bytes, 'x.xlsx');
        assert.ok(sameGrid(expectedOf(r.binding, ['Data', 'Notes', 'Tail', 'More'][i]), await readUsedGrid(back, part.sheet)), `${part.sheet} reads back as its source`);
      }
      if (k === 0) assert.deepEqual([r.result.outputs, r.result.bytes, r.result.sha256, r.result.sheetParts], [[], null, null, []]);
      const again = await runWith(file, recipe, stopAfter(k));
      assert.deepEqual((await landed(mode, again)).map((p) => p.sheet), parts.map((p) => p.sheet));
      assert.deepEqual(again.result.outputs.map((o) => o.sha256), r.result.outputs.map((o) => o.sha256), 'the released bytes are the same when the same deadline fires at the same unit');
      assert.deepEqual(again.result.rows.map(({ duration_ms: _d, ...x }) => x), r.result.rows.map(({ duration_ms: _d, ...x }) => x));
    });
  }

  test(`${mode}: a deadline that never fires lands all four units`, async () => {
    const r = await runWith(await sheets4(), recipeOf(CURRENT, SCOPE, { mode }), () => false);
    assert.deepEqual(r.result.rows.map((x) => x.verdict), ['changed', 'changed', 'changed', 'changed']);
    assert.equal((await landed(mode, r)).length, 4);
  });
}

test('a unit whose output is named like a table of the workbook keeps verdict changed, carries output.nameTaken and is still written', async () => {
  const file = { name: 'pq_simple.xlsx', relPath: 'pq_simple.xlsx', bytes: fixture('pq_simple.xlsx') };
  const taken = await runWith(file, recipeOf(CURRENT, { type: 'tables', match: 'all' }, { mode: 'newSheet', name: '{unit.name}' }));
  assert.deepEqual(taken.result.rows.map((x) => [x.unit, x.verdict, x.reason_code, x.verified]), [['StudentNames', 'changed', 'output.nameTaken', true], ['StudentResults', 'changed', 'output.nameTaken', true]]);
  const back = await openWorkbook(taken.result.outputs[0].bytes, 'out.xlsx');
  assert.equal(back.sheets.length, taken.wb.sheets.length + 2);
  const free = await runWith(file, recipeOf(CURRENT, { type: 'tables', match: 'all' }, { mode: 'newSheet', name: '{unit.name}-out' }));
  assert.deepEqual(free.result.rows.map((x) => [x.verdict, x.reason_code]), [['changed', ''], ['changed', '']]);
});

test('a unit whose output is named like a table is flagged in combined output too, and one that is not is not', async () => {
  const bytes = fixture('pq_simple.xlsx');
  const file = { name: 'pq_simple.xlsx', relPath: 'pq_simple.xlsx', bytes };
  const taken = await runWith(file, recipeOf(CURRENT, { type: 'tables', match: 'all' }, { mode: 'combined', name: '{unit.name}' }));
  assert.deepEqual(taken.result.rows.map((x) => [x.verdict, x.reason_code]), [['changed', 'output.nameTaken'], ['changed', 'output.nameTaken']]);
  assert.equal(taken.result.sheetParts.length, 2);
  const free = await runWith(file, recipeOf(CURRENT, { type: 'tables', match: 'all' }, { mode: 'combined', name: 'Out-{unit.name}' }));
  assert.deepEqual(free.result.rows.map((x) => x.reason_code), ['', '']);
});
