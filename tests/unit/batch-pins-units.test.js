import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { runUnit, runFileUnits } from '../../src/batch/execute/units.js';
import { fixture } from './helpers.js';

const NOW = '2026-11-14T10:00:00.000Z';
const FILE = { name: '2024-sales.xlsx', relPath: 'east/2024-sales.xlsx' };
const recipeWith = (m) => parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope: { type: 'sheets', match: 'all' }, query: { source: 'inline', m } })).recipe;
const workbookUnit = (name = 'plain_table', index = 1) => ({ fileId: 'f1', kind: 'workbook', name, index });
const open = (name) => openWorkbook(fixture(name), name);
const CONTENT = 'Excel.CurrentWorkbook(){[Name="DogShowResults"]}[Content]';

test('S14: a syntax error is reported at its line and column in the query text, whatever the lines before it', async () => {
  const wb = await open('plain_table.xlsx');
  const first = await runUnit(wb, FILE, workbookUnit(), recipeWith('let\n  x = 1 +\nin x'), { now: NOW });
  assert.equal(first.status, 'error');
  assert.deepEqual([first.error.code, first.error.line, first.error.col], ['unit.parse', 3, 1]);
  const later = await runUnit(wb, FILE, workbookUnit(), recipeWith('\n\n1 +'), { now: NOW });
  assert.deepEqual([later.error.code, later.error.line, later.error.col], ['unit.parse', 3, 4]);
});

test('S14: a unit that failed took no time', async () => {
  const wb = await open('plain_table.xlsx');
  const parse = await runUnit(wb, FILE, workbookUnit(), recipeWith('1 +'), { now: NOW });
  assert.equal(parse.durationMs, 0);
  const notTable = await runUnit(wb, FILE, workbookUnit(), recipeWith('1'), { now: NOW });
  assert.equal(notTable.error.code, 'unit.notTable');
  assert.equal(notTable.durationMs, 0);
});

test('S14: an empty output name is no output name', async () => {
  const wb = await open('plain_table.xlsx');
  const unit = workbookUnit();
  const plan = (name) => ({ units: [unit], actions: [{ op: 'transform', unit: { index: unit.index }, output: { name } }] });
  const named = await runFileUnits(wb, FILE, plan('Totals'), recipeWith(CONTENT), { now: NOW });
  assert.equal(named.runs[0].outputName, 'Totals');
  const empty = await runFileUnits(wb, FILE, plan(''), recipeWith(CONTENT), { now: NOW });
  assert.equal(empty.runs[0].status, 'ok');
  assert.equal(empty.runs[0].outputName, null);
});
