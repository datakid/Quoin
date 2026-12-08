import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { applyChangeSet, emptyChangeSet, selfCheck } from '../../src/core/save.js';
import { buildDataMashup } from '../../src/core/pq/datamashup.js';
import { base64Encode } from '../../src/core/bytes.js';
import { applyEdits, parseXml, textContentEdit } from '../../src/core/xml.js';
import { readCfb } from '../../src/core/vba/cfb-read.js';
import { writeCfb } from '../../src/core/vba/cfb-write.js';
import { compress } from '../../src/core/vba/ovba-compress.js';
import { decompress } from '../../src/core/vba/ovba-decompress.js';
import { parseDir, serializeDir } from '../../src/core/vba/dir-stream.js';
import { fixture, generated } from './helpers.js';

const NOW = new Date(2026, 10, 14, 10, 0, 0);
const openSimple = () => openWorkbook(fixture('pq_simple.xlsx'), 'pq_simple.xlsx');
const openMixed = () => openWorkbook(generated('mixed.xlsm'), 'mixed.xlsm');

const declared = (over = {}) => ({
  changes: emptyChangeSet(),
  touched: new Set(),
  addedParts: new Set(),
  removedParts: new Set(),
  signatureRemoved: false,
  ...over
});

async function plainOutput(wb) {
  const res = await applyChangeSet(wb, emptyChangeSet(), { now: NOW });
  return res.bytes;
}

async function mismatchedBytes(wb) {
  const m = wb.mashup;
  const section = { text: `${m.section.text}\r\n\r\nshared Extra = 1;`, bom: m.section.bom };
  const encoded = base64Encode(await buildDataMashup(m.model, section));
  const fresh = parseXml(m.text.text, m.part);
  const pkg = wb.pkg.clone();
  await pkg.setText(m.part, applyEdits(m.text.text, [textContentEdit(fresh.root, encoded)]), m.text);
  return pkg.write({ now: NOW });
}

async function withDirTail(wb) {
  const pkg = wb.pkg.clone();
  const cfb = readCfb(wb.vba.bytes);
  const vba = cfb.root.children.find((c) => c.name === 'VBA');
  const dirNode = vba.children.find((c) => c.name === 'dir');
  const raw = serializeDir(parseDir(decompress(dirNode.data)).records);
  const longer = new Uint8Array(raw.length + 1);
  longer.set(raw);
  dirNode.data = compress(longer);
  pkg.set(wb.vba.part, writeCfb(cfb.root));
  return pkg.write({ now: NOW });
}

function breakCrc(bytes, name) {
  const out = new Uint8Array(bytes);
  const view = new DataView(out.buffer);
  const text = new TextDecoder('latin1');
  for (let i = 0; i + 46 < out.length; i++) {
    const local = view.getUint32(i, true) === 0x04034b50;
    const central = view.getUint32(i, true) === 0x02014b50;
    if (!local && !central) continue;
    const nameAt = i + (local ? 30 : 46);
    const length = view.getUint16(i + (local ? 26 : 28), true);
    if (text.decode(out.subarray(nameAt, nameAt + length)) !== name) continue;
    const crcAt = i + (local ? 14 : 16);
    view.setUint32(crcAt, (view.getUint32(crcAt, true) ^ 0xdeadbeef) >>> 0, true);
  }
  return out;
}

test('S14: a part declared removed that is still in the output is refused, and one that is not in the output is accepted', async () => {
  const wb = await openSimple();
  const bytes = await plainOutput(wb);
  await assert.rejects(() => selfCheck(wb, bytes, declared({ removedParts: new Set(['xl/styles.xml']) })), (e) => e.code === 'write.selfcheck' && e.part === 'xl/styles.xml' && e.detail === 'check.part xl/styles.xml');
  await selfCheck(wb, bytes, declared({ removedParts: new Set(['xl/never-existed.xml']) }));
});

test('S14: a failure that is not one of the checks is reported with its own message, not as a check', async () => {
  const wb = await openSimple();
  const bytes = await plainOutput(wb);
  await assert.rejects(() => selfCheck(wb, bytes, declared({ changes: null })), (e) => e.code === 'write.selfcheck' && e.detail.includes('queries') && !e.detail.startsWith('undefined'));
});

