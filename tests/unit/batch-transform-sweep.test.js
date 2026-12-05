import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openWorkbook } from '../../src/core/workbook.js';
import { readZip } from '../../src/core/zip-read.js';
import { readUsedGrid, parseRange } from '../../src/core/cells.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { failedResult, zipClock } from '../../src/batch/execute/collect.js';
import { combineOutputs } from '../../src/batch/execute/combine.js';
import { splitSheetOutput } from '../../src/batch/execute/changes.js';
import { sha256Bytes } from '../../src/batch/index/hash.js';
import { reportRows } from '../../src/app/outputs.js';
import { S } from '../../src/ui/strings.js';

const NOW = '2026-11-14T10:00:00.000Z';
const SRC = 'Excel.CurrentWorkbook(){[Name="{unit.name}"]}[Content]';
const OFFICE = /\.(xlsx|xlsm|xltx|xltm|xlsb|xls)$/i;

const fixtures = ['workbooks', 'external'].flatMap((dir) => fs.readdirSync(new URL(`../fixtures/${dir}/`, import.meta.url)).filter((f) => OFFICE.test(f)).sort().map((f) => ({ name: f, bytes: new Uint8Array(fs.readFileSync(new URL(`../fixtures/${dir}/${f}`, import.meta.url))) })));

