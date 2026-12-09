import test from 'node:test';
import assert from 'node:assert/strict';
import { readZip } from '../../src/core/zip-read.js';
import { Package } from '../../src/core/opc.js';
import { parseXml } from '../../src/core/xml.js';
import { base64Decode, base64Encode, concat } from '../../src/core/bytes.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { readVbaProject } from '../../src/core/vba/vba-project.js';
import { writeCfb } from '../../src/core/vba/cfb-write.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { sha256Text } from '../../src/batch/index/hash.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { runFilePlan } from '../../src/batch/execute/run-file.js';
import { reasonWords } from '../../src/ui/strings.js';
import { fixture, generated } from './helpers.js';

const NOW = '2026-11-14T10:00:00.000Z';
const ALIGN_M = 'let\n    Source = 2\nin\n    Source';
const DAMAGED_MASHUP = Uint8Array.from(Buffer.from('<?xml version="1.0" encoding="utf-16"?><DataMashup xmlns="http://schemas.microsoft.com/DataMashup">***</DataMashup>', 'utf16le'));
const flipFirst = (b) => {
  const c = b.slice();
  c[0] ^= 0xFF;
  return c;
};

const encryptField = (data, seed = 0x4B) => {
  const plain = [...Array((seed & 6) >> 1).fill(0), data.length & 255, (data.length >> 8) & 255, 0, 0, ...data];
  const out = [seed, seed ^ 2, seed ^ 0x5A];
  let unencrypted1 = 0x5A;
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
};
const cloneNode = (n) => ({ ...n, children: n.children ? n.children.map(cloneNode) : undefined });

