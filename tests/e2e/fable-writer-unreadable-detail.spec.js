import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { fx } from './helpers.js';
import { openSet, give, previewButton, getButton, matrix, zipOf, previewState, inject } from './fable-batch.js';
import { parseCsv } from '../../scripts/read-excel-results.mjs';
import { readZip } from '../../src/core/zip-read.js';
import { Package } from '../../src/core/opc.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { ERRORS, S } from '../../src/ui/strings.js';

const DAMAGED_MASHUP = Uint8Array.from(Buffer.from('<?xml version="1.0" encoding="utf-16"?><DataMashup xmlns="http://schemas.microsoft.com/DataMashup">***</DataMashup>', 'utf16le'));

async function withPart(path, outPath, part, change) {
  const pkg = new Package(readZip(new Uint8Array(readFileSync(path))));
  pkg.set(part, change(new Uint8Array(await pkg.bytes(part))));
  writeFileSync(outPath, await pkg.write());
  return outPath;
}

async function threeFiles(testInfo) {
  const good = fx('mixed.xlsm');
  const queries = await withPart(good, testInfo.outputPath('a-damaged-queries.xlsm'), 'customXml/item1.xml', () => DAMAGED_MASHUP);
  const macros = await withPart(good, testInfo.outputPath('b-damaged-macros.xlsm'), 'xl/vbaProject.bin', (b) => {
    const c = b.slice();
    c[0] ^= 0xFF;
    return c;
  });
  return { queries, macros, good, list: [['a-damaged-queries.xlsm', queries], ['b-damaged-macros.xlsm', macros], ['c-fine.xlsm', good]] };
}

const scope = { type: 'workbook', match: 'all', excludeHidden: true };
const QUERY_WORDS = ERRORS['pq.format'];
const MACRO_WORDS = ERRORS['cfb.header'];

async function previewAll(page, recipe) {
  await give(page, recipe);
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  await expect(getButton(page)).toBeEnabled();
  const plan = await previewState(page);
  const shown = await page.evaluate(() => {
    const grid = window.__quoin.shell.matrix.grid;
    const rows = [];
    for (let i = 0; i < 200; i++) {
      const row = grid.rowAt(i);
      if (!row) break;
      rows.push(row);
    }
    return rows;
  });
  const planned = await page.evaluate(() => {
    const p = window.__quoin.preview;
    return p.plan.files.map((f) => ({ file: p.indexes.find((i) => i.id === f.fileId).name, actions: f.actions.map((a) => [a.op, a.target.type, a.target.name]), skipped: f.skipped ? f.skipped.code : null }));
  });
  const files = await page.evaluate(() => [...document.querySelectorAll('li.set-file')].map((li) => ({ name: li.querySelector('.set-file-name').textContent, words: [...li.querySelectorAll('.set-badge')].map((b) => b.textContent) })));
  return { plan, shown, planned, files };
}

const gridRow = (grid, file, unit) => grid.find((r) => r[0].endsWith(`/${file}`) && r[1] === unit);

const rowsOf = (plan, file) => plan.rows.filter((r) => r.file === file).map((r) => [r.unit, r.verdict, r.code]);

function checkFilesList(files) {
  expect(files.map((f) => f.name).sort()).toEqual(['a-damaged-queries.xlsm', 'b-damaged-macros.xlsm', 'c-fine.xlsm']);
  for (const f of files) expect(f.words, `${f.name}: one word in the Files list`).toEqual([S.setBadgeReady]);
}

async function getAll(page) {
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), getButton(page).click()]);
  const entries = await zipOf(download);
  const report = parseCsv(new TextDecoder().decode(entries.get('report.csv')));
  const col = (name) => report[0].indexOf(name);
  const byFile = (file) => report.slice(1).filter((r) => r[col('file')] === file).map((r) => ({ unit: r[col('unit')], unitIndex: Number(r[col('unit_index')]), verdict: r[col('verdict')], code: r[col('reason_code')], reason: r[col('reason')], output: r[col('output')], verified: r[col('verified')] }));
  return { entries, byFile, released: [...entries.keys()].filter((k) => k !== 'report.csv').map((k) => k.split('/').pop()).sort() };
}

test('fable writer unreadable: a query replace by pattern refuses the file whose query data is damaged in words, changes the others, and releases nothing for the damaged one', async ({ page }, testInfo) => {
  const { list } = await threeFiles(testInfo);
  await openSet(page, list);
  const { plan, shown, planned, files } = await previewAll(page, inject({ target: 'query', op: 'replace', match: 'pattern', name: 'Raw*', text: 'let Source = 1 in Source', scope }));
  expect(rowsOf(plan, 'a-damaged-queries.xlsm')).toEqual([['Raw*', 'refused', 'pq.format']]);
  expect(rowsOf(plan, 'b-damaged-macros.xlsm')).toEqual([['RawInput', 'changed', '']]);
  expect(rowsOf(plan, 'c-fine.xlsm')).toEqual([['RawInput', 'changed', '']]);
  expect(gridRow(shown, 'a-damaged-queries.xlsm', 'Raw*').slice(4, 6)).toEqual(['Refused', QUERY_WORDS]);
  expect(planned.find((p) => p.file === 'a-damaged-queries.xlsm')).toEqual({ file: 'a-damaged-queries.xlsm', actions: [['replace', 'query', 'Raw*']], skipped: null });
  expect(planned.find((p) => p.file === 'c-fine.xlsm').actions).toEqual([['replace', 'query', 'RawInput']]);
  checkFilesList(files);
  const got = await getAll(page);
  expect(got.released).toEqual(['b-damaged-macros.xlsm', 'c-fine.xlsm']);
  expect(got.byFile('a-damaged-queries.xlsm')).toEqual([{ unit: 'Raw*', unitIndex: 0, verdict: 'refused', code: 'pq.format', reason: QUERY_WORDS, output: '', verified: 'no' }]);
  expect(got.byFile('c-fine.xlsm').map((r) => [r.unit, r.unitIndex, r.verdict, r.verified])).toEqual([['RawInput', 2, 'changed', 'yes']]);
});

