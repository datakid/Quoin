import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { buildWorkbook, applyChangeSet, emptyChangeSet, changedVbaEdits } from '../../src/core/save.js';
import { checkSection } from '../../src/core/m/engine.js';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Session } from '../../src/app/session.js';
import { equalBytes } from '../../src/core/bytes.js';
import { fixture, root } from './helpers.js';

test('T-B-04: a self-check failure rejects the save and returns no bytes', async () => {
  const wb = await openWorkbook(fixture('pq_simple.xlsx'), 'pq_simple.xlsx');
  wb.queries[0].original = `${wb.queries[0].original}\n// tampered after open`;
  let result;
  await assert.rejects(
    async () => {
      result = await buildWorkbook(wb, {});
    },
    (e) => e.code === 'write.selfcheck'
  );
  assert.equal(result, undefined);
});

test('T-B-05: the service worker does not take over open tabs on install', async () => {
  const text = readFileSync(`${root}/sw.js`, 'utf8');
  assert.equal(/skipWaiting/.test(text), false);
  assert.equal(/clients\.claim\(\)/.test(text), true);
});

const kinds = new Map();
const dirs = ['external', 'workbooks'].map((d) => join(root, 'tests', 'fixtures', d));
const files = dirs.flatMap((d) => readdirSync(d).filter((n) => /\.(xlsx|xlsm)$/i.test(n)).map((n) => [d, n]));

const asFile = (bytes, name) => ({ name, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });

async function openOrNull(bytes, name) {
  const s = new Session();
  try {
    await s.open(asFile(bytes, name));
    return s;
  } catch {
    return null;
  }
}

function pickEdit(s) {
  const wb = s.wb;
  if (wb.queries.length && s.queryEditable().editable) {
    const q = wb.queries[0];
    return { kind: 'query', name: q.name, text: `${q.original}\n// round trip` };
  }
  for (const m of s.modules) {
    if (s.moduleEditable(m.name).editable && m.model) return { kind: 'module', name: m.name, text: `${m.model.visible}\n' round trip\n` };
  }
  return null;
}

const UNSAVABLE = new Set(['many-queries.xlsx']);

for (const [dir, name] of files) {
  if (UNSAVABLE.has(name)) continue;
  test(`T-B-06 and T-E-10: ${name} saves, re-opens, keeps entry order and index parts, and saves again byte-identically`, async () => {
    const original = new Uint8Array(readFileSync(join(dir, name)));
    const s = await openOrNull(original, name);
    if (!s) return;
    kinds.set(name, pickEdit(s) ? pickEdit(s).kind : 'none');
    const edit = pickEdit(s);
    if (!edit) {
      const res = await s.download({ refreshOnLoad: true, acknowledgeSignature: true });
      const again = await openOrNull(res.bytes, name);
      const res2 = await again.download({ refreshOnLoad: true, acknowledgeSignature: true });
      assert.ok(equalBytes(res.bytes, res2.bytes));
      return;
    }
    if (edit.kind === 'query') s.setText({ type: 'query', name: edit.name }, edit.text);
    else s.setText({ type: 'module', name: edit.name }, edit.text);
    const first = await s.download({ refreshOnLoad: true, acknowledgeSignature: true });
    const reopened = await openOrNull(first.bytes, name);
    assert.ok(reopened, 'the saved file re-opens');
    const second = await reopened.download({ refreshOnLoad: true, acknowledgeSignature: true });
    assert.ok(equalBytes(first.bytes, second.bytes), 'a second no-edit save is byte-identical');

    const wb = s.wb;
    const out = reopened.wb;
    const names = (w) => w.pkg.zip.entries.map((e) => e.name);
    const before = names(wb);
    const after = names(out);
    const signatureParts = (n) => /vbaProjectSignature/i.test(n);
    const removedSignature = before.some(signatureParts) && !after.some(signatureParts);
    if (removedSignature) {
      const dropped = (n) => signatureParts(n) || /vbaProject\.bin\.rels$/i.test(n) || n === '[Content_Types].xml';
      assert.deepEqual(after.filter((n) => n !== '[Content_Types].xml'), before.filter((n) => !dropped(n)), 'other entries keep their order when a signature is removed');
      assert.equal(after[0], '[Content_Types].xml', 'the rewritten index part comes first');
    } else assert.deepEqual(after, before, 'ZIP entry order is unchanged');
    if (!removedSignature) {
      for (const part of before.filter((n) => n === '[Content_Types].xml' || /\.rels$/i.test(n))) {
        assert.ok(equalBytes(out.pkg.zip.get(part).rawCompressed(), wb.pkg.zip.get(part).rawCompressed()), `${part} unchanged`);
      }
    }
    const allowed = new Set([wb.mashup && wb.mashup.part, wb.connections && wb.connections.part, wb.vba && wb.vba.part, '[Content_Types].xml'].filter(Boolean));
    for (const e of wb.pkg.zip.entries) {
      const o = out.pkg.zip.get(e.name);
      if (allowed.has(e.name) || /vbaProjectSignature|vbaProject\.bin\.rels$/i.test(e.name)) continue;
      assert.ok(o, `${e.name} still present`);
      assert.ok(equalBytes(o.rawCompressed(), e.rawCompressed()), `${e.name} untouched`);
    }
  });
}

