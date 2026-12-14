import test from 'node:test';
import assert from 'node:assert/strict';
import { tableToXlsx, tablesToXlsx } from '../../src/core/export/xlsx.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { readZip } from '../../src/core/zip-read.js';

const tableOf = (columns, cols) => ({ columns, cols, rowCount: cols.length ? cols[0].length : 0 });
const parts = async (bytes) => {
  const out = new Map();
  for (const entry of readZip(bytes).entries) out.set(entry.name, new TextDecoder().decode(await entry.read()));
  return out;
};

test('a result is written as a native table with a frozen header and fitted columns', async () => {
  const table = tableOf(['id', 'A long description of the thing', 'note'], [[1, 2], ['a', 'b'], ['x'.repeat(200), 'two\nlines']]);
  const bytes = await tableToXlsx(table);
  const zip = await parts(bytes);
  const sheet = zip.get('xl/worksheets/sheet1.xml');
  assert.match(sheet, /<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"\/>/);
  assert.deepEqual([...sheet.matchAll(/<col min="(\d+)" max="\d+" width="(\d+)"/g)].map((m) => Number(m[2])), [9, 35, 60]);
  assert.match(sheet, /<tablePart r:id="rId1"\/><\/tableParts><\/worksheet>$/);
  assert.match(zip.get('xl/tables/table1.xml'), /name="Table1" displayName="Table1" ref="A1:C3"/);
  assert.match(zip.get('xl/worksheets/_rels/sheet1.xml.rels'), /Target="\.\.\/tables\/table1\.xml"/);
  assert.match(zip.get('[Content_Types].xml'), /PartName="\/xl\/tables\/table1\.xml"/);
  const wb = await openWorkbook(bytes, 'table.xlsx');
  assert.deepEqual(wb.tables.map((t) => [t.name, t.ref, t.columns]), [['Table1', 'A1:C3', table.columns]]);
});

test('each sheet of a workbook gets its own numbered table', async () => {
  const zip = await parts(await tablesToXlsx([{ name: 'One', table: tableOf(['a'], [[1]]) }, { name: 'Empty', table: tableOf(['a'], [[]]) }, { name: 'Two', table: tableOf(['b'], [[2]]) }]));
  assert.ok(zip.has('xl/tables/table1.xml') && zip.has('xl/tables/table2.xml') && !zip.has('xl/tables/table3.xml'));
  assert.ok(!zip.has('xl/worksheets/_rels/sheet2.xml.rels'));
  assert.match(zip.get('xl/worksheets/_rels/sheet3.xml.rels'), /table2\.xml/);
});

test('headers Excel would not accept as table columns leave a plain sheet', async () => {
  for (const header of [['a', 'A'], [''], ['  '], ['two\nlines'], ['_x0041_'], ['n'.repeat(256)]]) {
    const zip = await parts(await tableToXlsx(tableOf(header, header.map(() => [1]))));
    assert.ok(!zip.has('xl/tables/table1.xml'), JSON.stringify(header));
    assert.match(zip.get('xl/worksheets/sheet1.xml'), /state="frozen"/);
  }
});
