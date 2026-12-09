import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fx } from './helpers.js';
import { openSet, give, previewButton, getButton, matrix, zipOf, previewState, panel, inject } from './fable-batch.js';
import { parseCsv } from '../../scripts/read-excel-results.mjs';
import { readZip } from '../../src/core/zip-read.js';
import { Package } from '../../src/core/opc.js';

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

const SCOPE = { type: 'workbook', match: 'all', excludeHidden: true };
const RECIPES = {
  query: inject({ target: 'query', op: 'replace', match: 'pattern', name: 'Raw*', text: 'let Source = 1 in Source', scope: SCOPE }),
  module: inject({ target: 'module', op: 'replace', match: 'pattern', name: 'Mod*', text: 'Option Explicit\r\n', scope: SCOPE }),
  code: { recipe: 'replace', v: 1, scope: SCOPE, replace: { in: ['m', 'vba'], find: 'Source', with: 'Src', kind: 'text', matchCase: true } }
};

const EXPECTED = {
  query: {
    'fine.xlsm': [['RawInput', 'changed', '']],
    'queries.xlsm': [['Raw*', 'refused', 'pq.format']],
    'macros.xlsm': [['RawInput', 'changed', '']],
    'both.xlsm': [['Raw*', 'refused', 'pq.format']]
  },
  module: {
    'fine.xlsm': [['Module1', 'changed', '']],
    'queries.xlsm': [['Module1', 'changed', '']],
    'macros.xlsm': [['Mod*', 'refused', 'cfb.header']],
    'both.xlsm': [['Mod*', 'refused', 'cfb.header']]
  },
  code: {
    'fine.xlsm': [['fGetNamedRange', 'unchanged', ''], ['RawInput', 'changed', ''], ['FinalTable', 'unchanged', ''], ['Module1', 'unchanged', ''], ['ThisWorkbook', 'unchanged', ''], ['Sheet1', 'unchanged', '']],
    'queries.xlsm': [['(queries)', 'refused', 'pq.format'], ['Module1', 'unchanged', ''], ['ThisWorkbook', 'unchanged', ''], ['Sheet1', 'unchanged', '']],
    'macros.xlsm': [['fGetNamedRange', 'unchanged', ''], ['RawInput', 'changed', ''], ['FinalTable', 'unchanged', ''], ['(macros)', 'refused', 'cfb.header']],
    'both.xlsm': [['(queries)', 'refused', 'pq.format'], ['(macros)', 'refused', 'cfb.header']]
  }
};

const WORDS = {
  query: 'a query replace by pattern',
  module: 'a macro replace by pattern',
  code: 'replace in code over queries and macros'
};

async function files() {
  const good = new Uint8Array(readFileSync(fx('mixed.xlsm')));
  const queries = await withPart(good, 'customXml/item1.xml', () => DAMAGED_MASHUP);
  const b64 = (bytes) => Buffer.from(bytes).toString('base64');
  return [
    ['fine.xlsm', null, b64(good)],
    ['queries.xlsm', null, b64(queries)],
    ['macros.xlsm', null, b64(await withPart(good, 'xl/vbaProject.bin', flipFirst))],
    ['both.xlsm', null, b64(await withPart(queries, 'xl/vbaProject.bin', flipFirst))]
  ];
}

for (const [kind, recipe] of Object.entries(RECIPES)) {
  test(`fable writer unreadable: ${WORDS[kind]} on files whose query data or macro project cannot be read gives that half one refused row in words and leaves the readable half as before, and nothing is released for a file with nothing changed`, async ({ page }) => {
    test.setTimeout(180000);
    await page.clock.setFixedTime(new Date('2026-11-14T10:00:00.000Z'));
    await openSet(page, await files());
    await give(page, recipe);
    await previewButton(page).click();
    await expect(matrix(page)).toBeVisible();
    await expect(getButton(page)).toBeEnabled();
    const plan = await previewState(page);
    const visible = plan.rows.filter((r) => r.verdict !== 'unchanged');
    const shown = await page.evaluate((count) => Array.from({ length: count }, (_, i) => window.__quoin.shell.matrix.grid.rowAt(i)[5]), visible.length);
    const expected = EXPECTED[kind];

    for (const [name, rows] of Object.entries(expected)) {
      const got = plan.rows.filter((r) => r.file === name);
      expect(got.map((r) => [r.unit, r.verdict, r.code]), name).toEqual(rows);
      for (const row of got.filter((r) => r.verdict === 'refused')) {
        const words = shown[visible.indexOf(row)];
        expect(words.length, `${name}: words`).toBeGreaterThan(12);
        expect(words, `${name}: words are not the code`).not.toBe(row.code);
        expect(words, `${name}: nothing left to fill in`).not.toMatch(/[{}]/);
      }
    }
    expect(plan.rows).toHaveLength(Object.values(expected).reduce((n, rows) => n + rows.length, 0));

    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), getButton(page).click()]);
    const entries = await zipOf(download);
    const released = [...entries.keys()].filter((n) => n !== 'report.csv').map((n) => n.split('/').pop()).sort();
    expect(released).toEqual(Object.entries(expected).filter(([, rows]) => rows.some(([, verdict]) => verdict === 'changed')).map(([name]) => name).sort());

    const report = parseCsv(new TextDecoder().decode(entries.get('report.csv')));
    const col = (name) => report[0].indexOf(name);
    expect(report.length - 1).toBe(plan.rows.length);
    for (const [name, rows] of Object.entries(expected)) {
      const got = report.slice(1).filter((r) => r[col('file')] === name);
      expect(got.map((r) => [r[col('unit')], r[col('verdict')], r[col('reason_code')]]), `${name} in the report`).toEqual(rows);
      for (const r of got.filter((x) => x[col('verdict')] === 'refused')) {
        expect([r[col('verified')], r[col('output')]], `${name}: ${r[col('unit')]} verified and output`).toEqual(['no', '']);
      }
    }
    await expect(panel(page).locator('.recipe-notes')).toContainText('Downloaded');
  });
}
