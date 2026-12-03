import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openWorkbook } from '../../src/core/workbook.js';
import { readVbaProject } from '../../src/core/vba/vba-project.js';
import { writeVbaProject } from '../../src/core/vba/writeback.js';
import { writeCfb } from '../../src/core/vba/cfb-write.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { withVbaProject } from '../fixtures/generators/build.js';
import { generated } from './helpers.js';

const NOW = '2026-11-14T10:00:00.000Z';

function encryptField(data, seed = 0x4B) {
  const version = 2;
  const projKey = 0x5A;
  const ignored = (seed & 6) >> 1;
  const plain = [...Array(ignored).fill(0), data.length & 255, (data.length >> 8) & 255, 0, 0, ...data];
  const out = [seed, seed ^ version, seed ^ projKey];
  let unencrypted1 = projKey;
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
}

const word = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
const cloneNode = (n) => ({ ...n, children: n.children ? n.children.map(cloneNode) : undefined });
const PASSWORD_HASH = Array.from({ length: 25 }, (_, i) => (i * 37 + 11) & 255);

function lockedBin(bin, { cmg, dpb = encryptField(PASSWORD_HASH) }) {
  const project = readVbaProject(bin);
  const root = cloneNode(project.cfb.root);
  const node = root.children.find((c) => c.name === 'PROJECT');
  const text = Buffer.from(node.data).toString('latin1')
    .replace(/CMG="[^"]*"/, `CMG="${cmg}"`)
    .replace(/DPB="[^"]*"/, `DPB="${dpb}"`);
  node.data = Uint8Array.from(Buffer.from(text, 'latin1'));
  return writeCfb(root);
}

const base = generated('mixed.xlsm');
const openBase = () => openWorkbook(base, 'mixed.xlsm');
const lockedBytes = async (state) => {
  const wb = await openBase();
  return withVbaProject(base, lockedBin(wb.vba.bytes, { cmg: encryptField(word(state)) }));
};
const openLocked = async (state = 4) => openWorkbook(await lockedBytes(state), 'locked.xlsm');

const unit = { fileId: 'f0001', kind: 'workbook', name: 'locked', index: 1 };
const planOf = (targets, op) => ({ fileId: 'f0001', source: 'rule', units: [unit], actions: targets.map(([type, name]) => ({ unit, op, target: { type, name }, compute: null, output: null, replaces: null })), skipped: null });
const injectOf = (over) => ({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, inject: { target: 'module', op: 'replace', match: 'name', name: 'Module1', newName: null, source: 'inline', text: 'Option Explicit', refreshOnLoad: true, ...over } });
const replaceOf = (over) => ({ recipe: 'replace', v: 1, replace: { in: ['m', 'vba'], find: 'hello', with: 'hellX', kind: 'text', matchCase: true, ...over } });
const same = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;

test('T-VBA-LOCK-1: a project locked for viewing or with a password reads fully and is not writable', async () => {
  const open = await openBase();
  for (const state of [1, 4, 5, 7]) {
    const wb = await openLocked(state);
    const p = wb.vba.project;
    assert.equal(p.protection.known, true, `state ${state}`);
    assert.equal(p.protection.state, state);
    assert.equal(p.locked, true, `state ${state}`);
    assert.equal(p.writable, false, `state ${state}`);
    assert.deepEqual(p.anomalies, [], `state ${state}`);
    assert.deepEqual(p.modules.map((m) => m.text), open.vba.project.modules.map((m) => m.text), `state ${state}`);
  }
});

test('T-VBA-LOCK-2: the same project with state 0 and a password field present is not locked', async () => {
  const wb = await openLocked(0);
  assert.equal(wb.vba.project.protection.state, 0);
  assert.equal(wb.vba.project.locked, false);
  assert.equal(wb.vba.project.writable, true);
  assert.ok(wb.vba.project.projectInfo.dpb);
});

test('T-VBA-LOCK-3: a protection state with any other bit set is refused too, because the host holds something Quoin cannot see', async () => {
  for (const state of [2, 8, 0x100, 0x80000000]) {
    const wb = await openLocked(state);
    assert.equal(wb.vba.project.protection.state, state, `state ${state}`);
    assert.equal(wb.vba.project.locked, true, `state ${state}`);
    assert.equal(wb.vba.project.writable, false, `state ${state}`);
  }
});

