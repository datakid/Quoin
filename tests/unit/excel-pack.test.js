import test from 'node:test';
import assert from 'node:assert/strict';
import { Package } from '../../src/core/opc.js';
import { readZip } from '../../src/core/zip-read.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { sha256Bytes } from '../../src/batch/index/hash.js';
import { makePack } from '../../scripts/make-excel-pack.mjs';
import { startPlanRun } from '../../src/app/plan-run.js';
import { buildPlanOutput } from '../../src/app/outputs.js';
import { SetSession } from '../../src/app/set-session.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { runFilePlan } from '../../src/batch/execute/run-file.js';
import { appliedMessage } from '../../src/batch/protocol.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { fixture } from './helpers.js';

let pack;
const built = async () => {
  if (!pack) {
    const made = await makePack();
    const zip = new Package(readZip(made.bytes));
    const files = new Map();
    for (const name of zip.names()) files.set(name, await zip.bytes(name));
    pack = { made, files };
  }
  return pack;
};

test('the pack has a checklist first and an input and an output folder for every case', async () => {
  const { made, files } = await built();
  assert.equal(made.cases, 24);
  assert.equal(files.has('CHECKLIST.md'), true);
  const folders = new Set([...files.keys()].filter((n) => n.startsWith('cases/')).map((n) => n.split('/')[1]));
  assert.equal(folders.size, 24);
  for (const f of folders) {
    assert.ok([...files.keys()].some((n) => n.startsWith(`cases/${f}/input/`)), f);
    const manual = [...files.keys()].some((n) => n.startsWith(`cases/${f}/recipe/`)) && ![...files.keys()].some((n) => n.startsWith(`cases/${f}/output/`));
    assert.ok(manual ? f.endsWith('-module-locked-project') : [...files.keys()].some((n) => n.startsWith(`cases/${f}/output/`)), f);
  }
});

test('every output opens with Quoin and appears in the checklist with its SHA-256', async () => {
  const { files } = await built();
  const list = new TextDecoder().decode(files.get('CHECKLIST.md'));
  const outputs = [...files.keys()].filter((n) => n.includes('/output/'));
  assert.equal(outputs.length, 29);
  for (const name of outputs) {
    const wb = await openWorkbook(files.get(name), name.split('/').pop());
    assert.ok(wb.sheets.length > 0, name);
    assert.ok(list.includes(`${await sha256Bytes(files.get(name))}  ${name}`), name);
  }
});

test('the checklist lists every case, marks nothing as verified, and tells the person how to report', async () => {
  const { files } = await built();
  const list = new TextDecoder().decode(files.get('CHECKLIST.md'));
  assert.equal((list.match(/^## \d\d /gm) || []).length, 24);
  assert.equal((list.match(/^- \[ \] pass$/gm) || []).length, 24);
  assert.equal((list.match(/^- \[ \] fail\./gm) || []).length, 24);
  assert.equal(/\[x\]/i.test(list), false);
  assert.match(list, /Nothing here is marked verified until you say so\./);
  assert.match(list, /repair or recovery message on opening is a fail/);
});

test('making the pack twice gives the same bytes', async () => {
  const { made } = await built();
  const again = await makePack();
  assert.equal(await sha256Bytes(again.bytes), await sha256Bytes(made.bytes));
});

test('the new-file outputs in the pack are byte for byte what the app writes for the same set and time', async () => {
  const { files } = await built();
  const bytes = fixture('pq_simple.xlsx');
  const session = new SetSession();
  session.addFiles([{ name: 'pq_simple.xlsx', relPath: 'pq_simple.xlsx', size: bytes.length, lastModified: 1, file: new Blob([bytes]) }]);
  const f = session.list()[0];
  session.indexed(f.id, await indexWorkbook(bytes, { id: f.id, name: f.name, relPath: f.relPath, size: f.size }));
  const pool = {
    async submit({ message }) {
      const meta = { id: f.id, name: f.name, relPath: f.relPath, size: f.size };
      return { status: 'done', message: appliedMessage(f.id, await runFilePlan(bytes, meta, message.filePlan, message.options)) };
    },
    cancel() {}
  };
  const recipe = parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope: { type: 'tables', match: 'all' }, query: { source: 'inline', m: 'Excel.CurrentWorkbook(){[Name="{unit.name}"]}[Content]' }, output: { mode: 'newFile' } })).recipe;
  const now = '2026-11-23T12:00:00.000Z';
  const previewed = await startPlanRun({ session, pool, recipe, now, runId: 'p', mode: 'preview' }).promise;
  const ran = await startPlanRun({ session, pool, recipe, now, runId: 'g', mode: 'run', preview: previewed, build: (r) => buildPlanOutput(r) }).promise;
  const written = [...ran.perFile.values()].flatMap((held) => held.outputs);
  const inPack = [...files.keys()].filter((n) => n.startsWith('cases/') && n.includes('-new-file/output/'));
  assert.equal(inPack.length, 2);
  assert.equal(written.length, 2);
  for (const o of written) assert.deepEqual(Array.from(files.get(inPack.find((n) => n.endsWith(`/${o.name}`)))), Array.from(o.bytes), o.name);
});

