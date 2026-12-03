import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ext } from './helpers.js';
import { openSet, give, previewButton, getButton, matrix, zipOf, previewState, indexOf } from './fable-batch.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { applyChangeSet, emptyChangeSet } from '../../src/core/save.js';
import { checkSection } from '../../src/core/m/engine.js';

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
const reopenWorkbook = (entries, path) => openWorkbook(entries.get(path), path.split('/').pop());
const replace = (over) => ({ recipe: 'replace', v: 1, replace: { in: ['m', 'vba'], find: 'QuoinMarker', with: 'Renamed', kind: 'text', matchCase: true, ...over } });
const run = async (page, files, recipe) => {
  await openSet(page, files);
  await give(page, recipe);
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  return previewState(page);
};

const both = () => derive(ext('pq_vba_complex.xlsm'), (cs) => {
  cs.queries.add.set('Marker', M('"QuoinMarker and QuoinMarker and quoinmarker"'));
  cs.modules.add.set('MarkerMod', "Sub QuoinMarker()\n    ' QuoinMarker here and quoinmarker there\n    MsgBox \"QuoinMarker\"\nEnd Sub\n");
});
const queryOnly = () => derive(ext('pq_simple.xlsx'), (cs) => cs.queries.add.set('Marker', M('"QuoinMarker"')));

test('fable writer: replacing text in code changes the queries and the macros of a file, matches the case, and leaves everything else alone', async ({ page }) => {
  const files = [['both.xlsm', null, await both()], ['queries.xlsx', null, await queryOnly()]];
  const plan = await run(page, files, replace({}));
  expect(plan.rows.filter((r) => r.verdict === 'changed').map((r) => [r.file, r.action])).toEqual([['both.xlsm', 'replaceText'], ['both.xlsm', 'replaceText'], ['queries.xlsx', 'replaceText']]);
  expect(plan.rows.filter((r) => r.verdict !== 'changed').every((r) => r.verdict === 'unchanged')).toBe(true);
  const before = await indexOf(page);
  const entries = await download(page);
  expect([...entries.keys()].sort()).toEqual(['books/both.xlsm', 'books/queries.xlsx', 'report.csv']);
  const bothAfter = await reopenWorkbook(entries, 'books/both.xlsm');
  expect(bothAfter.queries.find((q) => q.name === 'Marker').original).toBe(M('"Renamed and Renamed and quoinmarker"'));
  const mod = bothAfter.vba.project.modules.find((m) => m.name === 'MarkerMod');
  expect(mod.model.visible.replace(/\r\n/g, '\n')).toBe("Sub Renamed()\n    ' Renamed here and quoinmarker there\n    MsgBox \"Renamed\"\nEnd Sub\n");
  const queriesAfter = await reopenWorkbook(entries, 'books/queries.xlsx');
  expect(queriesAfter.queries.find((q) => q.name === 'Marker').original).toBe(M('"Renamed"'));
  const oldBoth = before.find((i) => i.relPath === 'books/both.xlsm');
  const hashes = (wb) => Object.fromEntries(wb.queries.map((q) => [q.name, q.original]));
  for (const q of oldBoth.queries.filter((x) => x.name !== 'Marker')) expect(hashes(bothAfter)[q.name]).toBeDefined();
  expect(bothAfter.vba.project.modules.filter((m) => m.name !== 'MarkerMod').map((m) => m.name)).toEqual(oldBoth.modules.filter((m) => m.name !== 'MarkerMod').map((m) => m.name));
  expect(page.__problems).toEqual([]);
});

test('fable writer: a regular expression with a capture group rewrites every match in queries and macros, keeping the case of what it captured', async ({ page }) => {
  const files = [['both.xlsm', null, await both()]];
  const plan = await run(page, files, replace({ kind: 'regex', find: 'Quoin(Marker)', with: 'Big$1', matchCase: false }));
  expect(plan.rows.filter((r) => r.verdict === 'changed').map((r) => r.file)).toEqual(['both.xlsm', 'both.xlsm']);
  const entries = await download(page);
  const after = await reopenWorkbook(entries, 'books/both.xlsm');
  expect(after.queries.find((q) => q.name === 'Marker').original).toBe(M('"BigMarker and BigMarker and Bigmarker"'));
  expect(after.vba.project.modules.find((m) => m.name === 'MarkerMod').model.visible.replace(/\r\n/g, '\n')).toBe("Sub BigMarker()\n    ' BigMarker here and Bigmarker there\n    MsgBox \"BigMarker\"\nEnd Sub\n");
  expect(page.__problems).toEqual([]);
});

const slow = (n) => derive(ext('pq_simple.xlsx'), (cs) => cs.queries.add.set('Slow', M(`"${'a'.repeat(n)}!"`)));

test('fable writer: a slow regular expression does not freeze the page, and the run finishes for every file', async ({ page }) => {
  const files = [['a-slow.xlsx', null, await slow(26)], ['b-plain.xlsm', ext('pq_vba_complex.xlsm')]];
  await openSet(page, files);
  await give(page, replace({ kind: 'regex', find: '(a+)+$', with: 'X', in: ['m'] }));
  await previewButton(page).click();
  const delays = [];
  const started = Date.now();
  while (Date.now() - started < 20000 && !(await page.locator('[role=grid]').first().isVisible().catch(() => false))) {
    delays.push(await page.evaluate(() => new Promise((resolve) => { const t = performance.now(); setTimeout(() => resolve(performance.now() - t), 0); })));
    await page.waitForTimeout(150);
  }
  await expect(matrix(page)).toBeVisible();
  expect(Math.max(...delays)).toBeLessThan(500);
  const plan = await previewState(page);
  expect([...new Set(plan.rows.map((r) => r.file))]).toEqual(['a-slow.xlsx', 'b-plain.xlsm']);
  expect(page.__problems).toEqual([]);
});

test('fable writer: a regular expression the engine cannot finish ends that file as failed with a named stop, and the next file is processed', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'JavaScriptCore ends this pattern with no match in under a second, so there is nothing to stop');
  const files = [['a-slow.xlsx', null, await slow(40)], ['b-plain.xlsm', ext('pq_vba_complex.xlsm')]];
  await openSet(page, files);
  await give(page, { ...replace({ kind: 'regex', find: '(a+)+$', with: 'X', in: ['m'] }), more: { limits: { timeoutMs: 2000 } } });
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible({ timeout: 20000 });
  const plan = await previewState(page);
  const allowed = browserName === 'firefox' ? ['m.timeout', 'm.depth'] : ['m.timeout'];
  const slowRows = plan.rows.filter((r) => r.file === 'a-slow.xlsx').map((r) => [r.verdict, r.code]);
  expect(slowRows.length).toBeGreaterThan(0);
  for (const [verdict, code] of slowRows) {
    expect(verdict).toBe('failed');
    expect(allowed).toContain(code);
  }
  expect(plan.rows.filter((r) => r.file === 'b-plain.xlsm').length).toBeGreaterThan(0);
});
