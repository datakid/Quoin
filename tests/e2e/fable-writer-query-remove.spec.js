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
const csvRows = (bytes) => parseCsv(new TextDecoder().decode(bytes));

const spare = () => derive(ext('pq_simple.xlsx'), (cs) => cs.queries.add.set('Spare', M('1')));
const chain = () => derive(ext('pq_simple.xlsx'), (cs) => {
  cs.queries.add.set('Base', M('1'));
  cs.queries.add.set('Uses', M('Base + 1'));
});

test('fable writer: removing a query that loads to the workbook is refused in Preview, and with nothing to write there is no Get', async ({ page }) => {
  const files = [['pq_simple.xlsx', ext('pq_simple.xlsx')], ['spare.xlsx', null, await spare()]];
  const plan = await run(page, files, inject({ target: 'query', op: 'remove', name: 'StudentResults' }));
  expect(plan.rows.map((r) => [r.file, r.action, r.verdict, r.code])).toEqual([['pq_simple.xlsx', 'remove', 'refused', 'refused.loaded'], ['spare.xlsx', 'remove', 'refused', 'refused.loaded']]);
  for (const at of [0, 1]) expect(await shownReason(page, at)).toBe("This query's results are in the workbook (in a table or a connection), so it cannot be removed. Nothing was changed. (loaded to StudentResults!StudentResults)");
  await expect(getButton(page)).toHaveCount(0);
  expect(page.__problems).toEqual([]);
});

test('fable writer: in one run a query with a connection is refused and recorded, and the other file is written without it', async ({ page }) => {
  const connected = await derive(ext('pq_simple.xlsx'), (cs) => {
    cs.queries.add.set('Spare', M('1'));
    cs.queries.connect = new Set(['Spare']);
  });
  const files = [['pq_simple.xlsx', ext('pq_simple.xlsx')], ['spare.xlsx', null, await spare()], ['connected.xlsx', null, connected]];
  const plan = await run(page, files, inject({ target: 'query', op: 'remove', name: 'Spare' }));
  expect(plan.rows.map((r) => [r.file, r.verdict, r.code])).toEqual([['connected.xlsx', 'refused', 'refused.loaded'], ['pq_simple.xlsx', 'skipped', 'skip.notApplicable'], ['spare.xlsx', 'changed', '']]);
  expect(await shownReason(page, 0)).toBe("This query's results are in the workbook (in a table or a connection), so it cannot be removed. Nothing was changed. (loaded to connection Query - Spare)");
  const before = (await indexOf(page)).find((i) => i.relPath === 'books/connected.xlsx');
  const entries = await download(page);
  expect([...entries.keys()].sort()).toEqual(['books/spare.xlsx', 'report.csv']);
  const rows = csvRows(entries.get('report.csv'));
  const header = rows[0];
  const refused = rows.find((r) => r[header.indexOf('file')] === 'connected.xlsx');
  expect(refused[header.indexOf('verdict')]).toBe('refused');
  expect(refused[header.indexOf('reason_code')]).toBe('refused.loaded');
  expect(refused[header.indexOf('output')]).toBe('');
  expect(refused[header.indexOf('old_hash')]).toBe(before.queries.find((q) => q.name === 'Spare').hash);
  expect((await reopen(entries, 'books/spare.xlsx')).queries.map((q) => q.name)).toEqual(['StudentResults']);
  expect(page.__problems).toEqual([]);
});

test('fable writer: removing a query nobody uses writes the workbook without it and changes nothing else', async ({ page }) => {
  const files = [['pq_simple.xlsx', ext('pq_simple.xlsx')], ['spare.xlsx', null, await spare()]];
  const plan = await run(page, files, inject({ target: 'query', op: 'remove', name: 'Spare' }));
  expect(plan.rows.map((r) => [r.file, r.action, r.verdict, r.code])).toEqual([['pq_simple.xlsx', 'remove', 'skipped', 'skip.notApplicable'], ['spare.xlsx', 'remove', 'changed', '']]);
  const before = (await indexOf(page)).find((i) => i.relPath === 'books/spare.xlsx');
  expect(before.queries.map((q) => q.name).sort()).toEqual(['Spare', 'StudentResults']);
  const entries = await download(page);
  expect([...entries.keys()].sort()).toEqual(['books/spare.xlsx', 'report.csv']);
  const after = await reopen(entries, 'books/spare.xlsx');
  expect(after.status).toBe('ready');
  expect(after.queries.map((q) => q.name)).toEqual(['StudentResults']);
  expect(after.queries[0].hash).toBe(before.queries.find((q) => q.name === 'StudentResults').hash);
  expect(after.modules).toEqual(before.modules);
  expect(page.__problems).toEqual([]);
});

test('fable writer: a query that other queries use cannot be removed, and the one that uses it can', async ({ page }) => {
  const files = [['chain.xlsx', null, await chain()]];
  const base = await run(page, files, inject({ target: 'query', op: 'remove', name: 'Base' }));
  expect(base.rows.map((r) => [r.file, r.verdict, r.code])).toEqual([['chain.xlsx', 'refused', 'refused.usedBy']]);
  expect(await shownReason(page, 0)).toBe('Other queries use this one, so it cannot be removed. Nothing was changed. (Uses)');
  await expect(getButton(page)).toHaveCount(0);
  await give(page, inject({ target: 'query', op: 'remove', name: 'Uses' }));
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  const users = await previewState(page);
  expect(users.rows.map((r) => [r.file, r.verdict, r.code])).toEqual([['chain.xlsx', 'changed', '']]);
  const entries = await download(page);
  const after = await reopen(entries, 'books/chain.xlsx');
  expect(after.queries.map((q) => q.name).sort()).toEqual(['Base', 'StudentResults']);
  expect(page.__problems).toEqual([]);
});
