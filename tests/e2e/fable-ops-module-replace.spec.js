import { test, expect } from '@playwright/test';
import { ext, fx } from './helpers.js';
import { inject, openSet, getButton, previewState, indexOf } from './fable-batch.js';
import { download, reopen, shownRows, previewRecipe } from './fable-ops.js';

const files = [['mixed.xlsm', fx('mixed.xlsm')], ['pq_vba_complex.xlsm', ext('pq_vba_complex.xlsm')], ['xw_macro01.xlsm', ext('xw_macro01.xlsm')]];
const GOOD = 'Sub Hello()\n    MsgBox "Hello"\nEnd Sub\n';
const BAD = 'Sub Hello()\n    x = "\u6f22"\nEnd Sub\n';
const replaceModule = (text) => inject({ target: 'module', op: 'replace', name: 'Module1', text });
const moduleHashes = (ix) => ix.modules.map((m) => [m.name, m.hash]);

test('fable ops: a module text the code page cannot hold blocks each workbook that has the module, names the line and column, and writes nothing', async ({ page }) => {
  await openSet(page, files);
  await previewRecipe(page, replaceModule(BAD));
  const plan = await previewState(page);
  expect(plan.rows.map((r) => [r.file, r.verdict, r.code])).toEqual([['mixed.xlsm', 'refused', 'vba.encoding'], ['pq_vba_complex.xlsm', 'skipped', 'skip.notApplicable'], ['xw_macro01.xlsm', 'refused', 'vba.encoding']]);
  const refused = (await shownRows(page, 3)).filter((r) => r[4] === 'Refused');
  expect(refused.map((r) => r[1]).sort()).toEqual(['mixed', 'xw_macro01']);
  for (const r of refused) expect(r[5]).toContain('(2:10)');
  await expect(getButton(page)).toBeHidden();
});

test('fable ops: the reason for a refused module text names the character and the code page instead of showing the template', async ({ page }) => {
  test.fail(true, 'RV4: the table shows {line}, {col}, {char} and {cp} unfilled');
  await openSet(page, files);
  await previewRecipe(page, replaceModule(BAD));
  const refused = (await shownRows(page, 3)).filter((r) => r[4] === 'Refused');
  expect(refused.length).toBe(2);
  for (const r of refused) expect(r[5]).not.toMatch(/\{\w+\}/);
});

test('fable ops: a module text that is valid lands in every workbook that has the module, with the hash the preview promised, and leaves the other modules and workbooks alone', async ({ page }) => {
  await openSet(page, files);
  const before = await indexOf(page);
  await previewRecipe(page, replaceModule(GOOD));
  const plan = await previewState(page);
  expect(plan.rows.map((r) => [r.file, r.verdict])).toEqual([['mixed.xlsm', 'changed'], ['pq_vba_complex.xlsm', 'skipped'], ['xw_macro01.xlsm', 'changed']]);
  const entries = await download(page);
  expect([...entries.keys()]).not.toContain('books/pq_vba_complex.xlsm');
  for (const row of plan.rows.filter((r) => r.verdict === 'changed')) {
    const path = `books/${row.file}`;
    const was = before.find((i) => i.relPath === path);
    const now = await reopen(entries, path);
    expect(now.status, row.file).toBe('ready');
    expect(now.modules.find((m) => m.name === 'Module1').hash, row.file).toBe(row.newHash);
    expect(moduleHashes(now).filter(([n]) => n !== 'Module1'), row.file).toEqual(moduleHashes(was).filter(([n]) => n !== 'Module1'));
    expect(now.queries.map((q) => [q.name, q.hash]), row.file).toEqual(was.queries.map((q) => [q.name, q.hash]));
  }
});
