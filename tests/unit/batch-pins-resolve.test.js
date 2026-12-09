import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';

const NOW = '2026-11-14T10:00:00.000Z';
const collect = parseRecipe(JSON.stringify({ recipe: 'collect', v: 1 })).recipe;

const ready = (id, relPath) => ({
  id,
  name: relPath.split('/').pop(),
  relPath,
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
  warnings: []
});

const order = (files) => resolvePlan(collect, files, { now: NOW }).files.map((f) => f.fileId);

test('S14: files are in relative path order, and two files with the same path are in id order whatever order they came in', () => {
  assert.deepEqual(order([ready('f2', 'b.xlsx'), ready('f1', 'a.xlsx')]), ['f1', 'f2']);
  assert.deepEqual(order([ready('a', 'east/x.xlsx'), ready('b', 'east/x.xlsx')]), ['a', 'b']);
  assert.deepEqual(order([ready('b', 'east/x.xlsx'), ready('a', 'east/x.xlsx')]), ['a', 'b']);
  assert.deepEqual(order([ready('c', 'east/x.xlsx'), ready('a', 'east/x.xlsx'), ready('b', 'east/x.xlsx')]), ['a', 'b', 'c']);
});