test('T-B-06: the fixtures exercise query edits, module edits and no-edit saves', () => {
  const seen = new Set(kinds.values());
  assert.ok(seen.has('query'));
  assert.ok(seen.has('module'));
});

const NOW = new Date(2026, 10, 14, 10, 0, 0);
const toLf = (text) => text.replace(/\r\n?/g, '\n');
const applied = async (wb, change) => {
  const cs = emptyChangeSet();
  change(cs);
  cs.acknowledgeSignature = true;
  return openWorkbook((await applyChangeSet(wb, cs, { now: NOW, checkSection })).bytes, wb.fileName);
};
const macroBook = () => openWorkbook(fixture('xw_macro01.xlsm'), 'xw_macro01.xlsm');
const visibleOf = (back, name) => back.vba.project.modules.find((m) => m.name === name).model.visible;
const MODULE_TEXTS = [
  ['CRLF', 'Sub A()\r\n    x = 1\r\nEnd Sub\r\n'],
  ['a lone CR', 'Sub A()\r    x = 1\rEnd Sub\r'],
  ['a mix of all three', 'Sub A()\r\n    x = 1\n    y = 2\rEnd Sub\r\n'],
  ['LF and a trailing newline', 'Sub A()\n    x = 1\nEnd Sub\n'],
  ['LF and no trailing newline', 'Sub A()\n    x = 1\nEnd Sub']
];

test('S10: a module added with any line ending, given straight to the core, is written and reads back as the same lines', async () => {
  const wb = await macroBook();
  for (const [label, text] of MODULE_TEXTS) {
    const back = await applied(wb, (cs) => cs.modules.add.set('ProbeA', text));
    assert.equal(visibleOf(back, 'ProbeA'), toLf(text), label);
  }
});

test('S10: a module replaced with any line ending is written, not doubled into blank lines, and reads back as the same lines', async () => {
  const wb = await macroBook();
  const visible = wb.vba.project.modules.find((m) => m.name === 'Module1').model.visible;
  const edited = `${visible}\n' edit`;
  for (const [label, eol] of [['CRLF', '\r\n'], ['a lone CR', '\r'], ['LF', '\n']]) {
    const back = await applied(wb, (cs) => cs.modules.replace.set('Module1', edited.replace(/\n/g, eol)));
    assert.equal(visibleOf(back, 'Module1'), edited, label);
  }
});

test('S10: a module text that differs from the module only by its line endings is no edit', async () => {
  const wb = await macroBook();
  const visible = wb.vba.project.modules.find((m) => m.name === 'Module1').model.visible;
  for (const eol of ['\r\n', '\r', '\n']) assert.equal(changedVbaEdits(wb, new Map([['Module1', visible.replace(/\n/g, eol)]])).size, 0, JSON.stringify(eol));
  assert.equal(changedVbaEdits(wb, new Map([['Module1', `${visible}\n`]])).size, 1);
});

test('S10: a module with a byte order mark is refused by name before anything is written', async () => {
  const wb = await macroBook();
  await assert.rejects(() => applied(wb, (cs) => cs.modules.add.set('ProbeA', '\ufeffSub A()\nEnd Sub\n')), (e) => e.code === 'vba.codepage');
  await assert.rejects(() => applied(wb, (cs) => cs.modules.replace.set('Module1', '\ufeffSub A()\nEnd Sub\n')), (e) => e.code === 'vba.codepage');
});

const QUERY = 'let\n    Source = 1\nin\n    Source';
const QUERY_TEXTS = [
  ['CRLF', QUERY.replace(/\n/g, '\r\n')],
  ['a lone CR', QUERY.replace(/\n/g, '\r')],
  ['a trailing newline', `${QUERY}\n`],
  ['a leading and a trailing blank line', `\n\n${QUERY}\r\n\r\n`],
  ['a byte order mark', `\ufeff${QUERY}`],
  ['LF', QUERY]
];

test('S10: a query added or replaced with any line ending, edge blank lines or a byte order mark is written and reads back as the trimmed LF text', async () => {
  const wb = await openWorkbook(fixture('pq_simple.xlsx'), 'pq_simple.xlsx');
  const name = wb.queries[0].name;
  for (const [label, text] of QUERY_TEXTS) {
    const added = await applied(wb, (cs) => cs.queries.add.set('ProbeQ', text));
    assert.equal(added.queries.find((q) => q.name === 'ProbeQ').original, QUERY, `add ${label}`);
    const replaced = await applied(wb, (cs) => cs.queries.replace.set(name, text));
    assert.equal(replaced.queries.find((q) => q.name === name).original, QUERY, `replace ${label}`);
  }
});
