import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ext } from './helpers.js';
import { openSet, give, previewButton, getButton, matrix, zipOf, previewState, indexOf, inject } from './fable-batch.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { applyChangeSet, emptyChangeSet } from '../../src/core/save.js';
import { checkSection } from '../../src/core/m/engine.js';
import { parseCsv } from '../../scripts/read-excel-results.mjs';

const NOW = new Date(2026, 10, 14, 10, 0, 0);
const M = (body) => `let\n    Source = ${body}\nin\n    Source`;

const derive = async (path, edit) => {
  const wb = await openWorkbook(new Uint8Array(readFileSync(path)), 'x.xlsx');
  const cs = emptyChangeSet();
  edit(cs);
  return Buffer.from((await applyChangeSet(wb, cs, { now: NOW, checkSection })).bytes).toString('base64');
};
const download = async (page) => {
  const [file] = await Promise.all([page.waitForEvent('download'), getButton(page).click()]);
  return zipOf(file);
};
const reopen = (entries, path) => indexWorkbook(entries.get(path), { id: 'x', name: path.split('/').pop(), relPath: path, size: entries.get(path).length });
const shownReason = (page, at) => page.evaluate((i) => window.__quoin.shell.matrix.grid.rowAt(i)[5], at);
const run = async (page, files, recipe) => {
  await openSet(page, files);
  await give(page, recipe);
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  return previewState(page);
};
const rename = (name, newName) => inject({ target: 'query', op: 'rename', name, newName });

const chain = () => derive(ext('pq_simple.xlsx'), (cs) => {
  cs.queries.add.set('Base', M('1'));
  cs.queries.add.set('Uses', M('Base + 1'));
});
const lonely = () => derive(ext('pq_simple.xlsx'), (cs) => cs.queries.add.set('Lonely', M('2')));

test('fable writer: renaming a query that other queries refer to, or one that loads to the workbook, is refused with the reason', async ({ page }) => {
  const plan = await run(page, [['chain.xlsx', null, await chain()]], rename('Base', 'BaseNew'));
  expect(plan.rows.map((r) => [r.file, r.action, r.verdict, r.code])).toEqual([['chain.xlsx', 'rename', 'refused', 'refused.referenced']]);
  expect(await shownReason(page, 0)).toBe('Other queries refer to this name, so it cannot be renamed. Nothing was changed. (Uses)');
  await expect(getButton(page)).toHaveCount(0);
  await give(page, rename('StudentResults', 'Results'));
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  const loaded = await previewState(page);
  expect(loaded.rows.map((r) => [r.file, r.verdict, r.code])).toEqual([['chain.xlsx', 'refused', 'refused.renameLoaded']]);
  expect(await shownReason(page, 0)).toBe("This query's results are in the workbook (in a table or a connection), so it cannot be renamed. Nothing was changed. (loaded to StudentResults!StudentResults)");
  await expect(getButton(page)).toHaveCount(0);
  expect(page.__problems).toEqual([]);
});

test('fable writer: renaming a query nobody refers to writes the workbook with the new name and the same text, and touches no other query', async ({ page }) => {
  const files = [['pq_simple.xlsx', ext('pq_simple.xlsx')], ['lonely.xlsx', null, await lonely()]];
  const plan = await run(page, files, rename('Lonely', 'Solo'));
  expect(plan.rows.map((r) => [r.file, r.action, r.verdict, r.code])).toEqual([['lonely.xlsx', 'rename', 'changed', ''], ['pq_simple.xlsx', 'rename', 'skipped', 'skip.notApplicable']]);
  const before = (await indexOf(page)).find((i) => i.relPath === 'books/lonely.xlsx');
  const entries = await download(page);
  expect([...entries.keys()].sort()).toEqual(['books/lonely.xlsx', 'report.csv']);
  const after = await reopen(entries, 'books/lonely.xlsx');
  expect(after.status).toBe('ready');
  expect(after.queries.map((q) => q.name).sort()).toEqual(['Solo', 'StudentResults']);
  expect(after.queries.find((q) => q.name === 'Solo').hash).toBe(before.queries.find((q) => q.name === 'Lonely').hash);
  expect(after.queries.find((q) => q.name === 'StudentResults').hash).toBe(before.queries.find((q) => q.name === 'StudentResults').hash);
  const rows = parseCsv(new TextDecoder().decode(entries.get('report.csv')));
  const header = rows[0];
  const row = rows.find((r) => r[header.indexOf('file')] === 'lonely.xlsx');
  expect([row[header.indexOf('action')], row[header.indexOf('verdict')], row[header.indexOf('verified')]]).toEqual(['rename', 'changed', 'yes']);
  expect(page.__problems).toEqual([]);
});

test('fable writer: a new name that is already used in the file, in any case, is refused and nothing is written', async ({ page }) => {
  const plan = await run(page, [['lonely.xlsx', null, await lonely()]], rename('Lonely', 'studentresults'));
  expect(plan.rows.map((r) => [r.file, r.verdict, r.code])).toEqual([['lonely.xlsx', 'refused', 'refused.exists']]);
  expect(await shownReason(page, 0)).toBe('This name is already used in the file. Nothing was changed.');
  await expect(getButton(page)).toHaveCount(0);
  expect(page.__problems).toEqual([]);
});