test('fable writer unreadable: a macro replace by name refuses the file whose macro project is damaged in words and changes the others, one of them with damaged query data', async ({ page }, testInfo) => {
  const { list } = await threeFiles(testInfo);
  await openSet(page, list);
  const { plan, shown, planned, files } = await previewAll(page, inject({ target: 'module', op: 'replace', name: 'Module1', text: 'Option Explicit\r\n', scope }));
  expect(rowsOf(plan, 'a-damaged-queries.xlsm')).toEqual([['Module1', 'changed', '']]);
  expect(rowsOf(plan, 'b-damaged-macros.xlsm')).toEqual([['Module1', 'refused', 'cfb.header']]);
  expect(rowsOf(plan, 'c-fine.xlsm')).toEqual([['Module1', 'changed', '']]);
  expect(gridRow(shown, 'b-damaged-macros.xlsm', 'Module1').slice(4, 6)).toEqual(['Refused', MACRO_WORDS]);
  expect(planned.find((p) => p.file === 'b-damaged-macros.xlsm')).toEqual({ file: 'b-damaged-macros.xlsm', actions: [['replace', 'module', 'Module1']], skipped: null });
  checkFilesList(files);
  const got = await getAll(page);
  expect(got.released).toEqual(['a-damaged-queries.xlsm', 'c-fine.xlsm']);
  expect(got.byFile('b-damaged-macros.xlsm')).toEqual([{ unit: 'Module1', unitIndex: 0, verdict: 'refused', code: 'cfb.header', reason: MACRO_WORDS, output: '', verified: 'no' }]);
  const out = await openWorkbook(new Uint8Array(got.entries.get(`books/a-damaged-queries.xlsm`)), 'a.xlsm');
  expect(out.vba.project.modules.find((m) => m.name === 'Module1').model.visible).toBe('Option Explicit\n');
});

test('fable writer unreadable: replace in code over queries and macros names the half it cannot read, looks at the other, and releases only files that changed', async ({ page }, testInfo) => {
  const { list } = await threeFiles(testInfo);
  await openSet(page, list);
  const { plan, shown, planned, files } = await previewAll(page, { recipe: 'replace', v: 1, replace: { in: ['m', 'vba'], find: 'Source', with: 'Src', kind: 'text', matchCase: true } });
  const queriesOf = [['fGetNamedRange', 'unchanged', ''], ['RawInput', 'changed', ''], ['FinalTable', 'unchanged', '']];
  const modulesOf = [['Module1', 'unchanged', ''], ['ThisWorkbook', 'unchanged', ''], ['Sheet1', 'unchanged', '']];
  expect(rowsOf(plan, 'a-damaged-queries.xlsm')).toEqual([['(queries)', 'refused', 'pq.format'], ...modulesOf]);
  expect(rowsOf(plan, 'b-damaged-macros.xlsm')).toEqual([...queriesOf, ['(macros)', 'refused', 'cfb.header']]);
  expect(rowsOf(plan, 'c-fine.xlsm')).toEqual([...queriesOf, ...modulesOf]);
  expect(gridRow(shown, 'a-damaged-queries.xlsm', '(queries)').slice(4, 6)).toEqual(['Refused', QUERY_WORDS]);
  expect(gridRow(shown, 'b-damaged-macros.xlsm', '(macros)').slice(4, 6)).toEqual(['Refused', MACRO_WORDS]);
  expect(planned.find((p) => p.file === 'a-damaged-queries.xlsm').actions).toEqual([['replaceText', 'query', '(queries)'], ['replaceText', 'module', 'Module1'], ['replaceText', 'module', 'ThisWorkbook'], ['replaceText', 'module', 'Sheet1']]);
  expect(planned.find((p) => p.file === 'b-damaged-macros.xlsm').actions.at(-1)).toEqual(['replaceText', 'module', '(macros)']);
  checkFilesList(files);
  const got = await getAll(page);
  expect(got.released).toEqual(['b-damaged-macros.xlsm', 'c-fine.xlsm']);
  expect(got.byFile('a-damaged-queries.xlsm').map((r) => [r.unit, r.unitIndex, r.verdict, r.code, r.verified])).toEqual([['(queries)', 0, 'refused', 'pq.format', 'no'], ['Module1', 1, 'unchanged', '', 'yes'], ['ThisWorkbook', 2, 'unchanged', '', 'yes'], ['Sheet1', 3, 'unchanged', '', 'yes']]);
  const macros = got.byFile('b-damaged-macros.xlsm');
  expect([macros.at(-1).unit, macros.at(-1).unitIndex, macros.at(-1).verdict, macros.at(-1).code, macros.at(-1).reason]).toEqual(['(macros)', 0, 'refused', 'cfb.header', MACRO_WORDS]);
  expect(macros.map((r) => r.verdict)).toEqual(['unchanged', 'changed', 'unchanged', 'refused']);
  const before = new Package(readZip(new Uint8Array(readFileSync(list[1][1]))));
  const after = new Package(readZip(new Uint8Array(got.entries.get('books/b-damaged-macros.xlsm'))));
  expect(Buffer.from(await after.bytes('xl/vbaProject.bin')).equals(Buffer.from(await before.bytes('xl/vbaProject.bin')))).toBe(true);
});
