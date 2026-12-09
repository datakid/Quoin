import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { executeFilePlan } from '../../src/batch/execute/collect.js';

const NOW = '2026-11-14T10:00:00.000Z';
const recipeOf = (body) => parseRecipe(JSON.stringify({ v: 1, ...body })).recipe;

const index = (over = {}) => ({
  id: 'f1',
  name: 'a.xlsx',
  relPath: 'a.xlsx',
  size: 10,
  status: 'ready',
  refused: null,
  format: 'xlsx',
  sheets: [],
  tables: [],
  queries: [],
  modules: [],
  pq: { editable: true, reason: null },
  vba: { present: false, signed: false, locked: false, writable: true },
  warnings: [],
  ...over
});

test('S16b: a collect plan gives an unreadable query half and an unreadable macro half an action each, in that order', () => {
  const both = index({ pq: { editable: false, reason: 'pq.format' }, vba: { present: true, signed: false, locked: false, writable: false, error: 'vba.unreadable' } });
  const plan = resolvePlan(recipeOf({ recipe: 'collect' }), [both], { now: NOW });
  assert.deepEqual(plan.files[0].actions.map((a) => [a.op, a.target.type, a.target.name]), [['collect', 'query', '(queries)'], ['collect', 'module', '(macros)']]);
});

test('S16b: a file a replace recipe has nothing to do in is planned by rule and skipped as not applicable', () => {
  const replace = recipeOf({ recipe: 'replace', replace: { in: ['m'], find: 'a', with: 'b', kind: 'text', matchCase: true } });
  const file = resolvePlan(replace, [index()], { now: NOW }).files[0];
  assert.deepEqual([file.source, file.skipped.code, file.actions.length], ['rule', 'skip.notApplicable', 0]);
});

test('S16b: a collect action for a query or module the readable workbook does not hold is skipped as not applicable, not refused', async () => {
  const bytes = new Uint8Array(fs.readFileSync(new URL('../fixtures/workbooks/mixed.xlsm', import.meta.url)));
  const meta = { id: 'f0001', name: 'mixed.xlsm', relPath: 'mixed.xlsm', size: bytes.length };
  const filePlan = resolvePlan(recipeOf({ recipe: 'collect' }), [await indexWorkbook(bytes, meta)], { now: NOW }).files[0];
  const unit = filePlan.units[0];
  const action = (type) => ({ unit, op: 'collect', target: { type, name: 'Nope' }, compute: null, output: null, replaces: null });
  const result = await executeFilePlan(bytes, meta, { ...filePlan, actions: [action('query'), action('module')] }, { now: NOW, runId: 'r1' });
  assert.deepEqual(result.rows.map((r) => [r.verdict, r.reason_code]), [['skipped', 'skip.notApplicable'], ['skipped', 'skip.notApplicable']]);
});
