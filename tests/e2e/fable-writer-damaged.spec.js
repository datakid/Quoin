import { test, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fx } from './helpers.js';
import { openSet, give, previewButton, getButton, matrix, zipOf, previewState, panel, inject } from './fable-batch.js';
import { parseCsv } from '../../scripts/read-excel-results.mjs';
import { readZip } from '../../src/core/zip-read.js';
import { Package } from '../../src/core/opc.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { readVbaProject } from '../../src/core/vba/vba-project.js';
import { writeCfb } from '../../src/core/vba/cfb-write.js';

const encryptField = (data, seed = 0x4B) => {
  const body = [...Array((seed & 6) >> 1).fill(0), data.length & 255, (data.length >> 8) & 255, 0, 0, ...data];
  const out = [seed, seed ^ 2, seed ^ 0x5A];
  let unencrypted1 = 0x5A;
  let encrypted1 = out[2];
  let encrypted2 = out[1];
  for (const b of body) {
    const e = b ^ ((encrypted2 + unencrypted1) & 255);
    out.push(e);
    encrypted2 = encrypted1;
    encrypted1 = e;
    unencrypted1 = b;
  }
  return out.map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
};
const cloneNode = (n) => ({ ...n, children: n.children ? n.children.map(cloneNode) : undefined });

