import test from 'node:test';
import assert from 'node:assert/strict';
import { textCell } from '../../src/core/sheet/sheet-xml.js';
import { decodeCellText, readSharedStrings, streamSheetCells } from '../../src/core/xml.js';
import { tableToXlsx } from '../../src/core/export/xlsx.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { readUsedGrid } from '../../src/core/cells.js';

const TRICKY = ['_x0041_', '_x0041_x0042_', '_x005F_', 'a_x000D_b', 'x_x00e9_y', '_x', '_x12_', 'plain_text', '__x0041__', 'a_x0020_b', 'a_x0020'];

test('text that looks like an escape is written so a reader gets it back unchanged', async () => {
  const table = { columns: ['_x0041_', 'n'], cols: [TRICKY, TRICKY.map((_, i) => i)], rowCount: TRICKY.length };
  const wb = await openWorkbook(await tableToXlsx(table), 'escape.xlsx');
  const grid = await readUsedGrid(wb, wb.sheets[0].name);
  assert.equal(grid[0][0].v, '_x0041_');
  assert.deepEqual(grid.slice(1).map((r) => r[0].v), TRICKY);
});

test('only the underscore that starts an escape is escaped', () => {
  assert.match(textCell('A1', '_x0041_'), /<t>_x005F_x0041_<\/t>/);
  assert.match(textCell('A1', '_x0041_x0042_'), /<t>_x005F_x0041_x005F_x0042_<\/t>/);
  assert.match(textCell('A1', 'a_b_x1_'), /<t>a_b_x1_<\/t>/);
  assert.match(textCell('A1', '_x00\u000141_'), /<t>_x00_x0001_41_<\/t>/);
});

test('shared strings and inline strings decode escapes run by run', () => {
  const sst = '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>a_x000D_</t></si><si><r><t>_x00</t></r><r><t>41_</t></r></si><si><t>_x005F_x0041_</t></si></sst>';
  assert.deepEqual(readSharedStrings(sst), ['a\r', '_x0041_', '_x0041_']);
  const sheet = '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>_x0041_</t></is></c><c r="B1" t="str"><v>_x0042_</v></c><c r="C1"><v>5</v></c></row></sheetData></worksheet>';
  const seen = [];
  streamSheetCells(sheet, (c) => seen.push(c.value));
  assert.deepEqual(seen, ['A', 'B', '5']);
  assert.equal(decodeCellText('no escapes'), 'no escapes');
});

const CONTROLS = ['\u0001', '\u0000', '\u0008', '\u000B', '\u000C', '\u001F', 'a\u0001b', '\u0001_x0041_', '_x00\u000141_', '\u0001x0041_', 'tab\there', 'line\nbreak', 'cr\rhere'];

test('control characters are written as escapes and read back unchanged', () => {
  const cells = CONTROLS.map((text, i) => textCell(`A${i + 1}`, text)).join('');
  assert.doesNotMatch(cells, /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/);
  const seen = [];
  streamSheetCells(`<worksheet><sheetData>${CONTROLS.map((_, i) => `<row r="${i + 1}">${cells.split('</c>')[i]}</c></row>`).join('')}</sheetData></worksheet>`, (c) => seen.push(c.value));
  assert.deepEqual(seen, CONTROLS);
});

test('control characters are written in the form Excel itself uses', () => {
  assert.match(textCell('A1', '\u0001'), /<t>_x0001_<\/t>/);
  assert.match(textCell('A1', '\u001F'), /<t>_x001F_<\/t>/);
  assert.match(textCell('A1', 'a\u0000b'), /<t>a_x0000_b<\/t>/);
  assert.match(textCell('A1', 'a\tb'), /<t>a\tb<\/t>/);
  assert.match(textCell('A1', 'a\rb'), /<t>a&#13;b<\/t>/);
});

test('a table with control characters in its cells and header still opens', async () => {
  const table = { columns: ['a\u0001b', 'n'], cols: [['x\u0002y', 'plain', '\u0000'], [1, 2, 3]], rowCount: 3 };
  const wb = await openWorkbook(await tableToXlsx(table), 'controls.xlsx');
  const grid = await readUsedGrid(wb, wb.sheets[0].name);
  assert.equal(grid.length, 4);
  assert.equal(grid[2][0].v, 'plain');
  assert.equal(grid[1][1].v, 1);
});
