import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ext, fx } from './helpers.js';
import { NEW_M, openSet, previewButton, matrix, previewState, indexOf } from './fable-batch.js';
import { b64, download, reopen, previewRecipe, applyChain } from './fable-ops.js';

const simple = new Uint8Array(readFileSync(ext('pq_simple.xlsx')));
const longRun = 'a'.repeat(45);
const EVIL_M = `let\n    Source = "${longRun}!"\nin\n    Source`;
const regexRecipe = (find, replacement, timeoutMs) => ({
  recipe: 'replace',
  v: 1,
  replace: { in: ['m', 'vba'], find, with: replacement, kind: 'regex', matchCase: true },
  more: { limits: { timeoutMs } }
});

test('fable ops: a regex with a group changes M and VBA together, and the written workbook carries the hashes the preview promised', async ({ page }) => {
  await openSet(page, [['mixed.xlsm', fx('mixed.xlsm')]]);
  const before = (await indexOf(page))[0];
  await previewRecipe(page, regexRecipe('(DateTime|MsgBox)', 'My$1', 30000));
  const rows = (await previewState(page)).rows;
  const changed = rows.filter((r) => r.verdict === 'changed');
  expect(changed.length).toBe(2);
  const changedRows = matrix(page).locator('.grid-row').filter({ hasText: 'Yes' });
  await expect(changedRows).toHaveCount(2);
  const added = [];
  for (let i = 0; i < 2; i++) {
    await changedRows.nth(i).locator('.grid-cell:not(.grid-index)').first().click();
    added.push(await page.locator('.set-detail tr.diff-add .diff-text').allTextContents());
  }
  const addedText = added.flat().join('\n');
  expect(addedText).toContain('MyDateTime');
  expect(addedText).toContain('MyMsgBox');
  expect(addedText).not.toContain('$1');
  const entries = await download(page);
  const now = await reopen(entries, 'books/mixed.xlsm');
  const queryHashes = now.queries.map((q) => q.hash);
  const moduleHashes = now.modules.map((m) => m.hash);
  expect(changed.filter((r) => queryHashes.includes(r.newHash)).length).toBe(1);
  expect(changed.filter((r) => moduleHashes.includes(r.newHash)).length).toBe(1);
  for (const r of rows.filter((x) => x.verdict === 'unchanged')) expect([...queryHashes, ...moduleHashes]).toContain(r.oldHash);
  expect(now.modules.map((m) => m.name)).toEqual(before.modules.map((m) => m.name));
});

test('fable ops: a regex that matches inside a long line is applied to that file and the next file is processed too', async ({ page }) => {
  const evil = await applyChain(page, 'a-evil.xlsx', simple, [{ op: 'add', name: 'Evil', text: EVIL_M }]);
  await openSet(page, [['a-evil.xlsx', null, b64(evil)], ['mixed.xlsm', fx('mixed.xlsm')]]);
  await previewRecipe(page, regexRecipe('a+!', 'b!', 30000));
  const plan = await previewState(page);
  expect(plan.rows.filter((r) => r.file === 'a-evil.xlsx' && r.verdict === 'changed').length).toBe(1);
  expect(plan.rows.filter((r) => r.file === 'mixed.xlsm').length).toBeGreaterThan(0);
});

test('fable ops: a pattern that backtracks without end stops that file at the time limit as failed with m.timeout, the page stays usable and the next file is processed', async ({ page }) => {
  test.fail(true, 'RV5: the time limit is only checked between matches, so one search never stops');
  test.setTimeout(25000);
  const evil = await applyChain(page, 'a-evil.xlsx', simple, [{ op: 'add', name: 'Evil', text: EVIL_M }]);
  await openSet(page, [['a-evil.xlsx', null, b64(evil)], ['mixed.xlsm', fx('mixed.xlsm')]]);
  await page.locator('input[aria-label="Recipe file"]').setInputFiles({ name: 'my.quoin-recipe.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(regexRecipe('(a+)+$', 'x', 1000))) });
  await previewButton(page).click();
  const ping = Date.now();
  await page.evaluate(() => document.title);
  expect(Date.now() - ping).toBeLessThan(2000);
  await expect(matrix(page)).toBeVisible({ timeout: 12000 });
  const plan = await previewState(page);
  const evilRows = plan.rows.filter((r) => r.file === 'a-evil.xlsx');
  expect(evilRows.map((r) => [r.verdict, r.code])).toEqual([['failed', 'm.timeout']]);
  expect(plan.rows.filter((r) => r.file === 'mixed.xlsm').length).toBeGreaterThan(0);
});