test('T-VBA-LOCK-4: a protection field that cannot be decoded, even an empty one, is locked', async () => {
  const wb = await openBase();
  for (const cmg of ['ZZ', '0102', '', '4B02']) {
    const p = readVbaProject(lockedBin(wb.vba.bytes, { cmg }));
    assert.equal(p.protection.known, false, `cmg ${JSON.stringify(cmg)}`);
    assert.equal(p.locked, true, `cmg ${JSON.stringify(cmg)}`);
    assert.equal(p.writable, false, `cmg ${JSON.stringify(cmg)}`);
  }
});

test('T-VBA-LOCK-5: the writer refuses a locked project on its own, however it is called', async () => {
  const wb = await openLocked(4);
  assert.throws(() => writeVbaProject(wb.vba.project, new Map([['Module1', 'Option Explicit']])), (e) => e.code === 'vba.write');
  assert.throws(() => writeVbaProject(wb.vba.project, new Map(), { add: new Map([['Module2', 'Option Explicit']]) }), (e) => e.code === 'vba.write');
  assert.throws(() => writeVbaProject(wb.vba.project, new Map(), { remove: new Set(['Module1']) }), (e) => e.code === 'vba.write');
});

test('T-VBA-LOCK-6: the index of a locked workbook says present, locked and not writable', async () => {
  const bytes = await lockedBytes(4);
  const ix = await indexWorkbook(bytes, { name: 'locked.xlsm', relPath: 'locked.xlsm', size: bytes.length, mtime: 0 });
  assert.deepEqual(ix.vba, { present: true, signed: false, locked: true, writable: false });
});

test('T-VBA-LOCK-7: module replace, add and remove on a locked project are refused with vba.locked and write nothing', async () => {
  const cases = [
    [planOf([['module', 'Module1']], 'replace'), injectOf({})],
    [planOf([['module', 'Module2']], 'add'), injectOf({ op: 'add', name: 'Module2' })],
    [planOf([['module', 'Module1']], 'remove'), injectOf({ op: 'remove' })]
  ];
  for (const [plan, recipe] of cases) {
    const res = await executeFile(await openLocked(4), plan, { now: NOW, recipe });
    assert.ok(res.bytes === null, plan.actions[0].op);
    assert.equal(res.rows[0].verdict, 'refused', plan.actions[0].op);
    assert.equal(res.rows[0].reason_code, 'vba.locked', plan.actions[0].op);
  }
});

test('T-VBA-LOCK-8: replace in code changes the query, refuses the macro, and the locked project comes out byte for byte as it went in', async () => {
  const bytes = await lockedBytes(4);
  const wb = await openWorkbook(bytes, 'locked.xlsm');
  wb.queries[0].original = `${wb.queries[0].original}\n// hello again`;
  const plan = planOf([['query', wb.queries[0].name], ['module', 'Module1']], 'replaceText');
  const res = await executeFile(wb, plan, { now: NOW, recipe: replaceOf({}) });
  assert.deepEqual(res.rows.map((r) => [r.verdict, r.reason_code || '']), [['changed', ''], ['refused', 'vba.locked']]);
  const after = await openWorkbook(res.bytes, 'out.xlsm');
  assert.ok(after.queries[0].original.includes('hellX'));
  assert.ok(same(after.vba.bytes, wb.vba.bytes));
  assert.equal(after.vba.project.protection.state, 4);
  assert.equal(after.vba.project.modules.find((m) => m.name === 'Module1').model.visible, wb.vba.project.modules.find((m) => m.name === 'Module1').model.visible);
});

test('T-VBA-LOCK-9: replacing a query in a locked workbook works and leaves the whole project alone', async () => {
  const wb = await openLocked(4);
  const name = wb.queries[0].name;
  const res = await executeFile(wb, planOf([['query', name]], 'replace'), { now: NOW, recipe: injectOf({ target: 'query', name, text: 'let Source = 1 in Source' }) });
  assert.equal(res.rows[0].verdict, 'changed');
  const after = await openWorkbook(res.bytes, 'out.xlsm');
  assert.ok(same(after.vba.bytes, wb.vba.bytes));
  assert.equal(after.vba.project.locked, true);
});

