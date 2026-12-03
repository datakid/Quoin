import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { base64Decode, base64Encode } from '../../src/core/bytes.js';
import { parseXml, applyEdits, textContentEdit } from '../../src/core/xml.js';
import { fixture } from './helpers.js';

const SOURCES = ['pq_simple.xlsx', 'pq_vba_complex.xlsm', 'ms_template_query.xlsx'];
const FLIPS = 120;

async function damaged(name, at, bit) {
  const wb = await openWorkbook(fixture(name), name);
  const doc = parseXml(wb.mashup.text.text, wb.mashup.part);
  const bytes = base64Decode(doc.root.text());
  const out = bytes.slice();
  out[at] ^= 1 << bit;
  const pkg = wb.pkg.clone();
  await pkg.setText(wb.mashup.part, applyEdits(wb.mashup.text.text, [textContentEdit(doc.root, base64Encode(out))]), wb.mashup.text);
  return pkg.write({ now: new Date(2026, 10, 14, 10, 0, 0) });
}

for (const name of SOURCES) {
  test(`${name}: a workbook with one flipped bit in its query data still opens, and says what is wrong when the data cannot be read`, async () => {
    const wb = await openWorkbook(fixture(name), name);
    const length = base64Decode(parseXml(wb.mashup.text.text, wb.mashup.part).root.text()).length;
    const rejected = [];
    let unreadable = 0;
    for (let i = 0; i < FLIPS; i++) {
      const file = await damaged(name, Math.floor(((i + 0.5) * length) / FLIPS), i % 8);
      try {
        const opened = await openWorkbook(file, name);
        assert.ok(opened.mashup, `${name} flip ${i}`);
        if (opened.mashup.error) {
          unreadable++;
          assert.equal(typeof opened.mashup.error, 'string');
          assert.deepEqual(opened.queries, []);
        } else assert.ok(opened.mashup.model && opened.mashup.section && opened.mashup.split && opened.mashup.meta);
        assert.ok(opened.sheets.length >= 1);
      } catch (e) {
        rejected.push(`${i}: ${e.code || e.message}`);
      }
    }
    assert.deepEqual(rejected, []);
    assert.ok(unreadable > 0, 'no flip made the query data unreadable, so the test checks nothing');
  });
}