test('the no-bindings variant of case 01 differs from output.xlsx only in the permission bindings of its query data', async () => {
  const { files } = await built();
  const a = await openWorkbook(files.get('cases/01-query-replace/output/output.xlsx'), 'a.xlsx');
  const b = await openWorkbook(files.get('cases/01-query-replace/output/output-no-bindings.xlsx'), 'b.xlsx');
  assert.ok(a.mashup.model.permissionBindings.length > 0);
  assert.equal(b.mashup.model.permissionBindings.length, 0);
  assert.deepEqual(Array.from(b.mashup.model.packageBytes), Array.from(a.mashup.model.packageBytes));
  assert.deepEqual(Array.from(b.mashup.model.raw.permissions), Array.from(a.mashup.model.raw.permissions));
  assert.deepEqual(Array.from(b.mashup.model.raw.metadata), Array.from(a.mashup.model.raw.metadata));
  const changed = [];
  for (const name of a.pkg.names ? await a.pkg.names() : []) {
    const x = await a.pkg.bytes(name);
    const y = await b.pkg.bytes(name);
    if (x.length !== y.length || x.some((v, i) => v !== y[i])) changed.push(name);
  }
  assert.deepEqual(changed, ['customXml/item1.xml']);
});


const SIXTEEN = '\u{1F34E}\u{1F350}\u{1F34A}\u{1F34B}\u{1F34C}\u{1F349}\u{1F347}\u{1F353}\u{1F348}\u{1F352}\u{1F351}\u{1F34D}\u{1F965}\u{1F95D}\u{1F345}\u{1F346}';

test('the sheet-name case gives a 16-emoji name that Quoin cuts to 15, and the sheet names fit in 31 UTF-16 units', async () => {
  const { files } = await built();
  const out = [...files.keys()].filter((n) => n.includes('-new-sheet-emoji-name/output/'));
  assert.equal(out.length, 1);
  assert.equal([...SIXTEEN].length, 16);
  assert.equal(SIXTEEN.length, 32);
  const wb = await openWorkbook(files.get(out[0]), 'emoji.xlsx');
  const input = await openWorkbook(files.get([...files.keys()].find((n) => n.includes('-new-sheet-emoji-name/input/'))), 'in.xlsx');
  const added = wb.sheets.map((s) => s.name).slice(input.sheets.length);
  assert.equal(added.length, 2);
  for (const name of added) assert.ok(name.length <= 31, name);
  assert.equal(added[0], [...SIXTEEN].slice(0, 15).join(''));
  assert.equal(added[1], `${[...SIXTEEN].slice(0, 14).join('')}-2`);
  assert.deepEqual(wb.sheets.map((s) => s.name).slice(0, input.sheets.length), input.sheets.map((s) => s.name));
});

test('the sheet-name case hands the person the 16 emoji to paste and says what to write down', async () => {
  const { files } = await built();
  const txt = [...files.keys()].find((n) => n.includes('-new-sheet-emoji-name/recipe/'));
  assert.ok(txt);
  assert.equal(new TextDecoder().decode(files.get(txt)).trim(), SIXTEEN);
  const list = new TextDecoder().decode(files.get('CHECKLIST.md'));
  const at = list.indexOf('new-sheet-emoji-name');
  assert.ok(at > 0);
  const section = list.slice(at, list.indexOf('\n## ', at) === -1 ? undefined : list.indexOf('\n## ', at));
  assert.match(section, /31/);
  assert.match(section, /Rename/);
  assert.match(section, /write down/i);
});

test('the connection case writes the added query with its connection next to the input\'s own, and both open', async () => {
  const { files } = await built();
  const name = [...files.keys()].find((n) => n.includes('-query-add-connection/output/output.xlsx'));
  assert.ok(name);
  const wb = await openWorkbook(files.get(name), 'output.xlsx');
  assert.deepEqual(wb.queries.map((q) => q.name).sort(), ['Added', 'StudentResults']);
  assert.deepEqual(wb.warnings, []);
  const text = new TextDecoder().decode(await wb.pkg.bytes('xl/connections.xml'));
  const names = [...text.matchAll(/<connection [^>]*\bname="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(names, ['Query - StudentResults', 'Query - Added']);
  const input = await openWorkbook(files.get(name.replace('/output/output.xlsx', '/input/pq_simple.xlsx')), 'pq_simple.xlsx');
  const before = new TextDecoder().decode(await input.pkg.bytes('xl/connections.xml'));
  assert.deepEqual([...before.matchAll(/<connection [^>]*\bname="([^"]+)"/g)].map((m) => m[1]), ['Query - StudentResults']);
});
