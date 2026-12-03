import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runOnce } from '../../../src/core/m/engine.js';
import { workbookFromSheets, STANDARD_STYLES } from '../../../src/core/export/xlsx.js';
import { sheetXml } from '../../../src/core/sheet/sheet-xml.js';
import { openWorkbook } from '../../../src/core/workbook.js';

export const WORKED_NOW = '2026-11-14T10:00:00.000Z';

export const SALES_TABLE = '#table({"Item", "Qty"}, {{"a", 1}, {"b", null}, {"c", 3}})';
export const MORE_TABLE = '#table({"Item", "Qty"}, {{"x", 7}, {"y", 8}})';
export const NO_QTY_TABLE = '#table({"Item", "Count"}, {{"x", 7}, {"y", 8}})';
export const CLEAN_SALES_M = 'let Raw = Excel.CurrentWorkbook(){[Name="{unit.name}"]}[Content], Promoted = Table.PromoteHeaders(Raw), Clean = Table.SelectRows(Promoted, each [Qty] <> null) in Clean';

const tableOf = (m) => runOnce({ sectionText: `section Section1;\r\n\r\nshared Result =\r\n${m};`, queryName: 'Result', now: WORKED_NOW, previewRows: 1 }).value;

async function workbook(sheets) {
  return workbookFromSheets(sheets.map(([name, m]) => ({ name, xml: sheetXml(tableOf(m), 'en-US', STANDARD_STYLES) })), { now: new Date(WORKED_NOW) });
}

const EXTRA_SHEETS = ['Tail', 'More', 'Last'];

export async function buildWorkedExample({ size = 10, sheetsPerFile = 2 } = {}) {
  const east = Math.round(size * 0.7);
  const west = size - east;
  const extras = EXTRA_SHEETS.slice(0, Math.max(0, sheetsPerFile - 2)).map((name) => [name, MORE_TABLE]);
  const files = [];
  for (let i = 1; i <= east; i++) files.push({ name: `region${i}.xlsx`, relPath: `east/region${i}.xlsx`, bytes: await workbook([['Data', SALES_TABLE], ['Notes', MORE_TABLE], ...extras]) });
  for (let i = 1; i <= west; i++) files.push({ name: `branch${i}.xlsx`, relPath: `west/branch${i}.xlsx`, bytes: await workbook([['Data', SALES_TABLE], ['Extra', i % 3 !== 0 ? NO_QTY_TABLE : MORE_TABLE], ...extras]) });
  files.push({ name: 'old1.xls', relPath: 'legacy/old1.xls', bytes: new Uint8Array([1, 2, 3]) }, { name: 'old2.xls', relPath: 'legacy/old2.xls', bytes: new Uint8Array([4, 5, 6]) });
  return files;
}

async function hideSheet(bytes, sheetName) {
  const wb = await openWorkbook(bytes, 'x.xlsx');
  const pkg = wb.pkg.clone();
  const text = await pkg.text('xl/workbook.xml');
  const next = text.text.replace(`<sheet name="${sheetName}"`, `<sheet state="hidden" name="${sheetName}"`);
  await pkg.setText('xl/workbook.xml', next, text);
  return pkg.write({ now: new Date(WORKED_NOW) });
}

export async function buildFiftyFiles(encrypted) {
  const pad = (n) => String(n).padStart(2, '0');
  const files = [];
  const add = (name, bytes) => files.push({ name, relPath: `batch/${name}`, bytes });
  for (let i = 1; i <= 20; i++) add(`a${pad(i)}.xlsx`, await workbook([['Data', SALES_TABLE], ['Notes', MORE_TABLE]]));
  for (let i = 21; i <= 28; i++) add(`b${pad(i)}.xlsx`, await workbook([['Data', SALES_TABLE]]));
  for (let i = 29; i <= 36; i++) add(`c${pad(i)}.xlsx`, await workbook([['Data', SALES_TABLE], ['Extra', NO_QTY_TABLE], ['Tail', MORE_TABLE]]));
  for (let i = 37; i <= 42; i++) add(`d${pad(i)}.xlsx`, await hideSheet(await workbook([['Data', SALES_TABLE], ['DataHidden', MORE_TABLE]]), 'DataHidden'));
  for (let i = 43; i <= 46; i++) add(`e${pad(i)}.xlsx`, await workbook([['Summary', MORE_TABLE], ['Q1', MORE_TABLE]]));
  const valid = await workbook([['Data', SALES_TABLE]]);
  add('bad-encrypted.xlsx', encrypted);
  add('old.xls', new Uint8Array([1, 2, 3]));
  add('not-a-zip.xlsx', new Uint8Array(200).map((_, i) => (i * 37) % 251));
  add('truncated.xlsx', valid.slice(0, 120));
  return files;
}

export const FIFTY_PINS = [
  { file: 'a05.xlsx', path: 'batch/a05.xlsx', units: ['Notes'] },
  { file: 'c30.xlsx', path: 'batch/c30.xlsx', units: ['Extra', 'Tail'] },
  { file: 'e44.xlsx', path: 'batch/e44.xlsx', units: ['Summary'] }
];

export async function writeWorkedExample(dir, options) {
  const files = await buildWorkedExample(options);
  for (const f of files) {
    const target = join(dir, f.relPath);
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, f.bytes);
  }
  return files.map((f) => f.relPath);
}
