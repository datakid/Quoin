import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { fx } from './helpers.js';
import { openSet, give, previewButton, getButton, matrix, panel, zipOf, previewState, indexOf, inject } from './fable-batch.js';
import { parseCsv } from '../../scripts/read-excel-results.mjs';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { readVbaProject } from '../../src/core/vba/vba-project.js';
import { writeCfb } from '../../src/core/vba/cfb-write.js';
import { readZip } from '../../src/core/zip-read.js';
import { Package } from '../../src/core/opc.js';

const encryptField = (data, seed = 0x4B) => {
  const plain = [...Array((seed & 6) >> 1).fill(0), data.length & 255, (data.length >> 8) & 255, 0, 0, ...data];
  const out = [seed, seed ^ 2, seed ^ 0x5A];
  let unencrypted1 = 0x5A;
  let encrypted1 = out[2];
  let encrypted2 = out[1];
  for (const b of plain) {
    const e = b ^ ((encrypted2 + unencrypted1) & 255);
    out.push(e);
    encrypted2 = encrypted1;
    encrypted1 = e;
    unencrypted1 = b;
  }
  return out.map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
};
const cloneNode = (n) => ({ ...n, children: n.children ? n.children.map(cloneNode) : undefined });

async function lockedCopy(path, outPath) {
  const wb = await openWorkbook(new Uint8Array(readFileSync(path)), 'x.xlsm');
  const project = readVbaProject(wb.vba.bytes);
  const root = cloneNode(project.cfb.root);
  const node = root.children.find((c) => c.name === 'PROJECT');
  const text = Buffer.from(node.data).toString('latin1')
    .replace(/CMG="[^"]*"/, `CMG="${encryptField([4, 0, 0, 0])}"`)
    .replace(/DPB="[^"]*"/, `DPB="${encryptField(Array.from({ length: 25 }, (_, i) => (i * 37 + 11) & 255))}"`);
  node.data = Uint8Array.from(Buffer.from(text, 'latin1'));
  const pkg = new Package(readZip(new Uint8Array(readFileSync(path))));
  pkg.set('xl/vbaProject.bin', writeCfb(root));
  writeFileSync(outPath, await pkg.write());
  return outPath;
}

async function withSignatureParts(path, outPath, parts) {
  const pkg = new Package(readZip(new Uint8Array(readFileSync(path))));
  for (const [name, data] of parts) pkg.set(name, data);
  writeFileSync(outPath, await pkg.write());
  return outPath;
}

const replace = inject({ target: 'module', op: 'replace', name: 'Module1', text: 'Sub A()\r\nEnd Sub\r\n' });
const shownReason = (page, at) => page.evaluate((i) => window.__quoin.shell.matrix.grid.rowAt(i)[5], at);
const reopen = (entries, path) => indexWorkbook(entries.get(path), { id: 'x', name: path.split('/').pop(), relPath: path, size: entries.get(path).length });

test('fable writer: a locked macro project is refused in words and written nowhere, and a signed one that is also locked is not counted as losing its signature', async ({ page }, testInfo) => {
  const locked = await lockedCopy(fx('mixed.xlsm'), testInfo.outputPath('a-locked.xlsm'));
  const lockedSigned = await lockedCopy(fx('signed.xlsm'), testInfo.outputPath('b-locked-signed.xlsm'));
  await openSet(page, [['a-locked.xlsm', locked], ['b-locked-signed.xlsm', lockedSigned], ['c-signed.xlsm', fx('signed.xlsm')], ['d-plain.xlsm', fx('mixed.xlsm')]]);
  await give(page, replace);
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  const plan = await previewState(page);
  expect(plan.rows.map((r) => [r.file, r.verdict, r.code])).toEqual([
    ['a-locked.xlsm', 'refused', 'vba.locked'],
    ['b-locked-signed.xlsm', 'refused', 'vba.locked'],
    ['c-signed.xlsm', 'changed', ''],
    ['d-plain.xlsm', 'changed', '']
  ]);
  expect(await shownReason(page, 0)).toBe('The macros in this workbook are locked in Excel, so Quoin cannot change them. Nothing was changed.');
  expect(await shownReason(page, 1)).toBe('The macros in this workbook are locked in Excel, so Quoin cannot change them. Nothing was changed.');
  await expect(panel(page).locator('.recipe-notes')).toContainText('1 file has a signed macro project. Running removes the signature.');
  await getButton(page).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('1 workbook has a signed macro project.');
  const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: 'Remove and get' }).click()]);
  const entries = await zipOf(download);
  expect([...entries.keys()].sort()).toEqual(['books/c-signed.xlsm', 'books/d-plain.xlsm', 'report.csv']);
  const rows = parseCsv(new TextDecoder().decode(entries.get('report.csv')));
  const header = rows[0];
  const col = (name) => header.indexOf(name);
  for (const file of ['a-locked.xlsm', 'b-locked-signed.xlsm']) {
    const row = rows.find((r) => r[col('file')] === file);
    expect([row[col('verdict')], row[col('reason_code')], row[col('output')], row[col('signature_removed')]]).toEqual(['refused', 'vba.locked', '', 'no']);
  }
  const signedRow = rows.find((r) => r[col('file')] === 'c-signed.xlsm');
  expect(signedRow[col('signature_removed')]).toBe('yes');
  const after = await reopen(entries, 'books/c-signed.xlsm');
  expect(after.vba.signed).toBe(false);
  expect(page.__problems).toEqual([]);
});

