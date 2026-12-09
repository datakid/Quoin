import test from 'node:test';
import assert from 'node:assert/strict';
import { sheetXml } from '../../src/core/sheet/sheet-xml.js';
import { MAX_CELL_TEXT } from '../../src/core/sheet/grid.js';
import { MAX_ROWS, MAX_COLS } from '../../src/core/export/limits.js';

const styles = { header: 1, date: 2, datetime: 3, time: 4, duration: 5 };
const table = (columns, cols, rowCount) => ({ columns, cols, rowCount: rowCount === undefined ? cols[0].length : rowCount });
const write = (t) => sheetXml(t, 'en-US', styles);
const rowNumbers = (xml) => [...xml.matchAll(/<row r="(\d+)"/g)].map((m) => Number(m[1]));

test('S14: the header is row 1, the data rows follow from row 2, and there is one row element for each table row', () => {
  const xml = write(table(['A', 'B'], [[1, 2, 3], ['x', 'y', 'z']]));
  assert.deepEqual(rowNumbers(xml), [1, 2, 3, 4]);
  assert.match(xml, /<c r="A4"><v>3<\/v><\/c>/);
  assert.match(xml, /<c r="B2" t="inlineStr"><is><t>x<\/t><\/is><\/c>/);
});

test('S14: a text of exactly the cell limit is written and one character more is refused', () => {
  const ok = write(table(['a'.repeat(MAX_CELL_TEXT)], [[]], 0));
  assert.ok(ok.includes('a'.repeat(MAX_CELL_TEXT)));
  assert.throws(() => write(table(['a'.repeat(MAX_CELL_TEXT + 1)], [[]], 0)), { code: 'refused.cellTooLong' });
  assert.throws(() => write(table(['h'], [['a'.repeat(MAX_CELL_TEXT + 1)]])), { code: 'refused.cellTooLong' });
});

test('S14: the cell limit counts characters, not UTF-16 halves', () => {
  const atLimit = 'a'.repeat(MAX_CELL_TEXT - 1) + '\u{1F600}';
  assert.equal(atLimit.length, MAX_CELL_TEXT + 1);
  assert.equal([...atLimit].length, MAX_CELL_TEXT);
  assert.ok(write(table(['h'], [[atLimit]])).includes('\u{1F600}'));
  assert.throws(() => write(table(['h'], [['a'.repeat(MAX_CELL_TEXT) + '\u{1F600}']])), { code: 'refused.cellTooLong' });
});

test('S14: exactly as many columns as a sheet holds are written and one more is refused', () => {
  const names = (n) => Array.from({ length: n }, (_, i) => `c${i}`);
  const cols = (n) => Array.from({ length: n }, () => []);
  const xml = write(table(names(MAX_COLS), cols(MAX_COLS), 0));
  assert.deepEqual(rowNumbers(xml), [1]);
  assert.throws(() => write(table(names(MAX_COLS + 1), cols(MAX_COLS + 1), 0)), { code: 'refused.tooLarge' });
});

test('S14: a table of exactly the rows a sheet holds under its header is written and one more row is refused', () => {
  const n = MAX_ROWS - 1;
  const xml = write(table(['A'], [new Array(n).fill(1)], n));
  assert.ok(xml.endsWith(`<row r="${MAX_ROWS}"><c r="A${MAX_ROWS}"><v>1</v></c></row></sheetData></worksheet>`));
  assert.throws(() => write(table(['A'], [[]], MAX_ROWS)), { code: 'refused.tooLarge' });
});
