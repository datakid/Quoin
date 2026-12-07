import { test, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { openApp, dropTree, waitForSet } from './helpers.js';
import { give, previewButton, getButton, matrix, zipOf, previewState, panel, inject } from './fable-batch.js';
import { parseCsv } from '../../scripts/read-excel-results.mjs';
import { readZip } from '../../src/core/zip-read.js';
import { Package } from '../../src/core/opc.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { readVbaProject } from '../../src/core/vba/vba-project.js';
import { writeCfb } from '../../src/core/vba/cfb-write.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { fixture, generated } from '../unit/helpers.js';

const NOW = '2026-11-14T10:00:00.000Z';
const ALIGN_M = 'let\n    Source = 2\nin\n    Source';
const FOLDERS = ['east', 'west', 'north'];
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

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

async function withPart(bytes, part, change) {
  const pkg = new Package(readZip(bytes));
  pkg.set(part, change(new Uint8Array(await pkg.bytes(part))));
  return pkg.write();
}

const DAMAGED_MASHUP = Uint8Array.from(Buffer.from('<?xml version="1.0" encoding="utf-16"?><DataMashup xmlns="http://schemas.microsoft.com/DataMashup">***</DataMashup>', 'utf16le'));
const flipFirst = (b) => {
  const c = b.slice();
  c[0] ^= 0xFF;
  return c;
};

const GROUPS = [['simple', 10], ['mixed', 13], ['macro', 6], ['plain', 4], ['complex', 3], ['signed', 2], ['added', 5], ['source', 1]];

async function buildBases() {
  const mixed = generated('mixed.xlsm');
  const wb = await openWorkbook(mixed, 'mixed.xlsm');
  const plan = { fileId: 'b', source: 'rule', units: [{ fileId: 'b', kind: 'workbook', name: 'mixed', index: 1 }], actions: [] };
  plan.actions = [{ unit: plan.units[0], op: 'add', target: { type: 'query', name: 'Extra' }, compute: null, output: null, replaces: null }];
  const recipe = parseRecipe(JSON.stringify({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all' }, inject: { target: 'query', op: 'add', match: 'name', name: 'Extra', source: 'inline', text: 'let Source = 1 in Source', refreshOnLoad: false } })).recipe;
  const added = await executeFile(wb, plan, { now: NOW, recipe });
  assert.equal(added.rows[0].verdict, 'changed');
  const rawInput = wb.queries.find((q) => q.name === 'RawInput');
  const aligned = await executeFile(await openWorkbook(mixed, 'mixed.xlsm'), { ...plan, actions: [{ ...plan.actions[0], op: 'replace', target: { type: 'query', name: 'RawInput' } }] }, { now: NOW, recipe: parseRecipe(JSON.stringify({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all' }, inject: { target: 'query', op: 'replace', match: 'name', name: 'RawInput', source: 'inline', text: ALIGN_M, refreshOnLoad: false } })).recipe });
  assert.equal(aligned.rows[0].verdict, 'changed');
  assert.notEqual(rawInput.original, ALIGN_M);
  return { source: aligned.bytes, simple: fixture('pq_simple.xlsx'), mixed, macro: fixture('xw_macro01.xlsm'), plain: fixture('plain_table.xlsx'), complex: fixture('pq_vba_complex.xlsm'), signed: generated('signed.xlsm'), added: added.bytes };
}


async function buildFiles() {
  const bases = await buildBases();
  const files = [];
  const add = (group, name, bytes) => files.push({ group, name, folder: FOLDERS[files.length % FOLDERS.length], bytes });
  for (const [group, n] of GROUPS) for (let i = 0; i < n; i++) add(group, `${group}-${String(i).padStart(2, '0')}.${group === 'simple' || group === 'plain' ? 'xlsx' : 'xlsm'}`, bases[group]);
  add('truncated', 'bad-truncated.xlsx', bases.mixed.slice(0, 900));
  add('notzip', 'bad-notzip.xlsx', new TextEncoder().encode('this is not a workbook'));
  add('mashup', 'bad-mashup.xlsm', await withPart(bases.mixed, 'customXml/item1.xml', () => DAMAGED_MASHUP));
  add('vba', 'bad-vba.xlsm', await withPart(bases.mixed, 'xl/vbaProject.bin', flipFirst));
  add('locked', 'bad-locked.xlsm', await lockedCopy(bases.mixed));
  add('encrypted', 'bad-encrypted.xlsx', generated('encrypted.xlsx'));
  return files;
}

const C = ['changed', ''];
const S = ['skipped', 'skip.notApplicable'];
const FILE_REFUSED = { truncated: ['refused', 'file.notWorkbook'], notzip: ['refused', 'file.notWorkbook'], encrypted: ['refused', 'file.encrypted'] };
const EXPECTED = {
  'module replace': { source: C, simple: S, plain: S, macro: C, mixed: C, complex: S, signed: C, added: C, mashup: C, vba: ['refused', 'cfb.header'], locked: ['refused', 'vba.locked'] },
  'query remove': { added: C, source: S, simple: S, mixed: S, complex: S, signed: S, vba: S, locked: S, macro: S, plain: S, mashup: ['refused', 'pq.format'] },
  'query replace': { source: C, simple: S, mixed: C, complex: C, signed: C, added: C, vba: C, locked: C, macro: S, plain: S, mashup: ['refused', 'pq.format'] }
};
const SIGNATURE_LOSS = ['~[Content_Types].xml', '-xl/_rels/vbaProject.bin.rels', '~xl/vbaProject.bin', '-xl/vbaProjectSignature.bin'];

async function partsOf(bytes) {
  const pkg = new Package(readZip(new Uint8Array(bytes)));
  const out = new Map();
  for (const name of pkg.names()) out.set(name, sha(await pkg.bytes(name)));
  return out;
}

function diffParts(before, after) {
  const changed = [];
  for (const n of [...new Set([...before.keys(), ...after.keys()])].sort()) {
    if (!before.has(n)) changed.push(`+${n}`);
    else if (!after.has(n)) changed.push(`-${n}`);
    else if (before.get(n) !== after.get(n)) changed.push(`~${n}`);
  }
  return changed;
}

const nl = (t) => t.replace(/\r\n?/g, '\n');

async function openFifty(page, files) {
  const problems = await openApp(page);
  const children = FOLDERS.map((name) => ({ name, children: files.filter((f) => f.folder === name).map((f) => ({ name: f.name, data: Buffer.from(f.bytes).toString('base64') })) }));
  await dropTree(page, [{ name: 'books', children }]);
  await waitForSet(page);
  expect(await page.evaluate(() => window.__quoin.set.counts().ready)).toBe(47);
  return problems;
}

const expectedFor = (op, file) => FILE_REFUSED[file.group] || EXPECTED[op][file.group];
const pathOf = (f) => `books/${f.folder}/${f.name}`;

async function previewAndGet(page, recipe, confirm) {
  await give(page, recipe);
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible({ timeout: 120000 });
  const plan = await previewState(page);
  await page.waitForTimeout(1100);
  const waiting = page.waitForEvent('download', { timeout: 120000 });
  await getButton(page).click();
  if (confirm) {
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText(confirm.text);
    await dialog.getByRole('button', { name: 'Remove and get' }).click();
  }
  return { plan, entries: await zipOf(await waiting) };
}

function rowsByFile(entries) {
  const rows = parseCsv(new TextDecoder().decode(entries.get('report.csv')));
  const col = (name) => rows[0].indexOf(name);
  const by = new Map();
  for (const r of rows.slice(1)) by.set(`${r[col('folder')]}${r[col('file')]}`, [...(by.get(`${r[col('folder')]}${r[col('file')]}`) || []), { verdict: r[col('verdict')], code: r[col('reason_code')], reason: r[col('reason')], verified: r[col('verified')], signatureRemoved: r[col('signature_removed')], unit: r[col('unit')], unitIndex: Number(r[col('unit_index')]) }]);
  return by;
}

async function checkRun(op, files, plan, entries, declaredParts, expectedState, member) {
  const want = new Map(files.map((f) => [pathOf(f), expectedFor(op, f)]));
  const got = new Map();
  for (const r of plan.rows) got.set(`${r.folder}${r.file}`, [...(got.get(`${r.folder}${r.file}`) || []), [r.verdict, r.code]]);
  expect(got.size).toBe(50);
  for (const f of files) expect(got.get(pathOf(f)), `${op} ${pathOf(f)}`).toEqual([want.get(pathOf(f))]);
  const changed = files.filter((f) => want.get(pathOf(f))[0] === 'changed');
  expect([...entries.keys()].filter((k) => k !== 'report.csv').sort()).toEqual(changed.map(pathOf).sort());
  for (const [path, hash] of plan.hashes) expect(sha(entries.get(path)), path).toBe(hash);
  const report = rowsByFile(entries);
  expect(report.size).toBe(50);
  for (const f of files) {
    const rows = report.get(pathOf(f));
    expect(rows.map((r) => [r.verdict, r.code]), `${op} ${pathOf(f)} in the report`).toEqual([want.get(pathOf(f))]);
    if (rows[0].verdict === 'refused' || rows[0].verdict === 'skipped') expect(rows[0].reason.length + rows[0].code.length, `${pathOf(f)}`).toBeGreaterThan(0);
  }
  for (const f of changed) {
    const out = entries.get(pathOf(f));
    expect(diffParts(await partsOf(f.bytes), await partsOf(out)), `${op} ${pathOf(f)}`).toEqual(declaredParts(f));
    expect(report.get(pathOf(f))[0].verified, pathOf(f)).toBe('yes');
    const index = await indexWorkbook(new Uint8Array(f.bytes), { id: 'x', name: f.name, relPath: pathOf(f), size: f.bytes.length });
    const place = (member.type === 'query' ? index.queries : index.modules).map((m) => m.name).indexOf(member.name) + 1;
    expect(place, `${pathOf(f)}: ${member.name} is in the file's own list`).toBeGreaterThan(0);
    expect([report.get(pathOf(f))[0].unit, report.get(pathOf(f))[0].unitIndex], `${pathOf(f)}: report.csv names the ${member.type}`).toEqual([member.name, place]);
    const shown = plan.rows.find((r) => `${r.folder}${r.file}` === pathOf(f));
    expect(shown.unit, `${pathOf(f)}: the preview names the ${member.type}`).toBe(member.name);
    await expectedState(f, await openWorkbook(new Uint8Array(out), f.name));
  }
}

test('fable writer at fifty: a module replace over mixed queries and modules, bad files among them, previews, gets and reports exactly as the set was built', async ({ page }) => {
  test.setTimeout(240000);
  const files = await buildFiles();
  const problems = await openFifty(page, files);
  const recipe = inject({ target: 'module', op: 'replace', name: 'Module1', text: 'Option Explicit\r\n', scope: { type: 'workbook', match: 'all', excludeHidden: true } });
  const { plan, entries } = await previewAndGet(page, recipe, { text: '2 workbooks have a signed macro project.' });
  expect(plan.signedCount).toBe(2);
  await checkRun('module replace', files, plan, entries, (f) => (f.group === 'signed' ? SIGNATURE_LOSS : ['~xl/vbaProject.bin']), async (f, out) => {
    expect(out.vba.project.modules.find((m) => m.name === 'Module1').model.visible, f.name).toBe('Option Explicit\n');
    expect(out.vba.signed, f.name).toBe(false);
  }, { type: 'module', name: 'Module1' });
  expect(problems).toEqual([]);
});

test('fable writer at fifty: a query replace by pattern over the same set changes only the query part, and the queries read back as the recipe says', async ({ page }) => {
  test.setTimeout(240000);
  const files = await buildFiles();
  const problems = await openFifty(page, files);
  const recipe = inject({ target: 'query', op: 'replace', match: 'pattern', name: 'Raw*', text: 'let Source = 1 in Source', scope: { type: 'workbook', match: 'all', excludeHidden: true } });
  const { plan, entries } = await previewAndGet(page, recipe, null);
  expect(plan.signedCount).toBe(0);
  await checkRun('query replace', files, plan, entries, () => ['~customXml/item1.xml'], async (f, out) => {
    const raw = out.queries.find((q) => q.name === 'RawInput');
    expect(nl(raw.original), f.name).toBe('let Source = 1 in Source');
    expect(out.queries.filter((q) => q.name !== 'RawInput').length, f.name).toBeGreaterThan(0);
  }, { type: 'query', name: 'RawInput' });
  await expect(panel(page).locator('.recipe-notes')).toContainText('Downloaded');
  expect(problems).toEqual([]);
});

test('fable writer at fifty: removing a query Quoin added changes only those files, and a file whose query data is damaged is refused in words instead of skipped', async ({ page }) => {
  test.setTimeout(240000);
  const files = await buildFiles();
  const problems = await openFifty(page, files);
  const recipe = inject({ target: 'query', op: 'remove', name: 'Extra', scope: { type: 'workbook', match: 'all', excludeHidden: true } });
  const { plan, entries } = await previewAndGet(page, recipe, null);
  await checkRun('query remove', files, plan, entries, () => ['~customXml/item1.xml'], async (f, out) => {
    expect(out.queries.map((q) => q.name), f.name).not.toContain('Extra');
    expect(out.queries.map((q) => q.name), f.name).toContain('RawInput');
  }, { type: 'query', name: 'Extra' });
  const damaged = plan.rows.find((r) => r.file === 'bad-mashup.xlsm');
  expect(damaged.reason.length + damaged.code.length).toBeGreaterThan(0);
  expect(problems).toEqual([]);
});
