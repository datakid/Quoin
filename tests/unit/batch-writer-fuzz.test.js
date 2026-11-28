import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { sha256Bytes, sha256Text } from '../../src/batch/index/hash.js';
import { normalizeQueryText } from '../../src/core/pq/section.js';
import { replaceInText } from '../../src/batch/execute/replace.js';
import { equalBytes } from '../../src/core/bytes.js';
import { fixture } from './helpers.js';

const NOW = '2026-11-14T10:00:00.000Z';
const CASES = 300;
const FIXTURES = ['pq_simple.xlsx', 'pq_vba_complex.xlsm', 'plain_table.xlsx', 'ms_template_query.xlsx', 'xw_button07.xlsm', 'xw_macro01.xlsm', 'xw_macro02.xlsm', 'xw_macro03.xlsm', 'xw_macro04.xlsm'];
const QUERY_NAMES = ['Alpha', 'beta', 'Gamma_2', 'Delta Query', 'Epsilon (copy)', 'Zeta', 'q1', 'Eta.Sub', 'Theta', 'Iota'];
const MODULE_NAMES = ['Fz1', 'Fz2', 'Fz3', 'FuzzMod', 'Fz_4', 'Fz5'];
const unit = { fileId: 'f0001', kind: 'workbook', name: 'fuzz', index: 1 };

function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const planOf = (op, targets) => ({ fileId: 'f0001', source: 'rule', units: [unit], actions: targets.map(([type, name]) => ({ unit, op, target: { type, name }, compute: null, output: null, replaces: null })), skipped: null });
const scope = { type: 'workbook', match: 'all', excludeHidden: true };
const inject = (over) => ({ recipe: 'inject', v: 1, scope, inject: { match: 'name', newName: null, source: 'inline', refreshOnLoad: true, ...over } });
const mBody = (n) => [`let\n    n = ${n}\nin\n    n`, `let\n    Source = {1, 2, ${n}}\nin\n    Source`, `"text ${n}"`, `[ a = ${n}, b = "x" ]`][n % 4];
const vbaBody = (name, n) => `Sub ${name}_run()\n    MsgBox "fuzz ${n}"\nEnd Sub\n`;

const projectOf = (wb) => (wb.vba && wb.vba.project && wb.vba.project.writable ? wb.vba.project : null);
const queriesOf = (wb) => (wb.mashup && !wb.mashup.error ? wb.queries : []);
const entryNames = (wb) => wb.pkg.zip.entries.map((e) => e.name);
const vbaPartOf = (wb) => entryNames(wb).find((n) => /vbaProject\.bin$/.test(n));
const signaturePartsOf = (wb) => entryNames(wb).filter((n) => /vbaProjectSignature\.bin$/.test(n));
const codes = (warnings) => warnings.map((w) => `${w.code}:${w.part || ''}`).sort();
const eol = (text) => text.replace(/\r\n/g, '\n');

async function partBytes(wb) {
  const parts = new Map();
  for (const name of entryNames(wb)) parts.set(name, Buffer.from(await wb.pkg.bytes(name)));
  return parts;
}

function wordIn(text, rand) {
  const words = [...new Set(text.match(/[A-Za-z_]{4,}/g) || [])];
  return words.length ? words[Math.floor(rand() * words.length)] : null;
}

