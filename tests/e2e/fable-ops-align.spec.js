import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ext, fx } from './helpers.js';
import { NEW_M, openSet, getButton, previewState, indexOf } from './fable-batch.js';
import { b64, download, reopen, previewRecipe, applyChain } from './fable-ops.js';

const simple = new Uint8Array(readFileSync(ext('pq_simple.xlsx')));
const hashOf = (ix, file, name) => ix.find((i) => i.relPath === `books/${file}`).queries.find((q) => q.name === name).hash;

test('fable ops: align gives a file whose query differs the chosen version, leaves a file that already has it, and skips a file without that query', async ({ page }) => {
  const other = await applyChain(page, 'a-other.xlsx', simple, [{ op: 'replace', name: 'StudentResults', text: NEW_M }]);
  await openSet(page, [['a-other.xlsx', null, b64(other)], ['csv-query.xlsx', fx('csv-query.xlsx')], ['mixed.xlsm', fx('mixed.xlsm')]]);
  const before = await indexOf(page);
  const chosen = hashOf(before, 'csv-query.xlsx', 'StudentResults');
  expect(hashOf(before, 'a-other.xlsx', 'StudentResults')).not.toBe(chosen);
  await previewRecipe(page, { recipe: 'align', v: 1, align: { target: 'query', name: 'StudentResults', hash: chosen } });
  const plan = await previewState(page);
  const row = (file) => plan.rows.find((r) => r.file === file);
  expect([row('a-other.xlsx').verdict, row('csv-query.xlsx').verdict, row('mixed.xlsm').verdict]).toEqual(['changed', 'unchanged', 'skipped']);
  expect(row('a-other.xlsx').newHash).toBe(chosen);
  expect(row('a-other.xlsx').oldHash).toBe(hashOf(before, 'a-other.xlsx', 'StudentResults'));
  const entries = await download(page);
  expect([...entries.keys()]).not.toContain('books/mixed.xlsm');
  const now = await reopen(entries, 'books/a-other.xlsx');
  expect(now.status).toBe('ready');
  expect(now.queries.find((q) => q.name === 'StudentResults').hash).toBe(chosen);
});

test('fable ops: align to a version every file already has changes nothing and offers nothing to get', async ({ page }) => {
  await openSet(page, [['csv-query.xlsx', fx('csv-query.xlsx')], ['pq_simple.xlsx', ext('pq_simple.xlsx')]]);
  const before = await indexOf(page);
  const chosen = hashOf(before, 'csv-query.xlsx', 'StudentResults');
  await previewRecipe(page, { recipe: 'align', v: 1, align: { target: 'query', name: 'StudentResults', hash: chosen } });
  const plan = await previewState(page);
  expect(plan.rows.map((r) => r.verdict)).toEqual(['unchanged', 'unchanged']);
  await expect(getButton(page)).toBeHidden();
});