async function lockedCopy(bytes) {
  const wb = await openWorkbook(bytes, 'x.xlsm');
  const rootNode = cloneNode(readVbaProject(wb.vba.bytes).cfb.root);
  const node = rootNode.children.find((c) => c.name === 'PROJECT');
  node.data = Uint8Array.from(Buffer.from(Buffer.from(node.data).toString('latin1').replace(/CMG="[^"]*"/, `CMG="${encryptField([4, 0, 0, 0])}"`), 'latin1'));
  const pkg = new Package(readZip(bytes));
  pkg.set('xl/vbaProject.bin', writeCfb(rootNode));
  return pkg.write();
}

async function withPart(bytes, part, change) {
  const pkg = new Package(readZip(bytes));
  pkg.set(part, change(new Uint8Array(await pkg.bytes(part))));
  return pkg.write();
}

const DAMAGED_MASHUP = Uint8Array.from(Buffer.from('<?xml version="1.0" encoding="utf-16"?><DataMashup xmlns="http://schemas.microsoft.com/DataMashup">***</DataMashup>', 'utf16le'));
const flipFirst = (b) => {
  const c = b.slice();
  c[0] ^= 0xFF;
  return c;
};

const NAMES = Array.from({ length: 10 }, (_, i) => `book-${String(i).padStart(2, '0')}.xlsm`);
const SWAPPED = ['book-00.xlsm', 'book-01.xlsm', 'book-02.xlsm', 'book-03.xlsm', 'book-04.xlsm'];
const NEIGHBOURS = NAMES.filter((n) => !SWAPPED.includes(n));
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

const RECIPES = {
  module: { recipe: inject({ target: 'module', op: 'replace', name: 'Module1', text: 'Option Explicit\r\n', scope: { type: 'workbook', match: 'all', excludeHidden: true } }), expect: { 'book-00.xlsm': ['failed', 'file.notWorkbook'], 'book-01.xlsm': ['changed', ''], 'book-02.xlsm': ['refused', 'cfb.header'], 'book-03.xlsm': ['refused', 'vba.locked'], 'book-04.xlsm': ['failed', 'file.encrypted'] } },
  query: { recipe: inject({ target: 'query', op: 'replace', name: 'RawInput', text: 'let Source = 1 in Source', scope: { type: 'workbook', match: 'all', excludeHidden: true } }), expect: { 'book-00.xlsm': ['failed', 'file.notWorkbook'], 'book-01.xlsm': ['refused', 'pq.format'], 'book-02.xlsm': ['changed', ''], 'book-03.xlsm': ['changed', ''], 'book-04.xlsm': ['failed', 'file.encrypted'] } }
};

for (const [kind, { recipe, expect: expected }] of Object.entries(RECIPES)) {
  test(`fable writer damaged: a ${kind} recipe, files damaged after they were indexed fail or refuse their own rows in words and release nothing, and the others come out as in a clean run`, async ({ page }) => {
    test.setTimeout(180000);
    const good = new Uint8Array(readFileSync(fx('mixed.xlsm')));
    const swaps = {
      'book-00.xlsm': good.slice(0, 150),
      'book-01.xlsm': await withPart(good, 'customXml/item1.xml', () => DAMAGED_MASHUP),
      'book-02.xlsm': await withPart(good, 'xl/vbaProject.bin', flipFirst),
      'book-03.xlsm': await lockedCopy(good),
      'book-04.xlsm': new Uint8Array(readFileSync(fx('encrypted.xlsx')))
    };
    await page.clock.setFixedTime(new Date('2026-11-14T10:00:00.000Z'));
    await openSet(page, NAMES.map((n) => [n, fx('mixed.xlsm')]));
    await give(page, recipe);
    const run = async () => {
      await previewButton(page).click();
      await expect(matrix(page)).toBeVisible();
      await expect(getButton(page)).toBeEnabled();
      const plan = await previewState(page);
      const shown = await page.evaluate((count) => Array.from({ length: count }, (_, i) => window.__quoin.shell.matrix.grid.rowAt(i)[5]), plan.rows.length);
      const [download] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), getButton(page).click()]);
      return { plan, shown, entries: await zipOf(download) };
    };

    const clean = await run();
    expect(clean.plan.rows.map((r) => [r.verdict, r.code])).toEqual(NAMES.map(() => ['changed', '']));
    await expect(previewButton(page)).toBeVisible();

    await page.evaluate((swapped) => {
      const records = [...window.__quoin.set.files.values()];
      for (const [name, b64] of Object.entries(swapped)) {
        const rec = records.find((r) => r.name === name);
        rec.file = new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], name, { lastModified: rec.lastModified });
      }
    }, Object.fromEntries(Object.entries(swaps).map(([n, b]) => [n, Buffer.from(b).toString('base64')])));

    const damaged = await run();
    const at = (name) => damaged.plan.rows.findIndex((r) => r.file === name);
    expect(damaged.plan.rows).toHaveLength(10);
    for (const [name, [verdict, code]] of Object.entries(expected)) {
      const row = damaged.plan.rows[at(name)];
      expect([row.verdict, row.code], name).toEqual([verdict, code]);
      if (verdict !== 'changed') {
        const words = damaged.shown[at(name)];
        expect(words.length, `${name}: words`).toBeGreaterThan(12);
        expect(words, `${name}: words are not the code`).not.toBe(code);
        expect(words, `${name}: nothing left to fill in`).not.toMatch(/[{}]/);
      }
    }
    for (const name of NEIGHBOURS) expect([damaged.plan.rows[at(name)].verdict, damaged.plan.rows[at(name)].code], name).toEqual(['changed', '']);

    const released = (entries) => [...entries.keys()].filter((n) => n !== 'report.csv').sort();
    const changedNames = Object.entries(expected).filter(([, [v]]) => v === 'changed').map(([n]) => n);
    expect(released(damaged.entries).map((n) => n.split('/').pop())).toEqual([...NEIGHBOURS, ...changedNames].sort());
    for (const name of NEIGHBOURS) {
      const path = released(damaged.entries).find((n) => n.endsWith(name));
      const was = released(clean.entries).find((n) => n.endsWith(name));
      assert.ok(same(damaged.entries.get(path), clean.entries.get(was)), `${name}: the same bytes as in the clean run`);
    }

    const report = parseCsv(new TextDecoder().decode(damaged.entries.get('report.csv')));
    const col = (name) => report[0].indexOf(name);
    expect(report.length - 1).toBe(10);
    for (const [name, [verdict, code]] of Object.entries(expected)) {
      const row = report.slice(1).find((r) => r[col('file')] === name);
      expect([row[col('verdict')], row[col('reason_code')], row[col('verified')]], `${name} in the report`).toEqual([verdict, code, verdict === 'changed' ? 'yes' : 'no']);
      if (verdict !== 'changed') expect(row[col('output')], `${name}: no output`).toBe('');
    }
    expect(await page.evaluate(() => window.__quoin.set.state)).toBe('doneWithFailures');
    await expect(panel(page).locator('.recipe-notes')).toContainText('Downloaded');
  });
}