function makeStep(wb, rand, i) {
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const queries = queriesOf(wb);
  const project = projectOf(wb);
  const kinds = [];
  if (wb.mashup && !wb.mashup.error) kinds.push('q-add', 'q-add', 'q-replace', 'q-remove', 'q-rename', 'q-text', 'q-align');
  if (project) kinds.push('m-add', 'm-add', 'm-replace', 'm-remove', 'm-text', 'm-align', 'm-rename');
  if (!kinds.length) kinds.push('q-add', 'q-replace', 'm-add');
  const kind = pick(kinds);
  const acknowledgeSignature = rand() < 0.7;
  const taken = (list, name) => list.some((x) => x.name.toLowerCase() === name.toLowerCase());
  const free = (list, names) => names.filter((n) => !taken(list, n));
  const moduleList = project ? project.modules : [];
  switch (kind) {
    case 'q-add': {
      const name = rand() < 0.1 && queries.length ? pick(queries).name : pick(free(queries, QUERY_NAMES).concat(['Fresh']));
      const text = mBody(i * 7 + Math.floor(rand() * 50));
      return { kind, plan: planOf('add', [['query', name]]), recipe: inject({ target: 'query', op: 'add', name, text }), acknowledgeSignature };
    }
    case 'q-replace': {
      const name = queries.length && rand() < 0.9 ? pick(queries).name : 'NoSuchQuery';
      return { kind, plan: planOf('replace', [['query', name]]), recipe: inject({ target: 'query', op: 'replace', name, text: mBody(i * 5 + 1) }), acknowledgeSignature };
    }
    case 'q-remove': {
      const loose = queries.filter((q) => !q.connection);
      const name = loose.length && rand() < 0.6 ? pick(loose).name : queries.length ? pick(queries).name : 'NoSuchQuery';
      return { kind, plan: planOf('remove', [['query', name]]), recipe: inject({ target: 'query', op: 'remove', name }), acknowledgeSignature };
    }
    case 'q-rename': {
      const loose = queries.filter((q) => !q.connection);
      const name = loose.length && rand() < 0.6 ? pick(loose).name : queries.length ? pick(queries).name : 'NoSuchQuery';
      const to = pick(free(queries, QUERY_NAMES).concat(['Renamed']));
      return { kind, plan: planOf('rename', [['query', name]]), recipe: inject({ target: 'query', op: 'rename', name, newName: to }), acknowledgeSignature };
    }
    case 'q-text': {
      const targets = queries.length ? [pick(queries), pick(queries)].filter((q, k, all) => all.indexOf(q) === k) : [];
      const word = targets.length ? wordIn(targets[0].original, rand) : null;
      const recipe = { recipe: 'replace', v: 1, scope, replace: { in: ['m'], find: word || 'nothing', with: `${word || 'x'}Z`, kind: 'text', matchCase: true } };
      return { kind, plan: planOf('replaceText', targets.map((q) => ['query', q.name])), recipe, acknowledgeSignature };
    }
    case 'q-align': {
      const name = queries.length ? pick(queries).name : 'NoSuchQuery';
      const text = mBody(i * 3 + 2);
      return { kind, plan: planOf('align', [['query', name]]), recipe: { recipe: 'align', v: 1, scope, align: { target: 'query', name, hash: null } }, alignText: text, acknowledgeSignature };
    }
    case 'm-add': {
      const name = pick(free(moduleList, MODULE_NAMES).concat(['FuzzLast']));
      return { kind, plan: planOf('add', [['module', name]]), recipe: inject({ target: 'module', op: 'add', name, text: vbaBody(name, i) }), acknowledgeSignature };
    }
    case 'm-replace': {
      const modules = moduleList.filter((m) => m.model);
      const target = modules.length ? pick(modules) : null;
      const name = target ? target.name : 'NoSuchModule';
      return { kind, plan: planOf('replace', [['module', name]]), recipe: inject({ target: 'module', op: 'replace', name, text: `${target ? target.model.visible : 'x'}\n' fuzz ${i}` }), acknowledgeSignature };
    }
    case 'm-remove': {
      const name = moduleList.length ? pick(moduleList).name : 'NoSuchModule';
      return { kind, plan: planOf('remove', [['module', name]]), recipe: inject({ target: 'module', op: 'remove', name }), acknowledgeSignature };
    }
    case 'm-rename': {
      const name = moduleList.length ? pick(moduleList).name : 'NoSuchModule';
      return { kind, plan: planOf('rename', [['module', name]]), recipe: inject({ target: 'module', op: 'rename', name, newName: 'Renamed1' }), acknowledgeSignature };
    }
    case 'm-text': {
      const modules = moduleList.filter((m) => m.model);
      const target = modules.length ? pick(modules) : null;
      const word = target ? wordIn(target.model.visible, rand) : null;
      const recipe = { recipe: 'replace', v: 1, scope, replace: { in: ['vba'], find: word || 'nothing', with: `${word || 'x'}Z`, kind: 'text', matchCase: true } };
      return { kind, plan: planOf('replaceText', target ? [['module', target.name]] : []), recipe, acknowledgeSignature };
    }
    default: {
      const modules = moduleList.filter((m) => m.model);
      const name = modules.length ? pick(modules).name : 'NoSuchModule';
      return { kind: 'm-align', plan: planOf('align', [['module', name]]), recipe: { recipe: 'align', v: 1, scope, align: { target: 'module', name, hash: null } }, alignText: vbaBody(name, i), acknowledgeSignature };
    }
  }
}

async function runStep(wb, step) {
  if (step.alignText !== undefined) step.recipe.align.hash = await sha256Text(step.alignText);
  const options = { now: NOW, recipe: step.recipe, includeTexts: true, acknowledgeSignature: step.acknowledgeSignature, alignText: step.alignText };
  return { res: await executeFile(wb, step.plan, options), options };
}

