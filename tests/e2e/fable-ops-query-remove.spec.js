import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ext } from './helpers.js';
import { NEW_M, inject, openSet, getButton, previewState } from './fable-batch.js';
import { b64, download, reopen, shownRow, previewRecipe, applyChain } from './fable-ops.js';

const simple = new Uint8Array(readFileSync(ext('pq_simple.xlsx')));
const USES_BASE_M = 'let\n    Source = Base\nin\n    Source';

test('fable ops: removing a query that nothing loads or uses takes it out of the written workbook and leaves the others as they were', async ({ page }) => {
  const withSpare = await applyChain(page, 'a.xlsx', simple, [{ op: 'add', name: 'Spare', text: NEW_M }]);
  await openSet(page, [['a.xlsx', null, b64(withSpare)], ['b.xlsx', null, b64(simple)]]);
  const before = await reopen(new Map([['books/a.xlsx', withSpare]]), 'books/a.xlsx');
  await previewRecipe(page, inject({ target: 'query', op: 'remove', name: 'Spare' }));
  const plan = await previewState(page);
  expect(plan.rows.map((r) => [r.file, r.action, r.verdict])).toEqual([['a.xlsx', 'remove', 'changed'], ['b.xlsx', 'remove', 'skipped']]);
  const entries = await download(page);
  const after = await reopen(entries, 'books/a.xlsx');
  expect(after.status).toBe('ready');
  expect(after.queries.map((q) => q.name)).toEqual(['StudentResults']);
  expect(after.queries[0].hash).toBe(before.queries.find((q) => q.name === 'StudentResults').hash);
  expect([...entries.keys()]).not.toContain('books/b.xlsx');
});

test('fable ops: removing a query that another query uses is refused in words, shows in the table, and Get is not offered', async ({ page }) => {
  const built = await applyChain(page, 'a.xlsx', simple, [{ op: 'add', name: 'Base', text: NEW_M }, { op: 'add', name: 'Top', text: USES_BASE_M }]);
  await openSet(page, [['a.xlsx', null, b64(built)]]);
  await previewRecipe(page, inject({ target: 'query', op: 'remove', name: 'Base' }));
  const plan = await previewState(page);
  expect(plan.rows.map((r) => [r.file, r.verdict, r.code])).toEqual([['a.xlsx', 'refused', 'refused.usedBy']]);
  expect((await shownRow(page, 0))[5]).toContain('Other queries use this one, so it cannot be removed. Nothing was changed.');
  await expect(getButton(page)).toBeHidden();
});
