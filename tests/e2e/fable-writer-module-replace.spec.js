import { test, expect } from '@playwright/test';
import { ext, fx } from './helpers.js';
import { openSet, give, previewButton, getButton, matrix, zipOf, previewState, indexOf, inject } from './fable-batch.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { parseCsv } from '../../scripts/read-excel-results.mjs';

const download = async (page) => {
  const [file] = await Promise.all([page.waitForEvent('download'), getButton(page).click()]);
  return zipOf(file);
};
const reopen = (entries, path) => indexWorkbook(entries.get(path), { id: 'x', name: path.split('/').pop(), relPath: path, size: entries.get(path).length });
const shownReason = (page, at) => page.evaluate((i) => window.__quoin.shell.matrix.grid.rowAt(i)[5], at);
const text = (name) => `Sub Hello()\r\n    ' made for ${name}\r\n    MsgBox "hello"\r\nEnd Sub\r\n`;
const replace = (body) => inject({ target: 'module', op: 'replace', name: 'Module1', text: body });

const FILES = () => [['mixed.xlsm', fx('mixed.xlsm')], ['pq_vba_complex.xlsm', ext('pq_vba_complex.xlsm')], ['xw_macro01.xlsm', ext('xw_macro01.xlsm')], ['żółć.xlsm', ext('xw_macro02.xlsm')]];

test('fable writer: a module text that cannot be written for one file blocks that file with its line and reason, and the other files still land', async ({ page }) => {
  await openSet(page, FILES());
  await give(page, replace(text('{file.name}')));
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  const plan = await previewState(page);
  expect(plan.rows.map((r) => [r.file, r.action, r.verdict, r.code])).toEqual([
    ['mixed.xlsm', 'replace', 'changed', ''],
    ['pq_vba_complex.xlsm', 'replace', 'skipped', 'skip.notApplicable'],
    ['xw_macro01.xlsm', 'replace', 'changed', ''],
    ['żółć.xlsm', 'replace', 'refused', 'vba.encoding']
  ]);
  const reason = await shownReason(page, 3);
  expect(reason).toContain('is not in the character set of this macro project, so it cannot be saved');
  expect(reason).toMatch(/^Line 2, column 16: /);
  const entries = await download(page);
  expect([...entries.keys()].sort()).toEqual(['books/mixed.xlsm', 'books/xw_macro01.xlsm', 'report.csv']);
  const before = await indexOf(page);
  for (const name of ['mixed', 'xw_macro01']) {
    const after = await reopen(entries, `books/${name}.xlsm`);
    expect(after.status).toBe('ready');
    const written = after.modules.find((m) => m.name === 'Module1');
    const old = before.find((i) => i.relPath === `books/${name}.xlsm`).modules.find((m) => m.name === 'Module1');
    expect(written.hash).not.toBe(old.hash);
    expect(after.modules.filter((m) => m.name !== 'Module1').map((m) => [m.name, m.hash])).toEqual(before.find((i) => i.relPath === `books/${name}.xlsm`).modules.filter((m) => m.name !== 'Module1').map((m) => [m.name, m.hash]));
  }
  const rows = parseCsv(new TextDecoder().decode(entries.get('report.csv')));
  const header = rows[0];
  const refused = rows.find((r) => r[header.indexOf('file')] === 'żółć.xlsm');
  expect(refused[header.indexOf('verdict')]).toBe('refused');
  expect(refused[header.indexOf('reason_code')]).toBe('vba.encoding');
  expect(refused[header.indexOf('reason')]).toMatch(/^Line 2, column 16: a character is not in the character set of this macro project, so it cannot be saved\./);
  expect(refused[header.indexOf('output')]).toBe('');
  expect(page.__problems).toEqual([]);
});

test('fable writer: the reason shown for a module text that cannot be written has no unfilled placeholder', async ({ page }) => {
  await openSet(page, [['żółć.xlsm', ext('xw_macro02.xlsm')]]);
  await give(page, replace(text('{file.name}')));
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  expect(await shownReason(page, 0)).not.toMatch(/\{[a-z]+\}/);
});
