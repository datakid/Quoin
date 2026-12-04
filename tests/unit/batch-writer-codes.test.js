import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readZip } from '../../src/core/zip-read.js';
import { Package } from '../../src/core/opc.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { readVbaProject } from '../../src/core/vba/vba-project.js';
import { writeCfb } from '../../src/core/vba/cfb-write.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { sha256Text } from '../../src/batch/index/hash.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { ERRORS, reasonWords } from '../../src/ui/strings.js';
import { fixture, generated, root } from './helpers.js';

const NOW = '2026-11-14T10:00:00.000Z';
const ALIGN_M = 'let\n    Source = 2\nin\n    Source';
const mixed = generated('mixed.xlsm');
const plain = fixture('plain_table.xlsx');
const macro = fixture('xw_macro01.xlsm');
const signed = generated('signed.xlsm');

const encryptField = (data, seed = 0x4B) => {
  const body = [...Array((seed & 6) >> 1).fill(0), data.length & 255, (data.length >> 8) & 255, 0, 0, ...data];
  const out = [seed, seed ^ 2, seed ^ 0x5A];
  let unencrypted1 = 0x5A;
  let encrypted1 = out[2];
  let encrypted2 = out[1];
  for (const b of body) {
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
  const rootNode = cloneNode(readVbaProject(wb.vba.bytes).cfb.root);
  const node = rootNode.children.find((c) => c.name === 'PROJECT');
  node.data = Uint8Array.from(Buffer.from(Buffer.from(node.data).toString('latin1').replace(/CMG="[^"]*"/, `CMG="${encryptField([4, 0, 0, 0])}"`), 'latin1'));
  const pkg = new Package(readZip(bytes));
  pkg.set('xl/vbaProject.bin', writeCfb(rootNode));
  return pkg.write();
}

async function withPart(bytes, part, change) {
  const pkg = new Package(readZip(bytes));
  pkg.set(part, change(new Uint8Array(await pkg.bytes(part))));
  return pkg.write();
}

const flipBin = (at, x) => (bytes) => withPart(bytes, 'xl/vbaProject.bin', (b) => {
  const c = b.slice();
  c[at] ^= x;
  return c;
});

const DAMAGED_MASHUP = Uint8Array.from(Buffer.from('<?xml version="1.0" encoding="utf-16"?><DataMashup xmlns="http://schemas.microsoft.com/DataMashup">***</DataMashup>', 'utf16le'));

const injectRaw = (over) => ({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, inject: { target: 'query', op: 'replace', match: 'name', name: 'RawInput', newName: null, source: 'inline', text: 'let Source = 1 in Source', refreshOnLoad: false, ...over } });
const unit = { fileId: 'f1', kind: 'workbook', name: 'x', index: 1 };
const planOf = (actions) => ({ fileId: 'f1', source: 'rule', units: [unit], actions: actions.map(([type, name, op]) => ({ unit, op, target: { type, name }, compute: null, output: null, replaces: null })), skipped: null });

async function rows(bytes, actions, raw, { tamper, alignText, shouldStop, acknowledgeSignature } = {}) {
  const wb = await openWorkbook(bytes, 'x.xlsm');
  if (tamper) tamper(wb);
  const recipe = parseRecipe(JSON.stringify(raw)).recipe;
  return executeFile(wb, planOf(actions), { now: NOW, recipe, alignText, shouldStop, acknowledgeSignature });
}

const first = async (...args) => {
  const res = await rows(...args);
  const row = res.rows.find((r) => r.reason_code) || res.rows[0];
  return { code: row.reason_code, verdict: row.verdict, res };
};

const addQuery = async (bytes, name, text) => (await rows(bytes, [['query', name, 'add']], injectRaw({ op: 'add', name, text }))).bytes;
const moduleRow = (bytes, name, op, text = 'Option Explicit\r\n') => first(bytes, [['module', name, op]], injectRaw({ target: 'module', op, name, text, newName: op === 'rename' ? 'Module9' : null }));
const queryRow = (bytes, name, op, over = {}) => first(bytes, [['query', name, op]], injectRaw({ op, name, ...over }));

const withText = (text) => moduleRow(mixed, 'Module1', 'replace', text);

async function moduleError(at, x) {
  const bytes = await flipBin(at, x)(mixed);
  const wb = await openWorkbook(bytes, 'x.xlsm');
  const bad = wb.vba.project.modules.find((m) => m.error);
  assert.ok(bad, `flip ${at}: a module reads with an error`);
  return { bytes, name: bad.name, raw: bad.error };
}

export const REACHED = {
  'skip.notApplicable': async () => ({ ...(await moduleRow(plain, 'Module1', 'replace')), verdict: 'skipped' }),
  'pq.none': () => queryRow(macro, 'AddedQuery', 'add'),
  'pq.format': async () => queryRow(await withPart(mixed, 'customXml/item1.xml', () => DAMAGED_MASHUP), 'AddedQuery', 'add'),
  'refused.name': () => queryRow(mixed, ' AddedQuery', 'add'),
  'refused.exists': () => queryRow(mixed, 'RawInput', 'add'),
  'refused.duplicate': async () => {
    const res = await rows(mixed, [['module', 'Module1', 'replace'], ['module', 'Module1', 'replace']], injectRaw({ target: 'module', op: 'replace', name: 'Module1', text: 'Option Explicit\r\n' }));
    return { code: res.rows[1].reason_code, verdict: res.rows[1].verdict, res };
  },
  'refused.moduleKind': () => moduleRow(mixed, 'ThisWorkbook', 'remove'),
  'refused.noMacros': () => moduleRow(plain, 'Module2', 'add'),
  'refused.unsupported': () => moduleRow(mixed, 'Module1', 'rename'),
  'refused.loaded': () => queryRow(mixed, 'RawInput', 'remove'),
  'refused.renameLoaded': () => queryRow(mixed, 'RawInput', 'rename', { newName: 'RawInput2' }),
  'refused.usedBy': async () => {
    const withDependent = await addQuery(await addQuery(mixed, 'Base', 'let Source = 1 in Source'), 'Dependent', 'let Source = Base in Source');
    return queryRow(withDependent, 'Base', 'remove');
  },
  'refused.referenced': async () => {
    const withDependent = await addQuery(await addQuery(mixed, 'Base', 'let Source = 1 in Source'), 'Dependent', 'let Source = Base in Source');
    return queryRow(withDependent, 'Base', 'rename', { newName: 'Base2' });
  },
  'vba.signature': () => moduleRow(signed, 'Module1', 'replace'),
  'vba.locked': async () => moduleRow(await lockedCopy(mixed), 'Module1', 'replace'),
  'vba.unreadable': async () => {
    const { bytes, name } = await moduleError(1280, 1);
    return moduleRow(bytes, name, 'replace');
  },
  'cfb.header': async () => moduleRow(await flipBin(0, 1)(mixed), 'Module1', 'replace'),
  'cfb.range': async () => moduleRow(await flipBin(44, 1)(mixed), 'Module1', 'replace'),
  'cfb.chain': async () => moduleRow(await flipBin(48, 1)(mixed), 'Module1', 'replace'),
  'cfb.short': async () => moduleRow(await flipBin(524, 1)(mixed), 'Module1', 'replace'),
  'cfb.loop': async () => moduleRow(await flipBin(528, 1)(mixed), 'Module1', 'replace'),
  'cfb.root': async () => moduleRow(await flipBin(1090, 1)(mixed), 'Module1', 'replace'),
  'cfb.type': async () => moduleRow(await flipBin(1100, 1)(mixed), 'Module1', 'replace'),
  'limit.cfb': async () => moduleRow(await flipBin(46, 85)(mixed), 'Module1', 'replace'),
  'vba.dir': async () => moduleRow(await flipBin(1152, 1)(mixed), 'Module1', 'replace'),
  'vba.encoding': () => withText('Sub A()\r\n    x = "\u65e5"\r\nEnd Sub\r\n'),
  'vba.nul': () => withText('Sub A()\r\n    x = "\u0000"\r\nEnd Sub\r\n'),
  'vba.surrogate': () => withText('Sub A()\r\n    x = "\ud800"\r\nEnd Sub\r\n'),
  'vba.lineLength': () => withText(`Sub A()\r\n    x = "${'a'.repeat(1100)}"\r\nEnd Sub\r\n`),
  'vba.attribute': () => withText('Sub A()\r\nEnd Sub\r\nAttribute VB_Name = "Other"\r\n'),
  'vba.tooLarge': () => first(mixed, [['module', 'Module1', 'replaceText']], { recipe: 'replace', v: 1, replace: { in: ['vba'], find: 'l', with: `${'x'.repeat(100)}\r\n`.repeat(9000), kind: 'text', matchCase: true } }),
  'vba.write': async () => {
    const { bytes, name } = await moduleError(1280, 1);
    const other = (await openWorkbook(bytes, 'x.xlsm')).vba.project.modules.find((m) => m.name !== name && !m.error).name;
    return moduleRow(bytes, other, 'replace');
  },
  'm.parse': () => queryRow(mixed, 'RawInput', 'replace', { text: 'let Source = in Source' }),
  'm.timeout': async () => ({ ...(await first(mixed, [['query', 'RawInput', 'replace']], injectRaw({}), { shouldStop: () => true })) }),
  'm.depth': async () => {
    const original = String.prototype.matchAll;
    String.prototype.matchAll = function matchAll() {
      return { [Symbol.iterator]() { return this; }, next() { throw Object.assign(new Error('too much recursion'), { name: 'InternalError' }); } };
    };
    try {
      return await first(mixed, [['query', 'RawInput', 'replaceText']], { recipe: 'replace', v: 1, replace: { in: ['m'], find: '(a+)+$', with: 'X', kind: 'regex', matchCase: true } });
    } finally {
      String.prototype.matchAll = original;
    }
  },
  'align.sourceChanged': async () => first(mixed, [['query', 'RawInput', 'align']], { recipe: 'align', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, align: { target: 'query', name: 'RawInput', hash: await sha256Text(ALIGN_M) } }, { alignText: 'let Source = 3 in Source' }),
  'write.selfcheck': () => queryRow(mixed, 'FinalTable', 'replace', { text: 'let Source = 1 in Source' }).then(async () => first(mixed, [['query', 'FinalTable', 'replace']], injectRaw({ name: 'FinalTable' }), { tamper: (wb) => { const raw = wb.queries.find((q) => q.name === 'RawInput'); raw.original = `${raw.original}\n// tampered after open`; } }))
};

const EXPECTED_VERDICT = {
  'skip.notApplicable': 'skipped', 'm.timeout': 'failed', 'm.parse': 'failed', 'm.depth': 'failed', 'align.sourceChanged': 'failed', 'write.selfcheck': 'not-released'
};

let reachedOnce = null;
const reachedAll = () => {
  reachedOnce ||= (async () => {
    const out = {};
    for (const [code, scenario] of Object.entries(REACHED)) {
      try {
        out[code] = await scenario();
      } catch (e) {
        throw new Error(`${code}: ${e.message}`);
      }
    }
    return out;
  })();
  return reachedOnce;
};

test('codes 1: every reason code the writer can put in a report row is reached by a real input, with its verdict', async () => {
  const all = await reachedAll();
  for (const [code, got] of Object.entries(all)) {
    assert.equal(got.code, code, `${code}: reached`);
    assert.equal(got.verdict, EXPECTED_VERDICT[code] || 'refused', `${code}: verdict`);
  }
});

const WAITING_FOR_WORDS = ['vba.nul', 'vba.surrogate', 'vba.lineLength', 'vba.attribute', 'vba.tooLarge', 'm.parse'];

const wordsOf = (code, got) => {
  const row = got.res.rows.find((r) => r.reason_code === code);
  return reasonWords({ verdict: row.verdict, reason_code: row.reason_code, reason: row.reason });
};

test('codes 2: the words shown for each of those rows are not the code and have nothing left to fill in', async () => {
  const all = await reachedAll();
  const bad = [];
  for (const [code, got] of Object.entries(all)) {
    if (WAITING_FOR_WORDS.includes(code)) continue;
    const words = wordsOf(code, got);
    if (!(words.length > 12 && words !== code && !/[{}]/.test(words))) bad.push(`${code}: ${JSON.stringify(words)}`);
  }
  assert.deepEqual(bad, []);
});

test('codes 2b: the words for a macro text that cannot be saved and for a query that is not valid M are filled in', { todo: 'src/ui/row-words.js, src/ui/strings.js and src/batch/execute/index.js: the exact change is in MESSAGES-writer.md, W8 requests 1 and 2' }, async () => {
  const all = await reachedAll();
  const bad = [];
  for (const code of WAITING_FOR_WORDS) {
    const words = wordsOf(code, all[code]);
    if (!(words.length > 12 && words !== code && !/[{}]/.test(words))) bad.push(`${code}: ${JSON.stringify(words)}`);
  }
  assert.deepEqual(bad, []);
});

const CODE_SOURCES = ['src/batch/execute/changes.js', 'src/batch/execute/replace.js', 'src/batch/execute/index.js', 'src/batch/execute/run-file.js', 'src/core/save.js', 'src/core/pq/members.js', 'src/core/pq/writeback.js', 'src/core/pq/datamashup.js', 'src/core/vba/cfb-read.js', 'src/core/vba/cfb-write.js', 'src/core/vba/vba-project.js', 'src/core/vba/validate.js', 'src/core/vba/writeback.js', 'src/core/vba/ovba-decompress.js', 'src/core/vba/codepages.js'];
const LITERAL = /'((?:refused|vba|pq|m|check|ovba|cfb|limit|write|align|skip)\.[A-Za-z0-9]+)'/g;

export const MASKED = {
  'pq.length': 'pq.format', 'pq.metadata': 'pq.format', 'pq.package': 'pq.format', 'pq.section': 'pq.format', 'pq.trailing': 'pq.format', 'pq.version': 'pq.format', 'pq.countMismatch': 'pq.format',
  'ovba.chunk': 'vba.unreadable', 'ovba.offset': 'vba.unreadable', 'ovba.signature': 'vba.unreadable', 'vba.stream': 'vba.unreadable', 'vba.offset': 'vba.unreadable', 'vba.module': 'vba.unreadable',
  'check.part': 'write.selfcheck', 'check.query': 'write.selfcheck', 'check.vba': 'write.selfcheck'
};

export const ANOMALY = {
  'vba.projectStream': 'recorded as an anomaly of the project and compared by the self-check; it is never a row',
  'vba.moduleCount': 'recorded as an anomaly of the project and compared by the self-check; it is never a row'
};

export const GUARD = {
  'vba.unknown': 'a macro edit that names a module the project does not hold; the planner only names modules it found',
  'pq.unknown': 'a query edit that names a query the workbook does not hold; the planner only names queries it found',
  'vba.compress': 'the compressor read its own output back and it differed; no input reaches it',
  'cfb.write': 'the compound file writer was given a tree it cannot write; no input reaches it',
  'vba.codepage': 'an unsupported code page makes the project not writable, which is shown as vba.write'
};

test('codes 3: every reason code in the writer sources is either reached by an input, masked by a code that is, or named as one that no input reaches', () => {
  const found = new Set();
  for (const file of CODE_SOURCES) for (const m of readFileSync(join(root, file), 'utf8').matchAll(LITERAL)) found.add(m[1]);
  const unaccounted = [...found].filter((c) => !(c in REACHED) && !(c in MASKED) && !(c in ANOMALY) && !(c in GUARD)).sort();
  assert.deepEqual(unaccounted, []);
  for (const [code, into] of Object.entries(MASKED)) assert.ok(into in REACHED, `${code} is shown as ${into}`);
  for (const code of Object.keys(GUARD)) assert.ok(ERRORS[code], `${code}: even a code no input reaches has words`);
});

const modulesOf = async (bytes) => (await openWorkbook(bytes, 'x.xlsm')).vba.project.modules;

test('codes 4: a macro module that cannot be read is always vba.unreadable in a row, whatever the parser called it', async () => {
  const flips = [[1280, 1, 'vba.stream'], [1400, 1, 'ovba.chunk'], [3358, 1, 'ovba.offset'], [3355, 1, 'ovba.signature'], [11312, 85, 'vba.offset']];
  for (const [at, x, raw] of flips) {
    const bad = await moduleError(at, x);
    assert.equal(bad.raw, raw, `flip ${at}`);
    const got = await moduleRow(bad.bytes, bad.name, 'replace');
    assert.deepEqual([got.verdict, got.code], ['refused', 'vba.unreadable'], raw);
    const replaceCode = await first(bad.bytes, [['module', bad.name, 'replaceText']], { recipe: 'replace', v: 1, replace: { in: ['vba'], find: 'Sub', with: 'Sub', kind: 'text', matchCase: true } });
    assert.deepEqual([replaceCode.verdict, replaceCode.code], ['refused', 'vba.unreadable'], `${raw} in replace code`);
  }
});

test('codes 4: query data that cannot be read is always pq.format in a row, whatever the parser called it', async () => {
  const pkg = new Package(readZip(mixed));
  const part = new Uint8Array(await pkg.bytes('customXml/item1.xml'));
  const seen = new Map();
  const note = async (label, data) => {
    const bytes = await withPart(mixed, 'customXml/item1.xml', () => data);
    let wb;
    try {
      wb = await openWorkbook(bytes, 'x.xlsm');
    } catch {
      return;
    }
    if (!wb.mashup || !wb.mashup.error) return;
    if (!seen.has(wb.mashup.error)) seen.set(wb.mashup.error, { label, bytes });
  };
  for (let at = 0; at < part.length; at += 7) {
    const c = part.slice();
    c[at] ^= 0x01;
    await note(`flip ${at}`, c);
  }
  for (let cut = 0; cut < part.length; cut += 211) await note(`cut ${cut}`, part.slice(0, cut));
  assert.ok(seen.size >= 3, `distinct parser errors seen: ${[...seen.keys()].join(', ')}`);
  for (const [raw, { bytes, label }] of seen) {
    const got = await queryRow(bytes, 'AddedQuery', 'add');
    assert.deepEqual([got.verdict, got.code], ['refused', 'pq.format'], `${raw} (${label})`);
    const named = await first(bytes, [['query', 'RawInput', 'remove']], injectRaw({ op: 'remove', name: 'RawInput' }));
    assert.deepEqual([named.verdict, named.code], ['refused', 'pq.format'], `${raw} (${label}) remove`);
  }
});