test('fable writer: signed projects of every kind are counted once for the set, and each loses its signature parts when confirmed', async ({ page }, testInfo) => {
  const mixed = fx('mixed.xlsm');
  const empty = await withSignatureParts(mixed, testInfo.outputPath('a-empty-signature.xlsm'), [['xl/vbaProjectSignature.bin', new Uint8Array(0)]]);
  const agile = await withSignatureParts(mixed, testInfo.outputPath('b-agile.xlsm'), [['xl/vbaProjectSignatureAgile.bin', Uint8Array.of(7, 7, 7)]]);
  const v3 = await withSignatureParts(mixed, testInfo.outputPath('c-v3.xlsm'), [['xl/vbaProjectSignatureV3.bin', Uint8Array.of(8, 8, 8)]]);
  await openSet(page, [['a-empty-signature.xlsm', empty], ['b-agile.xlsm', agile], ['c-v3.xlsm', v3], ['d-invalid.xlsm', fx('signed.xlsm')], ['e-plain.xlsm', mixed]]);
  await give(page, replace);
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  await expect(panel(page).locator('.recipe-notes')).toContainText('4 files have a signed macro project. Running removes the signature.');
  await getButton(page).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('4 workbooks have a signed macro project.');
  const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: 'Remove and get' }).click()]);
  const entries = await zipOf(download);
  const names = ['a-empty-signature', 'b-agile', 'c-v3', 'd-invalid', 'e-plain'];
  expect([...entries.keys()].sort()).toEqual([...names.map((n) => `books/${n}.xlsm`), 'report.csv'].sort());
  for (const name of names) {
    const out = new Package(readZip(entries.get(`books/${name}.xlsm`)));
    expect(out.names().filter((n) => /vbaProjectSignature/i.test(n)), name).toEqual([]);
    const index = await reopen(entries, `books/${name}.xlsm`);
    expect(index.vba.signed, name).toBe(false);
  }
  const rows = parseCsv(new TextDecoder().decode(entries.get('report.csv')));
  const col = rows[0].indexOf('signature_removed');
  expect(rows.slice(1).map((r) => r[col]).sort()).toEqual(['no', 'yes', 'yes', 'yes', 'yes']);
  expect(page.__problems).toEqual([]);
});

test('fable writer: replacing a signed module with the text it already has asks nothing and leaves nothing to get', async ({ page }) => {
  const wb = await openWorkbook(new Uint8Array(readFileSync(fx('signed.xlsm'))), 'signed.xlsm');
  const current = wb.vba.project.modules.find((m) => m.name === 'Module1').model.visible;
  await openSet(page, [['signed.xlsm', fx('signed.xlsm')]]);
  await give(page, inject({ target: 'module', op: 'replace', name: 'Module1', text: current }));
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  const plan = await previewState(page);
  expect(plan.rows.map((r) => [r.file, r.verdict, r.code])).toEqual([['signed.xlsm', 'unchanged', '']]);
  await expect(panel(page).locator('.recipe-notes')).not.toContainText('signed macro project');
  await expect(getButton(page)).toBeHidden();
  expect(await indexOf(page)).toHaveLength(1);
  expect(page.__problems).toEqual([]);
});
