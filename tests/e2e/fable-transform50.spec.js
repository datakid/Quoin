import { test, expect } from '@playwright/test';
import { openWorkbook } from '../../src/core/workbook.js';
import { readUsedGrid } from '../../src/core/cells.js';
import { openFifty, fiftyRecipe, give, previewButton, getButton, matrix, panel, zipOf, sha, csvOf } from './fable-batch.js';

const CLEAN_DATA = [['Item', 'Qty'], ['a', 1], ['c', 3]];
const CLEAN_MORE = [['Item', 'Qty'], ['x', 7], ['y', 8]];
const grid = async (wb, name) => (await readUsedGrid(wb, name)).map((row) => row.map((c) => c.v));

const EXPECTED_OUTPUTS = (() => {
  const out = new Map();
  const pad = (n) => String(n).padStart(2, '0');
  for (let i = 1; i <= 42; i++) {
    const file = `${i <= 20 ? 'a' : i <= 28 ? 'b' : i <= 36 ? 'c' : 'd'}${pad(i)}`;
    if (file === 'a05') out.set(`${file}__Notes.xlsx`, CLEAN_MORE);
    else if (file === 'c30') out.set(`${file}__Tail.xlsx`, CLEAN_MORE);
    else out.set(`${file}__Data.xlsx`, CLEAN_DATA);
  }
  out.set('e44__Summary.xlsx', CLEAN_MORE);
  return out;
})();

test('fable transform at fifty: mixed sheets, one rule and three pins are previewed, released byte for byte, verified and reported for every file', async ({ page }) => {
  test.setTimeout(180000);
  const { sources, problems } = await openFifty(page);
  expect(sources).toHaveLength(50);

  const set = await page.evaluate(() => window.__quoin.set.list().map((f) => [f.name, f.badge]));
  expect(set).toHaveLength(50);
  expect(set.filter(([, badge]) => badge === 'ready')).toHaveLength(46);

  await give(page, fiftyRecipe());
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  const notes = panel(page).locator('.recipe-notes');
  await expect(notes).toContainText('42 files → 1 sheet or table each, 1 file → 2 sheets or tables each — 44 sheets or tables across 43 files');
  await expect(notes).toContainText('43 would change · 5 skipped · 3 refused');

  const rows = await page.evaluate(() => window.__quoin.preview.rows.map((r) => ({ file: r.file, unit: r.unit, verdict: r.verdict, code: r.reason_code, output: r.output })));
  expect(rows).toHaveLength(51);
  const unitRows = rows.filter((r) => r.unit !== '');
  expect(unitRows).toHaveLength(44);
  expect(unitRows.filter((r) => r.verdict === 'changed')).toHaveLength(43);
  expect(unitRows.filter((r) => r.verdict === 'skipped').map((r) => [r.file, r.unit, r.code])).toEqual([['c30.xlsx', 'Extra', 'skip.missingColumn']]);
  expect(unitRows.filter((r) => ['a05.xlsx', 'c30.xlsx', 'e44.xlsx'].includes(r.file)).map((r) => [r.file, r.unit])).toEqual([['a05.xlsx', 'Notes'], ['c30.xlsx', 'Extra'], ['c30.xlsx', 'Tail'], ['e44.xlsx', 'Summary']]);
  expect(unitRows.some((r) => r.unit === 'DataHidden')).toBe(false);
  expect(rows.filter((r) => r.unit === '' && r.verdict === 'skipped').map((r) => [r.file, r.code])).toEqual([...['e43.xlsx', 'e45.xlsx', 'e46.xlsx'].map((f) => [f, 'skip.noMatchingUnit']), ['old.xls', 'file.unsupportedExtension']]);
  expect(rows.filter((r) => r.verdict === 'refused').map((r) => [r.file, r.code]).sort()).toEqual([['bad-encrypted.xlsx', 'file.encrypted'], ['not-a-zip.xlsx', 'file.notWorkbook'], ['truncated.xlsx', 'file.notWorkbook']]);

  const hashes = await page.evaluate(() => [...window.__quoin.preview.perFile].flatMap(([, held]) => held.outputs.map((o) => [o.name, o.sha256])));
  expect(hashes.map(([name]) => name).sort()).toEqual([...EXPECTED_OUTPUTS.keys()].sort());

  await expect(getButton(page)).toBeEnabled();
  const [first] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), getButton(page).click()]);
  const entries = await zipOf(first);

  const released = [...entries.keys()].filter((n) => n !== 'report.csv').sort();
  expect(released).toEqual([...EXPECTED_OUTPUTS.keys()].map((n) => `batch/${n}`).sort());
  expect(released.some((n) => /Extra|DataHidden|e43|e45|e46|bad-|old|not-a-zip|truncated/.test(n))).toBe(false);
  for (const [name, hash] of hashes) expect(sha(entries.get(`batch/${name}`)), name).toBe(hash);

  for (const [name, expected] of EXPECTED_OUTPUTS) {
    const wb = await openWorkbook(entries.get(`batch/${name}`), name);
    expect(wb.sheets.length, name).toBeGreaterThan(0);
    expect(await grid(wb, wb.sheets[0].name), name).toEqual(expected);
  }

  const report = csvOf(entries.get('report.csv'));
  const col = (name) => report[0].indexOf(name);
  const body = report.slice(1);
  expect(body).toHaveLength(51);
  const verdict = (v) => body.filter((r) => r[col('verdict')] === v);
  expect([verdict('changed').length, verdict('skipped').length, verdict('refused').length]).toEqual([43, 5, 3]);
  expect(verdict('changed').every((r) => r[col('verified')] === 'yes')).toBe(true);
  expect(new Set(body.map((r) => `${r[col('file')]}|${r[col('unit')]}`)).size).toBe(51);
  expect(new Set(sources.map((f) => f.name))).toEqual(new Set(body.map((r) => r[col('file')])));
  expect(verdict('changed').map((r) => r[col('output')]).sort()).toEqual([...EXPECTED_OUTPUTS.keys()].map((n) => `batch/${n}`).sort());

  for (const r of verdict('changed')) expect(r[col('new_hash')], r[col('output')]).toBe(sha(entries.get(r[col('output')])));

  const runAt = async (iso) => {
    await page.clock.setFixedTime(new Date(iso));
    await expect(previewButton(page)).toBeVisible();
    await previewButton(page).click();
    await expect(getButton(page)).toBeEnabled();
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), getButton(page).click()]);
    const zip = await zipOf(download);
    return new Map([...zip].filter(([n]) => n !== 'report.csv').map(([n, bytes]) => [n, sha(bytes)]));
  };
  const sameClockA = await runAt('2026-11-14T10:00:00.000Z');
  const sameClockB = await runAt('2026-11-14T10:00:00.000Z');
  const laterClock = await runAt('2026-11-15T10:00:00.000Z');
  expect([...sameClockA.keys()].sort()).toEqual(released);
  expect([...sameClockB]).toEqual([...sameClockA]);
  expect([...laterClock.keys()].sort()).toEqual(released);
  expect(released.filter((n) => laterClock.get(n) === sameClockA.get(n))).toEqual([]);

  expect(problems).toEqual([]);
});