const recipeOf = (m, scope, output) => parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope, query: { source: 'inline', m }, output })).recipe;
const SHEETS = { type: 'sheets', match: 'all' };
const escaped = (name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const columnNames = (n) => Array.from({ length: n }, (_, i) => `Column${i + 1}`);

const RECIPES = {
  identity: { make: (_f, output) => recipeOf(SRC, SHEETS, output), shape: (rows) => rows, header: (n) => columnNames(n) },
  filter: { make: (_f, output) => recipeOf(`Table.FirstN(${SRC}, 2)`, SHEETS, output), shape: (rows) => rows.slice(0, 2), header: (n) => columnNames(n) },
  rename: { make: (_f, output) => recipeOf(`let t = ${SRC} in Table.RenameColumns(t, {{Table.ColumnNames(t){0}, "Renamed"}})`, SHEETS, output), shape: (rows) => rows, header: (n) => ['Renamed', ...columnNames(n).slice(1)] },
  addcolumn: { make: (_f, output) => recipeOf(`Table.AddColumn(${SRC}, "Added", each 1)`, SHEETS, output), shape: (rows) => rows, header: (n) => [...columnNames(n), 'Added'], extra: 'n:1' },
  tables: { make: (_f, output) => recipeOf(SRC, { type: 'tables', match: 'all' }, output), shape: (rows) => rows, tables: true },
  namedsheet: { make: (f, output) => recipeOf(SRC, { type: 'sheets', match: 'pattern', pattern: `^${escaped(f.firstSheet || 'none')}$`, patternKind: 'regex' }, output), shape: (rows) => rows, header: (n) => columnNames(n) }
};

const cellText = (c) => (c ? `${c.t}:${c.v}` : 'blank');
const trimmed = (rows) => {
  const out = rows.slice();
  while (out.length && out[out.length - 1].every((c) => !c)) out.pop();
  return out;
};

const seen = new Map();
const note = (code) => seen.set(code, (seen.get(code) || 0) + 1);

async function runFixture(file, recipe) {
  const meta = { id: 'f0001', name: file.name, relPath: file.name, size: file.bytes.length };
  const ix = await indexWorkbook(file.bytes, meta);
  const plan = resolvePlan(recipe, [ix], { now: NOW });
  const results = new Map();
  let wb = null;
  for (const fp of plan.files) {
    if (fp.skipped) continue;
    try {
      wb = await openWorkbook(file.bytes, file.name);
    } catch (e) {
      results.set(fp.fileId, failedResult(meta, fp, e, { runId: 'r1' }));
      continue;
    }
    results.set(fp.fileId, await executeFile(wb, fp, { now: NOW, recipe, meta: ix, runId: 'r1' }));
  }
  const rows = reportRows(plan, [ix], results, 'r1');
  return { file, meta, ix, plan, results, rows, wb, fp: plan.files[0] };
}

async function sourceRegion(ctx, unit, tables) {
  if (!tables) return await readUsedGrid(ctx.wb, unit);
  const t = ctx.ix.tables.find((x) => x.name === unit);
  const range = parseRange(t.ref);
  const grid = await readUsedGrid(ctx.wb, t.sheet);
  return grid.slice(range.r1, range.r2 + 1).map((r) => r.slice(range.c1, range.c2 + 1));
}

function cleanWords(row, tag) {
  const w = row.reason;
  assert.ok(typeof w === 'string' && w.length > 0, `${tag}: no words`);
  assert.equal(/[{}]/.test(w) || /\[object/.test(w) || /undefined|NaN/.test(w), false, `${tag}: ${w}`);
  assert.notEqual(w, S.readFailed, `${tag}: generic words`);
  assert.equal(w.includes(row.reason_code), false, `${tag}: the code name in the words`);
}

async function checkWords(label, ctx, recipeName) {
  const { file } = ctx;
  for (const row of ctx.rows.filter((r) => ['refused', 'skipped', 'failed'].includes(r.verdict))) {
    const tag = `${label} ${row.unit || '(file)'} ${row.verdict} ${row.reason_code}`;
    cleanWords(row, tag);
    note(row.reason_code);
    if (row.reason_code === 'file.encrypted') {
      assert.equal(file.bytes[0], 0xd0, `${tag}: not an Office compound file`);
      assert.match(row.reason, /encrypted/, tag);
    } else if (row.reason_code === 'file.unsupportedExtension') {
      assert.match(file.name, /\.(xlsb|xls)$/i, tag);
      assert.match(row.reason, /\.xlsx/, tag);
    } else if (row.reason_code === 'unit.nameCollision') {
      const names = new Set([...ctx.ix.tables.map((t) => t.name), ...ctx.ix.queries.map((q) => q.name)].map((n) => n.toLowerCase()));
      assert.ok(names.has(row.unit.toLowerCase()), `${tag}: no table or query has that name`);
      assert.ok(row.reason.includes(row.unit), tag);
    } else if (row.reason_code === 'skip.noMatchingUnit') {
      assert.equal(ctx.ix.tables.length, 0, `${tag}: the file has tables`);
      assert.equal(recipeName, 'tables', tag);
      assert.match(row.reason, /No sheet or table in this file matches the scope/, tag);
    } else if (row.reason_code === 'unit.error') {
      assert.equal(recipeName, 'rename', tag);
      assert.equal((await readUsedGrid(ctx.wb, row.unit)).length, 0, `${tag}: the sheet is not empty`);
      assert.equal(row.reason, "There weren't enough elements in the enumeration to complete the operation.", tag);
    } else {
      assert.fail(`${tag}: a result nobody has classified: ${row.reason}`);
    }
  }
}

function checkUnitsHaveRows(label, ctx, recipeName) {
  const { fp, rows, ix, file } = ctx;
  if (fp.skipped) {
    assert.equal(rows.length, 1, `${label}: one row for a skipped file`);
    return;
  }
  const visible = ix.sheets.filter((s) => s.state === 'visible' && s.type === 'worksheet');
  const visibleNames = new Set(visible.map((s) => s.name));
  const wanted = recipeName === 'tables' ? ix.tables.filter((t) => visibleNames.has(t.sheet)).map((t) => t.name) : recipeName === 'namedsheet' ? visible.filter((s) => s.name === file.firstSheet).map((s) => s.name) : visible.map((s) => s.name);
  const planned = fp.units.map((u) => u.name).sort();
  assert.deepEqual(planned, wanted.slice().sort(), `${label}: the plan names the units the index shows`);
  assert.deepEqual(rows.map((r) => r.unit).sort(), planned, `${label}: a verdict row for every unit`);
}

async function checkGrid(label, ctx, recipeName, row, got) {
  const spec = RECIPES[recipeName];
  const src = await sourceRegion(ctx, row.unit, spec.tables);
  const width = Math.max(0, ...src.map((r) => r.length));
  const data = spec.tables ? src.slice(1) : src;
  const wantHeader = spec.tables ? src[0].map(cellText) : spec.header(width).map((n) => `s:${n}`);
  if (!wantHeader.length) {
    assert.equal(got.length, 0, `${label} ${row.unit}: a unit with no columns gives an empty result`);
    return;
  }
  const wantRows = trimmed(spec.shape(data));
  assert.deepEqual(got[0].map(cellText), wantHeader, `${label} ${row.unit}: header`);
  assert.equal(got.length, 1 + wantRows.length, `${label} ${row.unit}: row count`);
  wantRows.forEach((srcRow, r) => {
    for (let c = 0; c < width; c++) assert.equal(cellText(got[r + 1][c]), cellText(srcRow[c]), `${label} ${row.unit}: r${r} c${c}`);
    if (spec.extra) assert.equal(cellText(got[r + 1][width]), spec.extra, `${label} ${row.unit}: added column r${r}`);
  });
}

const declaredFour = ['[Content_Types].xml', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml'];

function children(xml, tag) {
  const m = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(xml);
  if (!m) return [];
  const out = [];
  const re = /<(\/?)([A-Za-z:][\w:.-]*)(?:\s[^>]*?)?(\/?)>/g;
  let depth = 0;
  let start = -1;
  let x;
  while ((x = re.exec(m[1]))) {
    if (x[1]) {
      depth -= 1;
      if (depth === 0) out.push(m[1].slice(start, re.lastIndex));
    } else if (x[3]) {
      if (depth === 0) out.push(x[0]);
    } else {
      if (depth === 0) start = x.index;
      depth += 1;
    }
  }
  return out;
}

async function partsOf(bytes) {
  const out = new Map();
  for (const e of readZip(bytes).entries) out.set(e.name, await e.read());
  return out;
}

async function checkAppendOnly(label, sourceBytes, outputBytes) {
  const a = await partsOf(sourceBytes);
  const b = await partsOf(outputBytes);
  const text = (m, k) => new TextDecoder().decode(m.get(k));
  for (const k of a.keys()) {
    assert.ok(b.has(k), `${label}: part ${k} is gone`);
    if (!declaredFour.includes(k)) assert.deepEqual(b.get(k), a.get(k), `${label}: part ${k} changed`);
  }
  for (const k of b.keys()) if (!a.has(k)) assert.match(k, /^xl\/worksheets\/sheet\d+\.xml$/, `${label}: part ${k} is new`);
  const lists = { 'xl/styles.xml': ['cellXfs', 'fonts', 'fills', 'borders', 'numFmts', 'cellStyleXfs', 'cellStyles', 'dxfs'], 'xl/workbook.xml': ['sheets', 'definedNames'], 'xl/_rels/workbook.xml.rels': ['Relationships'], '[Content_Types].xml': ['Types'] };
  for (const [k, tags] of Object.entries(lists)) {
    for (const tag of tags) {
      const before = children(text(a, k), tag);
      const after = children(text(b, k), tag);
      assert.deepEqual(after.slice(0, before.length), before, `${label}: ${k} ${tag} is not appended to`);
    }
  }
  const noSheets = (x) => x.replace(/<sheets>[\s\S]*?<\/sheets>/, '<sheets/>');
  assert.equal(noSheets(text(b, 'xl/workbook.xml')), noSheets(text(a, 'xl/workbook.xml')), `${label}: workbook.xml differs outside <sheets>`);
}

const MODES = {
  newFile: { mode: 'newFile' },
  newSheet: { mode: 'newSheet', name: 'T{unit.index}' }
};

async function sweep(modeName) {
  for (const f of fixtures) f.firstSheet = (await indexWorkbook(f.bytes, { id: 'f0001', name: f.name, relPath: f.name, size: f.bytes.length })).sheets[0]?.name;
  let runs = 0;
  let changed = 0;
  for (const f of fixtures) {
    for (const [name, spec] of Object.entries(RECIPES)) {
      const label = `${f.name} / ${name} / ${modeName}`;
      const ctx = await runFixture(f, spec.make(f, MODES[modeName]));
      runs += 1;
      checkUnitsHaveRows(label, ctx, name);
      await checkWords(label, ctx, name);
      const done = ctx.rows.filter((r) => r.verdict === 'changed');
      for (const row of done) {
        assert.equal(row.verified, true, `${label} ${row.unit}: changed but not verified`);
        assert.match(row.new_hash, /^[0-9a-f]{64}$/, `${label} ${row.unit}: no new_hash`);
      }
      if (ctx.fp.skipped || !done.length) continue;
      const res = ctx.results.get(ctx.fp.fileId);
      if (modeName === 'newFile') {
        assert.equal(res.outputs.length, done.length, `${label}: outputs and changed rows differ`);
        for (let i = 0; i < done.length; i++) {
          assert.equal(await sha256Bytes(res.outputs[i].bytes), done[i].new_hash, `${label} ${done[i].unit}: hash`);
          const back = await openWorkbook(res.outputs[i].bytes, 'out.xlsx');
          assert.deepEqual(back.sheets.map((s) => s.name), ['Result'], `${label} ${done[i].unit}: declared sheets`);
          await checkGrid(label, ctx, name, done[i], await readUsedGrid(back, 'Result'));
          changed += 1;
        }
      } else {
        assert.equal(res.outputs.length, 1, `${label}: one edited copy`);
        const bytes = res.outputs[0].bytes;
        assert.equal(await sha256Bytes(bytes), done[0].new_hash, `${label}: hash`);
        const back = await openWorkbook(bytes, 'out.xlsx');
        const added = done.map((r) => splitSheetOutput(r.output).sheet);
        assert.deepEqual(back.sheets.map((s) => s.name), [...ctx.wb.sheets.map((s) => s.name), ...added], `${label}: declared sheets`);
        await checkAppendOnly(label, f.bytes, bytes);
        for (let i = 0; i < done.length; i++) {
          await checkGrid(label, ctx, name, done[i], await readUsedGrid(back, added[i]));
          changed += 1;
        }
      }
    }
  }
  return { runs, changed };
}

test('S12: every fixture through six recipes with one new file per unit, reopened and checked against the source', async () => {
  const { runs, changed } = await sweep('newFile');
  assert.equal(runs, fixtures.length * 6);
  assert.ok(changed >= 90, `only ${changed} results were checked`);
});

test('S12: every fixture through six recipes as new sheets in an edited copy, which differs from the source only by appended parts', async () => {
  const { runs, changed } = await sweep('newSheet');
  assert.equal(runs, fixtures.length * 6);
  assert.ok(changed >= 90, `only ${changed} results were checked`);
});

test('S12: all fixtures combined into one workbook per recipe, reopened with the sheet each row names', async () => {
  for (const f of fixtures) f.firstSheet = (await indexWorkbook(f.bytes, { id: 'f0001', name: f.name, relPath: f.name, size: f.bytes.length })).sheets[0]?.name;
  for (const [name, spec] of Object.entries(RECIPES)) {
    const ctxs = [];
    for (const f of fixtures) ctxs.push(await runFixture(f, spec.make(f, { mode: 'combined', name: '{unit.name}' })));
    const withParts = ctxs.filter((c) => !c.fp.skipped && c.results.get(c.fp.fileId).sheetParts && c.results.get(c.fp.fileId).sheetParts.length);
    const made = await combineOutputs(withParts.map((c) => ({ rows: c.results.get(c.fp.fileId).rows, sheetParts: c.results.get(c.fp.fileId).sheetParts })), { now: zipClock(NOW) });
    assert.ok(made.bytes, `${name}: no combined workbook`);
    assert.equal(await sha256Bytes(made.bytes), made.sha256, name);
    const back = await openWorkbook(made.bytes, 'Combined.xlsx');
    assert.deepEqual(back.sheets.map((s) => s.name), made.sheetNames, `${name}: declared sheets`);
    assert.equal(new Set(made.sheetNames.map((n) => n.toLowerCase())).size, made.sheetNames.length, `${name}: sheet names are unique`);
    made.results.forEach((result, i) => {
      const ctx = withParts[i];
      for (const row of result.rows.filter((r) => r.verdict === 'changed')) {
        assert.equal(row.verified, true, `${name} ${ctx.file.name} ${row.unit}`);
        assert.equal(row.new_hash, made.sha256, `${name} ${ctx.file.name} ${row.unit}: new_hash`);
        assert.ok(made.sheetNames.includes(splitSheetOutput(row.output).sheet), `${name} ${ctx.file.name} ${row.unit}: ${row.output}`);
      }
    });
    const changedRows = made.results.flatMap((r) => r.rows).filter((r) => r.verdict === 'changed').length;
    assert.equal(made.sheetNames.length, changedRows, `${name}: a sheet for every changed unit`);
    for (const c of ctxs) {
      checkUnitsHaveRows(`${c.file.name} / ${name} / combined`, c, name);
      await checkWords(`${c.file.name} / ${name} / combined`, c, name);
    }
  }
});

test('S12: the kinds of result seen across the sweep are the five that were classified', () => {
  assert.deepEqual([...seen.keys()].sort(), ['file.encrypted', 'file.unsupportedExtension', 'skip.noMatchingUnit', 'unit.error', 'unit.nameCollision']);
});
