import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { applyChangeSet, emptyChangeSet, selfCheck } from '../../src/core/save.js';
import { runOnce } from '../../src/core/m/engine.js';
import { writeRangesToPackage } from '../../src/core/sheet/write-ranges.js';
import { QuoinError } from '../../src/core/errors.js';
import { fixture } from './helpers.js';

const NOW = new Date('2026-11-14T10:00:00Z');
const tableOf = (m) => runOnce({ sectionText: `section Section1;\r\n\r\nshared Result =\r\n${m};`, queryName: 'Result', now: '2026-11-14T10:00:00.000Z', previewRows: 1 }).value;
const SMALL = '#table({"Name", "Score"}, {{"Ann", 1}, {"Bob", 2.5}})';
const WRITE = () => ({ sheet: 'Input', anchor: { row: 0, col: 4 }, table: tableOf(SMALL), culture: 'en-US' });

async function prepared() {
  const wb = await openWorkbook(fixture('pq_simple.xlsx'), 'pq_simple.xlsx');
  const pkg = wb.pkg.clone();
  const cs = emptyChangeSet();
  cs.sheets.write.push(WRITE());
  const written = await writeRangesToPackage(wb, pkg, cs.sheets.write);
  const bytes = await pkg.write({ now: NOW });
  const expected = { changes: cs, touched: written.touched, addedParts: written.addedParts, removedParts: new Set(), signatureRemoved: false, partTexts: written.texts, insertions: written.insertions, touchedBefore: new Set() };
  return { wb, bytes, expected, written };
}

async function tampered(bytes, part, change) {
  const back = await openWorkbook(bytes, 'out.xlsx');
  const pkg = back.pkg.clone();
  const text = await pkg.text(part);
  const next = change(text.text);
  assert.notEqual(next, text.text, `the edit to ${part} did not apply`);
  await pkg.setText(part, next, text);
  return pkg.write({ now: NOW });
}

const rejected = (e) => e instanceof QuoinError && e.code === 'write.selfcheck' && /check\.part/.test(e.message);

test('what the range writer declared is accepted by the check', async () => {
  const { wb, bytes, expected } = await prepared();
  await selfCheck(wb, bytes, expected);
});

test('a range written in place is refused when a part it declared is changed in any other way', async () => {
  for (const [part, change] of [
    ['xl/worksheets/sheet1.xml', (x) => x.replace('<sheetData>', '<sheetData><row r="99"><c r="A99"><v>1</v></c></row>')],
    ['xl/styles.xml', (x) => `${x} `],
    ['xl/styles.xml', (x) => x.replace(/<cellXfs count="(\d+)">/, (m, n) => `<cellXfs count="${Number(n) + 1}">`)]
  ]) {
    const { wb, bytes, expected } = await prepared();
    const bad = await tampered(bytes, part, change);
    await assert.rejects(() => selfCheck(wb, bad, expected), rejected);
  }
});

test('a part the range writer did not declare is refused when it changes', async () => {
  for (const [part, change] of [
    ['xl/workbook.xml', (x) => `${x} `],
    ['[Content_Types].xml', (x) => x.replace(/<Override PartName="\/xl\/theme\/theme1.xml"[^>]*\/>/, '')]
  ]) {
    const { wb, bytes, expected } = await prepared();
    const bad = await tampered(bytes, part, change);
    await assert.rejects(() => selfCheck(wb, bad, expected), (e) => e instanceof QuoinError && e.code === 'write.selfcheck');
  }
});

test('the real path writes a range and its own check accepts the file', async () => {
  const wb = await openWorkbook(fixture('pq_simple.xlsx'), 'pq_simple.xlsx');
  const cs = emptyChangeSet();
  cs.sheets.write.push(WRITE());
  const out = await applyChangeSet(wb, cs, { now: NOW });
  assert.ok(out.bytes.length > 0);
});

test('new sheets and range writes cannot share one change set', async () => {
  const wb = await openWorkbook(fixture('pq_simple.xlsx'), 'pq_simple.xlsx');
  const cs = emptyChangeSet();
  cs.sheets.write.push(WRITE());
  cs.sheets.add.push({ name: 'Clean', table: tableOf(SMALL), culture: 'en-US' });
  await assert.rejects(() => applyChangeSet(wb, cs, { now: NOW }), TypeError);
});

test('the styles insertion is declared for a range write, and nothing in the original already holds it', async () => {
  const { wb, expected } = await prepared();
  assert.deepEqual([...expected.insertions.keys()], ['xl/styles.xml']);
  const original = (await wb.pkg.text('xl/styles.xml')).text;
  for (const f of expected.insertions.get('xl/styles.xml').fragments) assert.equal(original.includes(typeof f === 'string' ? f : f.to), false);
});
