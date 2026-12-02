import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ext } from './helpers.js';
import { NEW_M, inject, openSet, getButton, previewState } from './fable-batch.js';
import { b64, download, reopen, shownRow, previewRecipe, applyChain } from './fable-ops.js';

const simple = new Uint8Array(readFileSync(ext('pq_simple.xlsx')));
const USES_BASE_M = 'let\n    Source = Base\nin\n    Source';

const built = (page) => applyChain(page, 'a.xlsx', simple, [{ op: 'add', name: 'Base', text: NEW_M }, { op: 'add', name: 'Top', text: USES_BASE_M }]);

test('fable ops: renaming a query that another query refers to is refused in words, and Get is not offered', async ({ page }) => {
  const bytes = await built(page);
  await openSet(page, [['a.xlsx', null, b64(bytes)]]);
  await previewRecipe(page, inject({ target: 'query', op: 'rename', name: 'Base', newName: 'Base2' }));
  const plan = await previewState(page);
  expect(plan.rows.map((r) => [r.file, r.verdict, r.code])).toEqual([['a.xlsx', 'refused', 'refused.referenced']]);
  expect((await shownRow(page, 0))[5]).toContain('Other queries refer to this name, so it cannot be renamed. Nothing was changed.');
  await expect(getButton(page)).toBeHidden();
});

test('fable ops: renaming a query that nothing refers to changes only its name in the written workbook', async ({ page }) => {
  const bytes = await built(page);
  await openSet(page, [['a.xlsx', null, b64(bytes)]]);
  const before = await reopen(new Map([['books/a.xlsx', bytes]]), 'books/a.xlsx');
  await previewRecipe(page, inject({ target: 'query', op: 'rename', name: 'Top', newName: 'Top2' }));
  const plan = await previewState(page);
  expect(plan.rows.map((r) => [r.file, r.action, r.verdict])).toEqual([['a.xlsx', 'rename', 'changed']]);
  const after = await reopen(await download(page), 'books/a.xlsx');
  expect(after.status).toBe('ready');
  expect(after.queries.map((q) => q.name).sort()).toEqual(['Base', 'StudentResults', 'Top2']);
  for (const name of ['Base', 'StudentResults']) expect(after.queries.find((q) => q.name === name).hash, name).toBe(before.queries.find((q) => q.name === name).hash);
  expect(after.queries.find((q) => q.name === 'Top2').hash).toBe(before.queries.find((q) => q.name === 'Top').hash);
});