async function checkStep(before, step, res, options, label) {
  if (!res.bytes) {
    assert.equal(res.sha256, null, label);
    assert.deepEqual(res.changes, [], label);
    assert.ok(res.rows.every((r) => r.verdict !== 'changed'), label);
    assert.ok(res.rows.every((r) => r.verified === (r.verdict === 'unchanged')), label);
    return before;
  }
  const { changes } = res;
  assert.ok(changes.length > 0, label);
  assert.equal(res.sha256, await sha256Bytes(res.bytes), label);
  assert.equal(res.rows.filter((r) => r.verdict === 'changed').length, changes.length, label);
  assert.ok(res.rows.filter((r) => r.verdict === 'changed').every((r) => r.verified === true), label);
  const after = await openWorkbook(res.bytes, 'fuzz-out.xlsx');
  assert.deepEqual(codes(after.warnings), codes(before.warnings), label);

  const a = await partBytes(before);
  const b = await partBytes(after);
  const moved = { changed: [], removed: [], added: [] };
  for (const [part, bytes] of a) {
    if (!b.has(part)) moved.removed.push(part);
    else if (!bytes.equals(b.get(part))) moved.changed.push(part);
  }
  for (const part of b.keys()) if (!a.has(part)) moved.added.push(part);
  const kinds = new Set(changes.map((c) => c.target.type));
  const mayChange = new Set();
  const mayRemove = new Set();
  if (kinds.has('query')) {
    mayChange.add(before.mashup.part);
    if (before.connections && before.connections.part) mayChange.add(before.connections.part);
  }
  if (kinds.has('module')) {
    mayChange.add(vbaPartOf(before));
    if (signaturePartsOf(before).length) {
      mayChange.add('[Content_Types].xml');
      for (const part of [...signaturePartsOf(before), `${vbaPartOf(before).replace(/[^/]+$/, '_rels/')}${vbaPartOf(before).split('/').pop()}.rels`]) mayRemove.add(part);
    }
  }
  assert.ok(moved.changed.length + moved.removed.length > 0, label);
  assert.deepEqual(moved.added, [], label);
  for (const part of moved.changed) assert.ok(mayChange.has(part), `${label}: ${part} changed without being declared`);
  for (const part of moved.removed) assert.ok(mayRemove.has(part), `${label}: ${part} removed without being declared`);

  const expectedQueries = new Map(queriesOf(before).map((q) => [q.name, q.original]));
  const project = projectOf(before);
  const expectedModules = new Map(project ? project.modules.map((m) => [m.name, m.model ? m.model.visible : null]) : []);
  const touchedModules = new Set();
  for (const c of changes) {
    const { name } = c.target;
    if (c.target.type === 'query') {
      if (c.op === 'remove') expectedQueries.delete(name);
      else if (c.op === 'rename') {
        const text = expectedQueries.get(name);
        expectedQueries.delete(name);
        expectedQueries.set(c.newName, text);
      } else expectedQueries.set(name, normalizeQueryText(c.texts.after));
    } else {
      touchedModules.add(name);
      if (c.op === 'remove') expectedModules.delete(name);
      else expectedModules.set(name, c.texts.after);
    }
  }
  assert.deepEqual(queriesOf(after).map((q) => q.name).sort(), [...expectedQueries.keys()].sort(), label);
  for (const q of queriesOf(after)) assert.equal(q.original, expectedQueries.get(q.name), `${label}: query ${q.name}`);
  if (project) {
    const written = projectOf(after) || after.vba.project;
    assert.deepEqual(written.modules.map((m) => m.name).sort(), [...expectedModules.keys()].sort(), label);
    for (const m of written.modules) {
      const was = project.modules.find((x) => x.name === m.name);
      if (touchedModules.has(m.name)) assert.equal(eol(m.model.visible).trimEnd(), eol(expectedModules.get(m.name)).trimEnd(), `${label}: module ${m.name}`);
      else assert.equal(equalBytes(m.text ? new TextEncoder().encode(m.text) : new Uint8Array(), was.text ? new TextEncoder().encode(was.text) : new Uint8Array()), true, `${label}: module ${m.name} was not targeted`);
    }
  }

  const again = await executeFile(before, step.plan, options);
  assert.ok(again.bytes && equalBytes(again.bytes, res.bytes), `${label}: the same plan gave different bytes`);
  return after;
}

for (const [k, name] of FIXTURES.entries()) {
  test(`writer fuzz: ${name}: seeded sequences of writer steps keep every invariant`, async () => {
    let steps = 0;
    let written = 0;
    for (let seed = 1; seed <= CASES; seed++) {
      if ((seed - 1) % FIXTURES.length !== k) continue;
      const rand = prng(seed * 7919 + 1);
      let wb = await openWorkbook(fixture(name), name);
      const length = 1 + Math.floor(rand() * 5);
      for (let i = 0; i < length; i++) {
        const step = makeStep(wb, rand, i + 1);
        const label = `seed ${seed} fixture ${name} step ${i + 1} ${step.kind}`;
        const { res, options } = await runStep(wb, step);
        const next = await checkStep(wb, step, res, options, label);
        steps++;
        if (next !== wb) written++;
        wb = next;
      }
    }
    assert.ok(steps > 0);
    assert.ok(written > 0 || name === 'plain_table.xlsx', `${name}: no step ever wrote a file`);
  });
}