test('S14: a part whose stored checksum is wrong is refused for the checksum, before any comparison of parts', async () => {
  const wb = await openSimple();
  const bytes = breakCrc(await plainOutput(wb), 'docProps/app.xml');
  await assert.rejects(() => selfCheck(wb, bytes, declared()), (e) => e.code === 'write.selfcheck' && !e.detail.startsWith('check.part'));
});

test('S14: a warning the original already had is accepted, and a warning that is new is refused as a query problem', async () => {
  const wb = await openSimple();
  const broken = await mismatchedBytes(wb);
  const brokenWb = await openWorkbook(broken, 'broken.xlsx');
  assert.ok(brokenWb.warnings.some((w) => w.code === 'pq.countMismatch'));
  await selfCheck(brokenWb, await plainOutput(brokenWb), declared());
  await assert.rejects(() => selfCheck(wb, broken, declared({ touched: new Set([wb.mashup.part]) })), (e) => e.code === 'write.selfcheck' && e.detail === 'check.query');
});

test('S14: a macro anomaly the original already had is accepted, and one that is new is refused', async () => {
  const wb = await openMixed();
  const tailed = await withDirTail(wb);
  const tailedWb = await openWorkbook(tailed, 'tailed.xlsm');
  assert.deepEqual(tailedWb.vba.project.anomalies, ['dir.trailing']);
  const same = emptyChangeSet();
  same.modules.replace.set('Module1', tailedWb.vba.project.modules.find((m) => m.name === 'Module1').model.visible);
  await selfCheck(tailedWb, tailed, declared({ changes: same, touched: new Set([tailedWb.vba.part]) }));
  const fresh = emptyChangeSet();
  fresh.modules.replace.set('Module1', wb.vba.project.modules.find((m) => m.name === 'Module1').model.visible);
  await assert.rejects(() => selfCheck(wb, tailed, declared({ changes: fresh, touched: new Set([wb.vba.part]) })), (e) => e.code === 'write.selfcheck' && e.part === 'dir.trailing');
});

test('S14: a module the write was told to edit must read back with that text, and one it was not told to edit must read back unchanged', async () => {
  const wb = await openMixed();
  const visible = (name) => wb.vba.project.modules.find((m) => m.name === name).model.visible;
  const edited = 'Sub Hello()\r\n    MsgBox "Hi"\r\nEnd Sub\r\n';
  const given = emptyChangeSet();
  given.modules.replace.set('Module1', edited);
  const res = await applyChangeSet(wb, given, { now: NOW });
  const told = emptyChangeSet();
  told.modules.replace.set('Module1', edited.replace(/\r\n/g, '\n'));
  const touched = new Set([wb.vba.part]);
  await selfCheck(wb, res.bytes, declared({ changes: told, touched }));
  const other = emptyChangeSet();
  other.modules.replace.set('Module1', 'Sub Other()\r\nEnd Sub\r\n');
  await assert.rejects(() => selfCheck(wb, res.bytes, declared({ changes: other, touched })), (e) => e.code === 'write.selfcheck' && e.part === 'Module1');
  const elsewhere = emptyChangeSet();
  elsewhere.modules.replace.set('Sheet1', visible('Sheet1'));
  await assert.rejects(() => selfCheck(wb, res.bytes, declared({ changes: elsewhere, touched })), (e) => e.code === 'write.selfcheck' && e.part === 'Module1');
});

test('S14: the check that a part holds only insertions finds an insertion whose copies overlap', async () => {
  const wb = await openSimple();
  const name = 'docProps/app.xml';
  const pkg = wb.pkg.clone();
  pkg.set(name, new TextEncoder().encode('<r>aaa</r>'));
  const bytes = await pkg.write({ now: NOW });
  const on = (base) => declared({ touched: new Set([name]), touchedBefore: new Set([name]), insertions: new Map([[name, { base, fragments: [{ from: 'b', to: 'aa' }], countElements: [] }]]) });
  await selfCheck(wb, bytes, on('<r>ab</r>'));
  await selfCheck(wb, bytes, on('<r>ba</r>'));
  await assert.rejects(() => selfCheck(wb, bytes, on('<r>bb</r>')), (e) => e.code === 'write.selfcheck' && e.part === name);
});
