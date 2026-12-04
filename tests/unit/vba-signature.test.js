import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openWorkbook } from '../../src/core/workbook.js';
import { readZip } from '../../src/core/zip-read.js';
import { Package } from '../../src/core/opc.js';
import { utf8Encode } from '../../src/core/bytes.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { generated } from './helpers.js';

const NOW = '2026-11-14T10:00:00.000Z';
const NS = 'http://schemas.microsoft.com/office';
const VARIANTS = [
  { part: 'xl/vbaProjectSignature.bin', rel: `${NS}/2006/relationships/vbaProjectSignature`, type: 'application/vnd.ms-office.vbaProjectSignature' },
  { part: 'xl/vbaProjectSignatureAgile.bin', rel: `${NS}/2014/relationships/vbaProjectSignatureAgile`, type: 'application/vnd.ms-office.vbaProjectSignatureAgile' },
  { part: 'xl/vbaProjectSignatureV3.bin', rel: `${NS}/2020/07/relationships/vbaProjectSignatureV3`, type: 'application/vnd.ms-office.vbaProjectSignatureV3' }
];
const OTHER = '<Relationship Id="rId50" Type="http://example.com/other" Target="https://example.com/other" TargetMode="External"/>';

async function signedWithAll({ orphan = null } = {}) {
  const pkg = new Package(readZip(generated('mixed.xlsm')));
  const linked = VARIANTS.filter((v) => v !== orphan);
  const rels = linked.map((v, i) => `<Relationship Id="rId${i + 1}" Type="${v.rel}" Target="${v.part.slice(3)}"/>`).join('');
  pkg.set('xl/_rels/vbaProject.bin.rels', utf8Encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}${OTHER}</Relationships>`));
  const ct = await pkg.text('[Content_Types].xml');
  const overrides = linked.map((v) => `<Override PartName="/${v.part}" ContentType="${v.type}"/>`).join('');
  await pkg.setText('[Content_Types].xml', ct.text.replace('</Types>', `${overrides}</Types>`), ct);
  VARIANTS.forEach((v, i) => pkg.set(v.part, Uint8Array.of(1, 2, 3, 4 + i)));
  return pkg.write();
}

const unit = { fileId: 'f0001', kind: 'workbook', name: 'signed', index: 1 };
const planOf = (targets, op) => ({ fileId: 'f0001', source: 'rule', units: [unit], actions: targets.map(([type, name]) => ({ unit, op, target: { type, name }, compute: null, output: null, replaces: null })), skipped: null });
const injectOf = (over) => ({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, inject: { target: 'module', op: 'replace', match: 'name', name: 'Module1', newName: null, source: 'inline', text: 'Option Explicit', refreshOnLoad: true, ...over } });
const same = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;
const partNames = (bytes) => new Package(readZip(bytes)).names();

test('T-VBA-SIG-1: a signed workbook is signed whichever signature part it carries, and an unlinked one counts as well', async () => {
  const all = await openWorkbook(await signedWithAll(), 'x.xlsm');
  assert.equal(all.vba.signed, true);
  for (const v of VARIANTS) {
    const pkg = new Package(readZip(generated('mixed.xlsm')));
    pkg.set(v.part, Uint8Array.of(9));
    assert.equal((await openWorkbook(await pkg.write(), 'x.xlsm')).vba.signed, true, v.part);
  }
  assert.equal((await openWorkbook(generated('mixed.xlsm'), 'x.xlsm')).vba.signed, false);
});

test('T-VBA-SIG-2: a module change that is confirmed removes every signature part, its relationships and content types, and keeps a relationship that is not a signature', async () => {
  const bytes = await signedWithAll();
  const wb = await openWorkbook(bytes, 'x.xlsm');
  const res = await executeFile(wb, planOf([['module', 'Module1']], 'replace'), { now: NOW, recipe: injectOf({}), acknowledgeSignature: true });
  assert.equal(res.rows[0].verdict, 'changed');
  assert.equal(res.rows[0].signature_removed, true);
  const names = partNames(res.bytes);
  for (const v of VARIANTS) assert.ok(!names.includes(v.part), v.part);
  const pkg = new Package(readZip(res.bytes));
  const rels = (await pkg.text('xl/_rels/vbaProject.bin.rels')).text;
  assert.ok(rels.includes('https://example.com/other'));
  for (const v of VARIANTS) assert.ok(!rels.includes(v.rel), v.rel);
  const ct = (await pkg.text('[Content_Types].xml')).text;
  for (const v of VARIANTS) assert.ok(!ct.includes(v.part), v.part);
  const after = await openWorkbook(res.bytes, 'out.xlsm');
  assert.equal(after.vba.signed, false);
  assert.equal(after.vba.project.modules.find((m) => m.name === 'Module1').model.visible, 'Option Explicit');
});

test('T-VBA-SIG-3: a signature part with no relationship and no content type is removed too', async () => {
  const bytes = await signedWithAll({ orphan: VARIANTS[2] });
  const res = await executeFile(await openWorkbook(bytes, 'x.xlsm'), planOf([['module', 'Module1']], 'replace'), { now: NOW, recipe: injectOf({}), acknowledgeSignature: true });
  assert.equal(res.rows[0].verdict, 'changed');
  const names = partNames(res.bytes);
  for (const v of VARIANTS) assert.ok(!names.includes(v.part), v.part);
  assert.equal((await openWorkbook(res.bytes, 'out.xlsm')).vba.signed, false);
});

test('T-VBA-SIG-4: without confirmation a module replace, add and remove on a signed workbook are refused with vba.signature and write nothing', async () => {
  const bytes = await signedWithAll();
  const cases = [
    [planOf([['module', 'Module1']], 'replace'), injectOf({})],
    [planOf([['module', 'Module2']], 'add'), injectOf({ op: 'add', name: 'Module2' })],
    [planOf([['module', 'Module1']], 'remove'), injectOf({ op: 'remove' })]
  ];
  for (const [plan, recipe] of cases) {
    const res = await executeFile(await openWorkbook(bytes, 'x.xlsm'), plan, { now: NOW, recipe });
    assert.ok(res.bytes === null, plan.actions[0].op);
    assert.equal(res.rows[0].reason_code, 'vba.signature', plan.actions[0].op);
  }
});

test('T-VBA-SIG-5: confirmed add and remove also remove the signature, and say so', async () => {
  const bytes = await signedWithAll();
  const cases = [
    [planOf([['module', 'Module2']], 'add'), injectOf({ op: 'add', name: 'Module2' })],
    [planOf([['module', 'Module1']], 'remove'), injectOf({ op: 'remove' })]
  ];
  for (const [plan, recipe] of cases) {
    const res = await executeFile(await openWorkbook(bytes, 'x.xlsm'), plan, { now: NOW, recipe, acknowledgeSignature: true });
    assert.equal(res.rows[0].verdict, 'changed', plan.actions[0].op);
    assert.equal(res.rows[0].signature_removed, true, plan.actions[0].op);
    assert.equal((await openWorkbook(res.bytes, 'out.xlsm')).vba.signed, false, plan.actions[0].op);
  }
});

test('T-VBA-SIG-6: a query change in a signed workbook keeps the project and every signature part byte for byte, and does not say the signature was removed', async () => {
  const bytes = await signedWithAll();
  const wb = await openWorkbook(bytes, 'x.xlsm');
  const name = wb.queries[0].name;
  const plan = planOf([['query', name]], 'replace');
  const recipe = injectOf({ target: 'query', name, text: 'let Source = 1 in Source' });
  for (const acknowledgeSignature of [false, true]) {
    const res = await executeFile(await openWorkbook(bytes, 'x.xlsm'), plan, { now: NOW, recipe, acknowledgeSignature });
    assert.equal(res.rows[0].verdict, 'changed', `ack ${acknowledgeSignature}`);
    assert.equal(res.rows[0].signature_removed, false, `ack ${acknowledgeSignature}`);
    const before = new Package(readZip(bytes));
    const after = new Package(readZip(res.bytes));
    for (const part of ['xl/vbaProject.bin', ...VARIANTS.map((v) => v.part), 'xl/_rels/vbaProject.bin.rels']) assert.ok(same(await after.bytes(part), await before.bytes(part)), part);
    assert.equal((await openWorkbook(res.bytes, 'out.xlsm')).vba.signed, true);
  }
});

const withSignatureBytes = async (data) => {
  const pkg = new Package(readZip(generated('mixed.xlsm')));
  pkg.set('xl/vbaProjectSignature.bin', data);
  return pkg.write();
};

test('T-VBA-SIG-7: a signature part with no bytes at all still counts as signed, asks, and is removed on confirmation', async () => {
  const bytes = await withSignatureBytes(new Uint8Array(0));
  const plan = planOf([['module', 'Module1']], 'replace');
  const refused = await executeFile(await openWorkbook(bytes, 'x.xlsm'), plan, { now: NOW, recipe: injectOf({}) });
  assert.ok(refused.bytes === null);
  assert.equal(refused.rows[0].reason_code, 'vba.signature');
  const done = await executeFile(await openWorkbook(bytes, 'x.xlsm'), plan, { now: NOW, recipe: injectOf({}), acknowledgeSignature: true });
  assert.equal(done.rows[0].signature_removed, true);
  assert.ok(!partNames(done.bytes).includes('xl/vbaProjectSignature.bin'));
  assert.equal((await openWorkbook(done.bytes, 'out.xlsm')).vba.signed, false);
});

test('T-VBA-SIG-8: replacing a module of a signed workbook with the text it already has changes nothing, asks nothing and writes nothing', async () => {
  const wb = await openWorkbook(await withSignatureBytes(Uint8Array.of(1, 2, 3, 4)), 'x.xlsm');
  const current = wb.vba.project.modules.find((m) => m.name === 'Module1').model.visible;
  for (const acknowledgeSignature of [false, true]) {
    const res = await executeFile(await openWorkbook(await withSignatureBytes(Uint8Array.of(1, 2, 3, 4)), 'x.xlsm'), planOf([['module', 'Module1']], 'replace'), { now: NOW, recipe: injectOf({ text: current }), acknowledgeSignature });
    assert.equal(res.rows[0].verdict, 'unchanged', `ack ${acknowledgeSignature}`);
    assert.equal(res.rows[0].signature_removed, false, `ack ${acknowledgeSignature}`);
    assert.ok(res.bytes === null, `ack ${acknowledgeSignature}`);
  }
});

test('T-VBA-SIG-9: a signature that is already invalid, bytes that are no signature on a project edited since, still asks and is still removed', async () => {
  const signed = generated('signed.xlsm');
  const before = await openWorkbook(signed, 'signed.xlsm');
  assert.equal(before.vba.signed, true);
  const plan = planOf([['module', 'Module1']], 'replace');
  const asked = await executeFile(await openWorkbook(signed, 'signed.xlsm'), plan, { now: NOW, recipe: injectOf({}) });
  assert.equal(asked.rows[0].reason_code, 'vba.signature');
  assert.ok(asked.bytes === null);
  const done = await executeFile(await openWorkbook(signed, 'signed.xlsm'), plan, { now: NOW, recipe: injectOf({}), acknowledgeSignature: true });
  assert.equal(done.rows[0].signature_removed, true);
  assert.equal((await openWorkbook(done.bytes, 'out.xlsm')).vba.signed, false);
  assert.ok(!partNames(done.bytes).some((n) => /vbaProjectSignature/i.test(n)));
});

const havePython = spawnSync('python3', ['-c', 'import olefile, oletools.olevba, openpyxl']).status === 0;
const haveSoffice = spawnSync('soffice', ['--version']).status === 0;

test('oracle: a workbook that lost its signatures is a valid package for zipfile, openpyxl, olevba and LibreOffice', { skip: !havePython, timeout: 200000 }, async () => {
  const bytes = await signedWithAll();
  const text = 'Sub Replaced()\r\n    MsgBox "quoin-signature-oracle"\r\nEnd Sub\r\n';
  const res = await executeFile(await openWorkbook(bytes, 'x.xlsm'), planOf([['module', 'Module1']], 'replace'), { now: NOW, recipe: injectOf({ text }), acknowledgeSignature: true });
  assert.equal(res.rows[0].verdict, 'changed');
  const dir = mkdtempSync(join(tmpdir(), 'quoin-sig-'));
  const file = join(dir, 'unsigned.xlsm');
  writeFileSync(file, res.bytes);
  const script = `
import sys, zipfile, openpyxl
from oletools.olevba import VBA_Parser
z = zipfile.ZipFile(sys.argv[1])
assert z.testzip() is None
print('SIG', [n for n in z.namelist() if 'vbaProjectSignature' in n])
print('CT', 'vbaProjectSignature' in z.read('[Content_Types].xml').decode())
wb = openpyxl.load_workbook(sys.argv[1], keep_vba=True)
print('SHEETS', len(wb.sheetnames))
vp = VBA_Parser(sys.argv[1])
print('MACROS', any('quoin-signature-oracle' in code for (_f, _s, _n, code) in vp.extract_macros()))
`;
  const r = spawnSync('python3', ['-c', script, file], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^SIG \[\]$/m);
  assert.match(r.stdout, /^CT False$/m);
  assert.match(r.stdout, /^SHEETS \d+$/m);
  assert.match(r.stdout, /^MACROS True$/m);
  if (haveSoffice) {
    const outDir = join(dir, 'lo-out');
    const lo = spawnSync('soffice', ['--headless', `-env:UserInstallation=file://${dir}/profile`, '--convert-to', 'csv', '--outdir', outDir, file], { encoding: 'utf8', timeout: 150000 });
    assert.equal(lo.status, 0, lo.stderr);
    const csv = readdirSync(outDir).find((f) => f.endsWith('.csv'));
    assert.ok(csv);
    assert.ok(readFileSync(join(outDir, csv), 'utf8').length > 0);
  }
});