test('T-VBA-LOCK-10: a signed and locked workbook is refused as locked, never as unsigned-to-confirm, so confirming cannot get past it', async () => {
  const signed = generated('signed.xlsm');
  const wb0 = await openWorkbook(signed, 'signed.xlsm');
  const bytes = await withVbaProject(signed, lockedBin(wb0.vba.bytes, { cmg: encryptField(word(4)) }));
  assert.equal((await openWorkbook(bytes, 'x.xlsm')).vba.signed, true);
  const cases = [
    [planOf([['module', 'Module1']], 'replace'), injectOf({})],
    [planOf([['module', 'Module2']], 'add'), injectOf({ op: 'add', name: 'Module2' })],
    [planOf([['module', 'Module1']], 'remove'), injectOf({ op: 'remove' })]
  ];
  for (const acknowledgeSignature of [false, true]) {
    for (const [plan, recipe] of cases) {
      const res = await executeFile(await openWorkbook(bytes, 'x.xlsm'), plan, { now: NOW, recipe, acknowledgeSignature });
      assert.ok(res.bytes === null, `${plan.actions[0].op} ${acknowledgeSignature}`);
      assert.equal(res.rows[0].reason_code, 'vba.locked', `${plan.actions[0].op} ${acknowledgeSignature}`);
    }
  }
});

const havePython = spawnSync('python3', ['-c', 'import olefile, oletools.olevba']).status === 0;

test('oracle: olefile and olevba read a locked project as it is, and an independent decryption of CMG and DPB gives back what was written', { skip: !havePython }, async () => {
  const wb = await openBase();
  const file = join(mkdtempSync(join(tmpdir(), 'quoin-locked-')), 'locked.bin');
  writeFileSync(file, lockedBin(wb.vba.bytes, { cmg: encryptField(word(4)) }));
  const script = `
import sys, re, olefile
from oletools.olevba import VBA_Parser
def decrypt(hexstr):
    b = bytes.fromhex(hexstr)
    seed, version_enc, proj_key_enc = b[0], b[1], b[2]
    assert version_enc ^ seed == 2
    proj_key = proj_key_enc ^ seed
    ignored = (seed & 6) >> 1
    unenc1, enc1, enc2 = proj_key, proj_key_enc, version_enc
    out = bytearray()
    for enc in b[3:]:
        dec = enc ^ ((enc2 + unenc1) & 255)
        enc2, enc1, unenc1 = enc1, enc, dec
        out.append(dec)
    body = out[ignored:]
    length = int.from_bytes(body[:4], 'little')
    return bytes(body[4:4 + length])
o = olefile.OleFileIO(sys.argv[1])
text = o.openstream('PROJECT').read().decode('latin1')
cmg = decrypt(re.search(r'CMG="([^"]*)"', text).group(1))
dpb = decrypt(re.search(r'DPB="([^"]*)"', text).group(1))
print('CMG', int.from_bytes(cmg, 'little'))
print('DPB', dpb.hex())
vp = VBA_Parser(sys.argv[1])
for (_f, _s, name, code) in vp.extract_macros():
    print('MOD', name, code.replace(chr(13), '').replace(chr(10), '|'))
`;
  const r = spawnSync('python3', ['-c', script, file], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const lines = r.stdout.trim().split('\n');
  assert.equal(lines.find((l) => l.startsWith('CMG ')), 'CMG 4');
  assert.equal(lines.find((l) => l.startsWith('DPB ')), `DPB ${Buffer.from(PASSWORD_HASH).toString('hex')}`);
  const open = await openBase();
  for (const m of open.vba.project.modules) {
    const first = m.model.visible.split('\n').find((l) => l.trim());
    if (first) assert.ok(lines.some((l) => new RegExp(`^MOD ${m.name}\\b`).test(l) && l.includes(first.trim())), m.name);
  }
});