async function lockedCopy(bytes) {
  const wb = await openWorkbook(bytes, 'x.xlsm');
  const root = cloneNode(readVbaProject(wb.vba.bytes).cfb.root);
  const node = root.children.find((c) => c.name === 'PROJECT');
  node.data = Uint8Array.from(Buffer.from(Buffer.from(node.data).toString('latin1').replace(/CMG="[^"]*"/, `CMG="${encryptField([4, 0, 0, 0])}"`), 'latin1'));
  const pkg = new Package(readZip(bytes));
  pkg.set('xl/vbaProject.bin', writeCfb(root));
  return pkg.write();
}

async function trailingBytes(bytes) {
  const pkg = new Package(readZip(bytes));
  const t = await pkg.text('customXml/item1.xml');
  const doc = parseXml(t.text);
  const dm = concat([base64Decode(doc.root.text()), new Uint8Array([9, 9])]);
  await pkg.setText('customXml/item1.xml', t.text.slice(0, doc.root.openEnd) + base64Encode(dm) + t.text.slice(doc.root.closeStart), t);
  return pkg.write();
}

async function withPart(bytes, part, change) {
  const pkg = new Package(readZip(bytes));
  pkg.set(part, change(new Uint8Array(await pkg.bytes(part))));
  return pkg.write();
}

async function buildCases() {
  const mixed = generated('mixed.xlsm');
  const queries = await withPart(mixed, 'customXml/item1.xml', () => DAMAGED_MASHUP);
  return {
    readable: mixed,
    queries,
    macros: await withPart(mixed, 'xl/vbaProject.bin', flipFirst),
    both: await withPart(queries, 'xl/vbaProject.bin', flipFirst),
    locked: await lockedCopy(mixed),
    trailing: await trailingBytes(mixed),
    noQueries: fixture('xw_macro01.xlsm'),
    noMacros: fixture('pq_simple.xlsx'),
    neither: fixture('plain_table.xlsx')
  };
}

const inject = (over) => ({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, inject: { target: 'query', op: 'replace', match: 'name', name: 'RawInput', newName: null, source: 'inline', text: 'let Source = 1 in Source', refreshOnLoad: false, ...over } });
const MODULE = { target: 'module', text: 'Option Explicit\r\n' };
const replaceIn = (kinds, find, to) => ({ recipe: 'replace', v: 1, replace: { in: kinds, find, with: to, kind: 'text', matchCase: true } });

async function recipes() {
  return {
    'query replace name': inject({}),
    'query replace pattern': inject({ match: 'pattern', name: 'Raw*' }),
    'query remove': inject({ op: 'remove', name: 'RawInput' }),
    'query rename': inject({ op: 'rename', name: 'RawInput', newName: 'Raw2' }),
    'query add': inject({ op: 'add', name: 'Extra' }),
    'module replace name': inject({ ...MODULE, name: 'Module1' }),
    'module replace pattern': inject({ ...MODULE, match: 'pattern', name: 'Mod*' }),
    'module remove': inject({ ...MODULE, op: 'remove', name: 'Module1' }),
    'module rename': inject({ ...MODULE, op: 'rename', name: 'Module1', newName: 'Module9' }),
    'module add': inject({ ...MODULE, op: 'add', name: 'Module2' }),
    'code m': replaceIn(['m'], 'Source', 'Src'),
    'code vba': replaceIn(['vba'], 'Option', 'Opt'),
    'code both': replaceIn(['m', 'vba'], 'Source', 'Src'),
    'align query': { recipe: 'align', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, align: { target: 'query', name: 'RawInput', hash: await sha256Text(ALIGN_M) } }
  };
}

const EXPECTED = {
  trailing: {
    'query replace name': 'replace/RawInput#2=refused/pq.format',
    'query replace pattern': 'replace/RawInput#2=refused/pq.format',
    'query remove': 'remove/RawInput#2=refused/pq.format',
    'query rename': 'rename/RawInput#2=refused/pq.format',
    'query add': 'add/Extra#4=refused/pq.format',
    'module replace name': 'replace/Module1#1=changed/',
    'module replace pattern': 'replace/Module1#1=changed/',
    'module remove': 'remove/Module1#1=changed/',
    'module rename': 'rename/Module1#1=refused/refused.unsupported',
    'module add': 'add/Module2#4=changed/',
    'code m': 'replaceText/fGetNamedRange#1=refused/pq.format | replaceText/RawInput#2=refused/pq.format | replaceText/FinalTable#3=refused/pq.format',
    'code vba': 'replaceText/Module1#1=unchanged/ | replaceText/ThisWorkbook#2=unchanged/ | replaceText/Sheet1#3=unchanged/',
    'code both': 'replaceText/fGetNamedRange#1=refused/pq.format | replaceText/RawInput#2=refused/pq.format | replaceText/FinalTable#3=refused/pq.format | replaceText/Module1#1=unchanged/ | replaceText/ThisWorkbook#2=unchanged/ | replaceText/Sheet1#3=unchanged/',
    'align query': 'align/RawInput#2=refused/pq.format'
  },
  locked: {
    'query replace name': 'replace/RawInput#2=changed/',
    'query replace pattern': 'replace/RawInput#2=changed/',
    'query remove': 'remove/RawInput#2=refused/refused.loaded',
    'query rename': 'rename/RawInput#2=refused/refused.renameLoaded',
    'query add': 'add/Extra#4=changed/',
    'module replace name': 'replace/Module1#1=refused/vba.locked',
    'module replace pattern': 'replace/Module1#1=refused/vba.locked',
    'module remove': 'remove/Module1#1=refused/vba.locked',
    'module rename': 'rename/Module1#1=refused/refused.unsupported',
    'module add': 'add/Module2#4=refused/vba.locked',
    'code m': 'replaceText/fGetNamedRange#1=unchanged/ | replaceText/RawInput#2=changed/ | replaceText/FinalTable#3=unchanged/',
    'code vba': 'replaceText/Module1#1=unchanged/ | replaceText/ThisWorkbook#2=unchanged/ | replaceText/Sheet1#3=unchanged/',
    'code both': 'replaceText/fGetNamedRange#1=unchanged/ | replaceText/RawInput#2=changed/ | replaceText/FinalTable#3=unchanged/ | replaceText/Module1#1=unchanged/ | replaceText/ThisWorkbook#2=unchanged/ | replaceText/Sheet1#3=unchanged/',
    'align query': 'align/RawInput#2=changed/'
  },
  readable: {
    'query replace name': 'replace/RawInput#2=changed/',
    'query replace pattern': 'replace/RawInput#2=changed/',
    'query remove': 'remove/RawInput#2=refused/refused.loaded',
    'query rename': 'rename/RawInput#2=refused/refused.renameLoaded',
    'query add': 'add/Extra#4=changed/',
    'module replace name': 'replace/Module1#1=changed/',
    'module replace pattern': 'replace/Module1#1=changed/',
    'module remove': 'remove/Module1#1=changed/',
    'module rename': 'rename/Module1#1=refused/refused.unsupported',
    'module add': 'add/Module2#4=changed/',
    'code m': 'replaceText/fGetNamedRange#1=unchanged/ | replaceText/RawInput#2=changed/ | replaceText/FinalTable#3=unchanged/',
    'code vba': 'replaceText/Module1#1=unchanged/ | replaceText/ThisWorkbook#2=unchanged/ | replaceText/Sheet1#3=unchanged/',
    'code both': 'replaceText/fGetNamedRange#1=unchanged/ | replaceText/RawInput#2=changed/ | replaceText/FinalTable#3=unchanged/ | replaceText/Module1#1=unchanged/ | replaceText/ThisWorkbook#2=unchanged/ | replaceText/Sheet1#3=unchanged/',
    'align query': 'align/RawInput#2=changed/'
  },
  queries: {
    'query replace name': 'replace/RawInput#0=refused/pq.format',
    'query replace pattern': 'replace/Raw*#0=refused/pq.format',
    'query remove': 'remove/RawInput#0=refused/pq.format',
    'query rename': 'rename/RawInput#0=refused/pq.format',
    'query add': 'add/Extra#1=refused/pq.format',
    'module replace name': 'replace/Module1#1=changed/',
    'module replace pattern': 'replace/Module1#1=changed/',
    'module remove': 'remove/Module1#1=changed/',
    'module rename': 'rename/Module1#1=refused/refused.unsupported',
    'module add': 'add/Module2#4=changed/',
    'code m': 'replaceText/(queries)#0=refused/pq.format',
    'code vba': 'replaceText/Module1#1=unchanged/ | replaceText/ThisWorkbook#2=unchanged/ | replaceText/Sheet1#3=unchanged/',
    'code both': 'replaceText/(queries)#0=refused/pq.format | replaceText/Module1#1=unchanged/ | replaceText/ThisWorkbook#2=unchanged/ | replaceText/Sheet1#3=unchanged/',
    'align query': 'align/RawInput#0=refused/pq.format'
  },
  macros: {
    'query replace name': 'replace/RawInput#2=changed/',
    'query replace pattern': 'replace/RawInput#2=changed/',
    'query remove': 'remove/RawInput#2=refused/refused.loaded',
    'query rename': 'rename/RawInput#2=refused/refused.renameLoaded',
    'query add': 'add/Extra#4=changed/',
    'module replace name': 'replace/Module1#0=refused/cfb.header',
    'module replace pattern': 'replace/Mod*#0=refused/cfb.header',
    'module remove': 'remove/Module1#0=refused/cfb.header',
    'module rename': 'rename/Module1#0=refused/refused.unsupported',
    'module add': 'add/Module2#1=refused/cfb.header',
    'code m': 'replaceText/fGetNamedRange#1=unchanged/ | replaceText/RawInput#2=changed/ | replaceText/FinalTable#3=unchanged/',
    'code vba': 'replaceText/(macros)#0=refused/cfb.header',
    'code both': 'replaceText/fGetNamedRange#1=unchanged/ | replaceText/RawInput#2=changed/ | replaceText/FinalTable#3=unchanged/ | replaceText/(macros)#0=refused/cfb.header',
    'align query': 'align/RawInput#2=changed/'
  },
  both: {
    'query replace name': 'replace/RawInput#0=refused/pq.format',
    'query replace pattern': 'replace/Raw*#0=refused/pq.format',
    'query remove': 'remove/RawInput#0=refused/pq.format',
    'query rename': 'rename/RawInput#0=refused/pq.format',
    'query add': 'add/Extra#1=refused/pq.format',
    'module replace name': 'replace/Module1#0=refused/cfb.header',
    'module replace pattern': 'replace/Mod*#0=refused/cfb.header',
    'module remove': 'remove/Module1#0=refused/cfb.header',
    'module rename': 'rename/Module1#0=refused/refused.unsupported',
    'module add': 'add/Module2#1=refused/cfb.header',
    'code m': 'replaceText/(queries)#0=refused/pq.format',
    'code vba': 'replaceText/(macros)#0=refused/cfb.header',
    'code both': 'replaceText/(queries)#0=refused/pq.format | replaceText/(macros)#0=refused/cfb.header',
    'align query': 'align/RawInput#0=refused/pq.format'
  },
  noQueries: {
    'query replace name': 'replace/RawInput#0=skipped/skip.notApplicable',
    'query replace pattern': 'none/skip.notApplicable',
    'query remove': 'remove/RawInput#0=skipped/skip.notApplicable',
    'query rename': 'rename/RawInput#0=skipped/skip.notApplicable',
    'query add': 'add/Extra#1=refused/pq.none',
    'module replace name': 'replace/Module1#1=changed/',
    'module replace pattern': 'replace/Module1#1=changed/',
    'module remove': 'remove/Module1#1=changed/',
    'module rename': 'rename/Module1#1=refused/refused.unsupported',
    'module add': 'add/Module2#4=changed/',
    'code m': 'none/skip.notApplicable',
    'code vba': 'replaceText/Module1#1=unchanged/ | replaceText/ThisWorkbook#2=unchanged/ | replaceText/Sheet1#3=unchanged/',
    'code both': 'replaceText/Module1#1=unchanged/ | replaceText/ThisWorkbook#2=unchanged/ | replaceText/Sheet1#3=unchanged/',
    'align query': 'none/skip.notApplicable'
  },
  noMacros: {
    'query replace name': 'replace/RawInput#0=skipped/skip.notApplicable',
    'query replace pattern': 'none/skip.notApplicable',
    'query remove': 'remove/RawInput#0=skipped/skip.notApplicable',
    'query rename': 'rename/RawInput#0=skipped/skip.notApplicable',
    'query add': 'add/Extra#2=changed/',
    'module replace name': 'replace/Module1#0=skipped/skip.notApplicable',
    'module replace pattern': 'none/skip.notApplicable',
    'module remove': 'remove/Module1#0=skipped/skip.notApplicable',
    'module rename': 'rename/Module1#0=refused/refused.unsupported',
    'module add': 'add/Module2#1=refused/refused.noMacros',
    'code m': 'replaceText/StudentResults#1=changed/',
    'code vba': 'none/skip.notApplicable',
    'code both': 'replaceText/StudentResults#1=changed/',
    'align query': 'none/skip.notApplicable'
  },
  neither: {
    'query replace name': 'replace/RawInput#0=skipped/skip.notApplicable',
    'query replace pattern': 'none/skip.notApplicable',
    'query remove': 'remove/RawInput#0=skipped/skip.notApplicable',
    'query rename': 'rename/RawInput#0=skipped/skip.notApplicable',
    'query add': 'add/Extra#1=refused/pq.none',
    'module replace name': 'replace/Module1#0=skipped/skip.notApplicable',
    'module replace pattern': 'none/skip.notApplicable',
    'module remove': 'remove/Module1#0=skipped/skip.notApplicable',
    'module rename': 'rename/Module1#0=refused/refused.unsupported',
    'module add': 'add/Module2#1=refused/refused.noMacros',
    'code m': 'none/skip.notApplicable',
    'code vba': 'none/skip.notApplicable',
    'code both': 'none/skip.notApplicable',
    'align query': 'none/skip.notApplicable'
  }
};

const FILE_STATE = {
  readable: { pq: null, vbaError: undefined },
  queries: { pq: 'pq.format', vbaError: undefined },
  macros: { pq: null, vbaError: 'cfb.header' },
  both: { pq: 'pq.format', vbaError: 'cfb.header' },
  locked: { pq: null, vbaError: undefined },
  trailing: { pq: 'pq.format', vbaError: undefined },
  noQueries: { pq: 'pq.none', vbaError: undefined },
  noMacros: { pq: null, vbaError: undefined },
  neither: { pq: 'pq.none', vbaError: undefined }
};

async function planAndRun(bytes, name, raw) {
  const parsed = parseRecipe(JSON.stringify(raw));
  assert.ok(parsed.ok, JSON.stringify(parsed.errors || parsed.error));
  const meta = { id: 'f1', name, relPath: name, size: bytes.length };
  const index = await indexWorkbook(bytes, meta);
  const plan = resolvePlan(parsed.recipe, [index], { now: NOW });
  const fp = plan.files[0];
  if (!fp.actions.length) return { index, plan, fp, text: `none/${fp.skipped.code}` };
  const result = await runFilePlan(bytes, index, fp, { now: NOW, recipe: parsed.recipe, runId: 'r', alignText: ALIGN_M });
  return { index, plan, fp, text: result.rows.map((r) => `${r.action}/${r.unit}#${r.unit_index}=${r.verdict}/${r.reason_code}`).join(' | '), rows: result.rows };
}

test('S15: a file whose query data or macro project cannot be read gets one refused row for that half, for every recipe that targets it, and the readable half is looked at as before', async () => {
  const cases = await buildCases();
  const all = await recipes();
  for (const [name, bytes] of Object.entries(cases)) {
    for (const [op, raw] of Object.entries(all)) {
      const got = await planAndRun(bytes, `${name}.xlsm`, raw);
      assert.equal(got.text, EXPECTED[name][op], `${name}: ${op}`);
    }
  }
});

test('S15: the state the plan reads is what the index says, and a workbook with no queries or no macros at all is never refused for the half it does not have', async () => {
  const cases = await buildCases();
  const all = await recipes();
  for (const [name, bytes] of Object.entries(cases)) {
    const { index } = await planAndRun(bytes, `${name}.xlsm`, all['code both']);
    assert.equal(index.pq.reason, FILE_STATE[name].pq, name);
    assert.equal(index.vba.error, FILE_STATE[name].vbaError, name);
  }
  for (const name of ['noQueries', 'noMacros', 'neither']) {
    for (const [op, raw] of Object.entries(all)) {
      const got = await planAndRun(cases[name], `${name}.xlsm`, raw);
      for (const code of ['pq.format', 'cfb.header', 'vba.unreadable']) assert.ok(!got.text.includes(`refused/${code}`), `${name}: ${op}`);
    }
  }
});

test('S15: a damaged half is a planned unit, so the file is counted in the plan and is not a skipped file', async () => {
  const cases = await buildCases();
  const all = await recipes();
  for (const [name, op] of [['queries', 'query replace pattern'], ['macros', 'module replace pattern'], ['both', 'code both'], ['queries', 'align query']]) {
    const { fp, plan } = await planAndRun(cases[name], `${name}.xlsm`, all[op]);
    assert.ok(!fp.skipped, `${name}: ${op}`);
    assert.ok(fp.actions.length >= 1 && fp.units.length >= 1, `${name}: ${op}`);
    assert.deepEqual([plan.summary.files, plan.summary.units], [1, fp.units.length], `${name}: ${op}`);
  }
});

test('S15: every reason a macro project can fail to read has words a person can read, and so does the query data', () => {
  const codes = ['cfb.chain', 'cfb.header', 'cfb.loop', 'cfb.range', 'cfb.root', 'cfb.short', 'cfb.type', 'limit.cfb', 'ovba.chunk', 'ovba.offset', 'ovba.signature', 'vba.dir', 'vba.unreadable', 'pq.format'];
  for (const code of codes) {
    const words = reasonWords({ verdict: 'refused', reason_code: code, reason: '' });
    assert.ok(words.length > 30 && !words.includes('{') && words !== code, code);
  }
});

