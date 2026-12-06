import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ext } from './helpers.js';
import { openSet, give, previewButton, getButton, matrix, zipOf, previewState, indexOf } from './fable-batch.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { applyChangeSet, emptyChangeSet } from '../../src/core/save.js';
import { checkSection } from '../../src/core/m/engine.js';
import { parseCsv } from '../../scripts/read-excel-results.mjs';

const NOW = new Date(2026, 10, 14, 10, 0, 0);
const M = (body) => `let\n    Source = ${body}\nin\n    Source`;
const SHARED = M('{1, 2, 3}');
const DIFFERENT = M('{4, 5, 6}');

const derive = async (path, edit) => {
  const wb = await openWorkbook(new Uint8Array(readFileSync(path)), 'x.xlsx');
  const cs = emptyChangeSet();
  edit(cs);
  return Buffer.from((await applyChangeSet(wb, cs, { now: NOW, checkSection })).bytes).toString('base64');
};
const withShared = (text) => derive(ext('pq_simple.xlsx'), (cs) => cs.queries.add.set('Shared', text));
const download = async (page) => {
  const [file] = await Promise.all([page.waitForEvent('download'), getButton(page).click()]);
  return zipOf(file);
};
const reopen = (entries, path) => indexWorkbook(entries.get(path), { id: 'x', name: path.split('/').pop(), relPath: path, size: entries.get(path).length });
const sharedHash = (idx, relPath) => idx.find((i) => i.relPath === relPath).queries.find((q) => q.name === 'Shared').hash;

test('fable writer: aligning a query rewrites the files that differ to the source text, leaves the files that already match, and skips the files without it', async ({ page }) => {
  const files = [['a-source.xlsx', null, await withShared(SHARED)], ['b-differs.xlsx', null, await withShared(DIFFERENT)], ['c-same.xlsx', null, await withShared(SHARED)], ['d-none.xlsx', ext('pq_simple.xlsx')]];
  await openSet(page, files);
  const indexes = await indexOf(page);
  const hash = sharedHash(indexes, 'books/a-source.xlsx');
  expect(sharedHash(indexes, 'books/c-same.xlsx')).toBe(hash);
  expect(sharedHash(indexes, 'books/b-differs.xlsx')).not.toBe(hash);
  await give(page, { recipe: 'align', v: 1, align: { target: 'query', name: 'Shared', hash } });
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  const plan = await previewState(page);
  expect(plan.rows.map((r) => [r.file, r.action, r.verdict, r.code])).toEqual([
    ['a-source.xlsx', 'align', 'unchanged', ''],
    ['b-differs.xlsx', 'align', 'changed', ''],
    ['c-same.xlsx', 'align', 'unchanged', ''],
    ['d-none.xlsx', 'align', 'skipped', 'skip.notApplicable']
  ]);
  const entries = await download(page);
  expect([...entries.keys()].sort()).toEqual(['books/b-differs.xlsx', 'report.csv']);
  const after = await reopen(entries, 'books/b-differs.xlsx');
  expect(after.status).toBe('ready');
  expect(sharedHash([after].map((i) => ({ ...i, relPath: 'x' })), 'x')).toBe(hash);
  const before = indexes.find((i) => i.relPath === 'books/b-differs.xlsx');
  for (const q of before.queries.filter((x) => x.name !== 'Shared')) expect(after.queries.find((x) => x.name === q.name).hash).toBe(q.hash);
  expect(after.queries.map((q) => q.name).sort()).toEqual(before.queries.map((q) => q.name).sort());
  const rows = parseCsv(new TextDecoder().decode(entries.get('report.csv')));
  const header = rows[0];
  const changed = rows.find((r) => r[header.indexOf('file')] === 'b-differs.xlsx');
  expect([changed[header.indexOf('verdict')], changed[header.indexOf('verified')], changed[header.indexOf('new_hash')]]).toEqual(['changed', 'yes', hash]);
  expect(page.__problems).toEqual([]);
});

test('fable writer: aligning to a text that no file in the set holds is said in plain words, with no preview and nothing to write', async ({ page }) => {
  await openSet(page, [['b-differs.xlsx', null, await withShared(DIFFERENT)], ['c-same.xlsx', null, await withShared(SHARED)]]);
  await give(page, { recipe: 'align', v: 1, align: { target: 'query', name: 'Shared', hash: 'f'.repeat(64) } });
  await previewButton(page).click();
  await expect(page.getByText('No file in this set holds the version that every file should match. Add the file that has it.')).toBeVisible();
  expect(await page.evaluate(() => window.__quoin.preview)).toBeNull();
  await expect(matrix(page)).toHaveCount(0);
  await expect(getButton(page)).toHaveCount(0);
  expect(page.__problems).toEqual([]);
});
