import test from 'node:test';
import assert from 'node:assert/strict';
import { bookToXlsx } from '../../src/core/export/xlsx.js';
import { readZip } from '../../src/core/zip-read.js';

const tableOf = (columns, cols) => ({ columns, cols, rowCount: cols.length ? cols[0].length : 0 });
const sheetNames = async (bytes) => {
  const entry = readZip(bytes).entries.find((e) => e.name === 'xl/workbook.xml');
  const xml = new TextDecoder().decode(await entry.read());
  return [...xml.matchAll(/<sheet name="([^"]*)"/g)].map((m) => m[1]);
};
const small = tableOf(['a'], [[1, 2, 3]]);

test('one sheet per picked query, with sheet names made legal and unique', async () => {
  const out = await bookToXlsx([
    { key: 'one', name: 'Sales', table: small },
    { key: 'two', name: 'Sales', table: small },
    { key: 'three', name: 'in/out: 2026', table: small }
  ]);
  const names = await sheetNames(out.bytes);
  assert.equal(names.length, 3);
  assert.deepEqual(names, out.written.map((w) => w.sheet));
  assert.equal(new Set(names.map((n) => n.toLowerCase())).size, 3);
  assert.ok(names.every((n) => !/[\\/:*?[\]]/.test(n) && n.length <= 31), names.join(' | '));
  assert.deepEqual(out.written.map((w) => [w.key, w.rows]), [['one', 3], ['two', 3], ['three', 3]]);
  assert.deepEqual(out.failed, []);
});

test('a table that does not fit a sheet is left out and reported, the rest are saved', async () => {
  const out = await bookToXlsx([
    { key: 'long', name: 'Long', table: tableOf(['a'], [['x'.repeat(32768)]]) },
    { key: 'ok', name: 'Fine', table: small }
  ]);
  assert.deepEqual(await sheetNames(out.bytes), ['Fine']);
  assert.deepEqual(out.failed, [{ key: 'long', code: 'refused.cellTooLong' }]);
});

test('no workbook is made when no table can be written', async () => {
  const out = await bookToXlsx([]);
  assert.equal(out.bytes, null);
  assert.deepEqual(out.written, []);
});
