import test from 'node:test';
import assert from 'node:assert/strict';
import { rawZip, enc } from '../fixtures/generators/hostile.js';
import { generated } from './helpers.js';
import { openWorkbook } from '../../src/core/workbook.js';
import { readZip } from '../../src/core/zip-read.js';
import { readUsedGrid, parseRange } from '../../src/core/cells.js';
import { startPlanRun } from '../../src/app/plan-run.js';
import { SetSession } from '../../src/app/set-session.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { runFilePlan } from '../../src/batch/execute/run-file.js';
import { appliedMessage } from '../../src/batch/protocol.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { splitSheetOutput } from '../../src/batch/execute/changes.js';
import { buildPlanOutput, reportRows } from '../../src/app/outputs.js';
import { sha256Bytes } from '../../src/batch/index/hash.js';
import { Package } from '../../src/core/opc.js';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { executeFile } from '../../src/batch/execute/index.js';
import { sha256Text } from '../../src/batch/index/hash.js';
import { S, errorMessage } from '../../src/ui/strings.js';

const NOW = '2026-11-14T10:00:00.000Z';
const MIXED = new Map(await Promise.all(readZip(generated('mixed.xlsm')).entries.map(async (e) => [e.name, await e.read()])));
const SRC = 'Excel.CurrentWorkbook(){[Name="{unit.name}"]}[Content]';
const GEN = Number(process.env.GEN || 200);
const ONLY = process.env.SEED ? Number(process.env.SEED) : null;

function rngOf(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const between = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

const SHEET_NAMES = ['Data', 'Sheet 2', 'Café ünï', 'Données été', 'R&D "q"', "It's fine", '📊 Q1 😀', 'ThirtyOneCharactersLongSheetNam', 'Ünï ç0dé 2', 'a b c', 'Résumé', 'Total <1>', 'Zażółć gęślą', 'Notes', '日本語 シート', 'Sheet1', 'Ledger', 'x'];
const TABLE_NAMES = ['Table1', 'Sales', 'ünï', 'Data', 'Ledger', 'T_2', 'Résumé', 'Notes', 'Costs', 'Items3', 'q'];
const WORDS = ['Name', 'Qty', 'Prix €', 'Qté', 'Name with space', 'Café', 'Total', 'Date', 'Flag', 'Note', 'Ünï', 'Ref', 'Amt', 'Cost'];
const TEXTS = ['alpha', 'beta gamma', ' leading', 'trailing ', 'x & y', '<tag>', 'He said "hi"', 'café', '😀', 'line one\nline two', 'a'.repeat(40), '0123', 'TRUE', ''];
const ERRORS = ['#DIV/0!', '#N/A', '#VALUE!', '#REF!'];
const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const colName = (i) => String.fromCharCode(65 + i);
const units = (s) => s.length;

function cellOf(rng, kind) {
  const r = rng();
  if (r < 0.08) return null;
  const k = r < 0.12 ? pick(rng, ['n', 's', 'b', 'e', 'd']) : kind;
  if (k === 'n') return { k, v: pick(rng, [0, 1, -3, 2.5, 1234567, 0.125, 42, -0.5, 100000]) };
  if (k === 's') return { k, v: pick(rng, TEXTS) };
  if (k === 'b') return { k, v: rng() < 0.5 };
  if (k === 'e') return { k, v: pick(rng, ERRORS) };
  return { k: 'd', v: between(rng, 36000, 47000) };
}

function sheetSpec(rng, withTables) {
  const tables = [];
  let top = 1;
  const nTables = withTables ? between(rng, 0, 3) : 0;
  for (let t = 0; t < nTables; t++) {
    const width = between(rng, 1, 4);
    const height = pick(rng, [1, 1, 2, 3, 5, 6]);
    const left = between(rng, 0, 2);
    const headers = [];
    while (headers.length < width) {
      const w = pick(rng, WORDS);
      if (!headers.includes(w)) headers.push(w);
    }
    const kinds = headers.map(() => pick(rng, ['n', 's', 'b', 'e', 'd']));
    const body = Array.from({ length: height - 1 }, () => kinds.map((k) => cellOf(rng, k)));
    tables.push({ top, left, width, height, headers, body });
    top += height + 1;
  }
  const free = { left: nTables ? 6 : 0, rows: [] };
  const nFree = between(rng, 0, 10);
  const width = between(rng, 1, 5);
  const kinds = Array.from({ length: width }, () => pick(rng, ['n', 's', 'b', 'e', 'd']));
  for (let r = 0; r < nFree; r++) free.rows.push(kinds.map((k) => cellOf(rng, k)));
  const merges = [];
  if (free.rows.length >= 3 && rng() < 0.4) merges.push({ r1: 1, r2: 2, c1: free.left, c2: free.left + Math.min(1, width - 1) });
  return { tables, free, merges };
}

function buildWorkbook(seed, { graft = false, clean = false } = {}) {
  const rng = rngOf(seed);
  const nSheets = between(rng, 1, 6);
  const names = [];
  while (names.length < nSheets) {
    const n = pick(rng, SHEET_NAMES);
    if (units(n) <= 31 && !names.some((x) => x.toLowerCase() === n.toLowerCase())) names.push(n);
  }
  const hidden = names.map((_, i) => i > 0 && rng() < 0.12);
  const sheets = names.map((n) => sheetSpec(rng, true));
  const strings = [];
  const sIndex = (s) => {
    let i = strings.indexOf(s);
    if (i < 0) { strings.push(s); i = strings.length - 1; }
    return i;
  };
  const tableNames = [];
  let tableId = 0;
  const parts = [];
  const sheetXmls = [];
  const sheetRels = [];
  const cellXml = (r, c, cell) => {
    if (!cell) return '';
    const ref = `${colName(c)}${r}`;
    if (cell.k === 'n') return `<c r="${ref}"><v>${cell.v}</v></c>`;
    if (cell.k === 'd') return `<c r="${ref}" s="1"><v>${cell.v}</v></c>`;
    if (cell.k === 'b') return `<c r="${ref}" t="b"><v>${cell.v ? 1 : 0}</v></c>`;
    if (cell.k === 'e') return `<c r="${ref}" t="e"><v>${cell.v}</v></c>`;
    return `<c r="${ref}" t="s"><v>${sIndex(cell.v)}</v></c>`;
  };
  sheets.forEach((sp, si) => {
    const rows = new Map();
    const put = (r, c, cell) => { if (!rows.has(r)) rows.set(r, []); if (cell) rows.get(r).push({ c, cell }); };
    const rels = [];
    const tableParts = [];
    for (const t of sp.tables) {
      let name = pick(rng, TABLE_NAMES);
      let guard = 0;
      while (tableNames.some((x) => x.toLowerCase() === name.toLowerCase()) && guard++ < 20) name = `${pick(rng, TABLE_NAMES)}${guard}`;
      tableNames.push(name);
      tableId += 1;
      t.name = name;
      t.id = tableId;
      t.headers.forEach((h, c) => put(t.top, t.left + c, { k: 's', v: h }));
      t.body.forEach((row, r) => row.forEach((cell, c) => put(t.top + 1 + r, t.left + c, cell)));
      const ref = `${colName(t.left)}${t.top}:${colName(t.left + t.width - 1)}${t.top + t.height - 1}`;
      parts.push({ name: `xl/tables/table${tableId}.xml`, data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="${tableId}" name="${xml(name)}" displayName="${xml(name)}" ref="${ref}" totalsRowShown="0"><autoFilter ref="${ref}"/><tableColumns count="${t.width}">${t.headers.map((h, i) => `<tableColumn id="${i + 1}" name="${xml(h)}"/>`).join('')}</tableColumns></table>`) });
      rels.push(`<Relationship Id="rId${rels.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table${tableId}.xml"/>`);
      tableParts.push(`<tablePart r:id="rId${rels.length}"/>`);
    }
    sp.free.rows.forEach((row, r) => row.forEach((cell, c) => put(1 + r, sp.free.left + c, cell)));
    const body = [...rows.keys()].sort((a, b) => a - b).map((r) => `<row r="${r}">${rows.get(r).sort((a, b) => a.c - b.c).map(({ c, cell }) => cellXml(r, c, cell)).join('')}</row>`).join('');
    const merges = sp.merges.length ? `<mergeCells count="${sp.merges.length}">${sp.merges.map((m) => `<mergeCell ref="${colName(m.c1)}${m.r1}:${colName(m.c2)}${m.r2}"/>`).join('')}</mergeCells>` : '';
    sheetXmls.push(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetData>${body}</sheetData>${merges}${tableParts.length ? `<tableParts count="${tableParts.length}">${tableParts.join('')}</tableParts>` : ''}</worksheet>`);
    sheetRels.push(rels);
  });
  const entries = [];
  const overrides = [];
  names.forEach((n, i) => {
    entries.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: enc(sheetXmls[i]) });
    overrides.push(`<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    if (sheetRels[i].length) entries.push({ name: `xl/worksheets/_rels/sheet${i + 1}.xml.rels`, data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheetRels[i].join('')}</Relationships>`) });
  });
  for (const p of parts) {
    entries.push(p);
    overrides.push(`<Override PartName="/${p.name}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>`);
  }
  entries.push({ name: 'xl/sharedStrings.xml', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${strings.length}" uniqueCount="${strings.length}">${strings.map((s) => `<si><t xml:space="preserve">${xml(s)}</t></si>`).join('')}</sst>`) });
  entries.push({ name: 'xl/styles.xml', data: enc('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>') });
  entries.push({ name: 'xl/workbook.xml', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${xml(n)}" sheetId="${i + 1}"${hidden[i] ? ' state="hidden"' : ''} r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`) });
  entries.push({ name: 'xl/_rels/workbook.xml.rels', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((n, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${names.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId${names.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>`) });
  entries.push({ name: '_rels/.rels', data: enc('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>') });
  if (graft) {
    for (const name of ['xl/vbaProject.bin', 'customXml/item1.xml']) entries.push({ name, data: MIXED.get(name) });
    const rels = entries.find((e) => e.name === 'xl/_rels/workbook.xml.rels');
    rels.data = enc(new TextDecoder().decode(rels.data).replace('</Relationships>', `<Relationship Id="rId${names.length + 3}" Type="http://schemas.microsoft.com/office/2006/relationships/vbaProject" Target="vbaProject.bin"/></Relationships>`));
  }
  entries.push({ name: '[Content_Types].xml', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${graft ? '<Default Extension="bin" ContentType="application/vnd.ms-office.vbaProject"/>' : ''}<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>${overrides.join('')}</Types>`) });
  let bytes = rawZip(entries);
  let damage = null;
  const d = clean ? 1 : rng();
  if (d < 0.05) { damage = 'truncated'; bytes = bytes.slice(0, Math.floor(bytes.length * 0.7)); }
  else if (d < 0.08) { damage = 'flipped'; bytes = bytes.slice(); bytes[Math.floor(bytes.length / 3)] ^= 0xff; }
  else if (d < 0.1) { damage = 'no-workbook'; bytes = rawZip(entries.filter((e) => e.name !== 'xl/workbook.xml')); }
  else if (d < 0.12) { damage = 'bad-sheet'; bytes = rawZip(entries.map((e) => (e.name === 'xl/worksheets/sheet1.xml' ? { name: e.name, data: enc('<worksheet') } : e))); }
  return { bytes, spec: { names, hidden, sheets, damage } };
}

const SHEETS = { type: 'sheets', match: 'all' };
const escaped = (name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RECIPES = [
  ['identity', (_s, output) => ({ scope: SHEETS, m: SRC, output })],
  ['filter', (_s, output) => ({ scope: SHEETS, m: `Table.FirstN(${SRC}, 2)`, output })],
  ['rename', (_s, output) => ({ scope: SHEETS, m: `let t = ${SRC} in Table.RenameColumns(t, {{Table.ColumnNames(t){0}, "Renamed"}})`, output })],
  ['addcolumn', (_s, output) => ({ scope: SHEETS, m: `Table.AddColumn(${SRC}, "Added", each 1)`, output })],
  ['tables', (_s, output) => ({ scope: { type: 'tables', match: 'all' }, m: SRC, output })],
  ['namedsheet', (spec, output) => ({ scope: { type: 'sheets', match: 'pattern', pattern: `^${escaped(spec.names[0])}$`, patternKind: 'regex' }, m: SRC, output })]
];
const MODES = [{ mode: 'newFile' }, { mode: 'newFile', name: 'same' }, { mode: 'newFile', name: '{file.name}' }, { mode: 'newSheet', name: 'T{unit.index}' }, { mode: 'newSheet', name: 'same' }, { mode: 'combined', name: '{unit.name}' }, { mode: 'combined', name: 'same' }];

async function settledSet(files, cache) {
  const s = new SetSession();
  s.addFiles(files.map((f) => ({ name: f.relPath.split('/').pop(), relPath: f.relPath, size: f.bytes.length, lastModified: 1, file: new Blob([f.bytes]) })));
  for (const f of s.list()) {
    const mine = files.find((x) => x.relPath === f.relPath);
    if (!cache.has(f.relPath)) cache.set(f.relPath, await indexWorkbook(mine.bytes, { id: f.id, name: f.name, relPath: f.relPath, size: f.size }));
    const index = cache.get(f.relPath);
    if (index.status === 'ready') s.indexed(f.id, index);
    else s.refused(f.id, index.refused.code);
  }
  return s;
}

function inProcessPool() {
  return {
    async submit({ message }) {
      const bytes = new Uint8Array(await message.fileRef.file.arrayBuffer());
      const meta = { id: message.fileRef.id, name: message.fileRef.name, relPath: message.fileRef.relPath, size: message.fileRef.size };
      const result = await runFilePlan(bytes, meta, message.filePlan, message.options);
      return { status: 'done', message: appliedMessage(meta.id, result) };
    },
    cancel() {}
  };
}

async function runOnce(files, recipe, cache, earlier) {
  const session = await settledSet(files, cache);
  const pool = inProcessPool();
  const previewed = earlier ? earlier.previewed : await startPlanRun({ mode: 'preview', now: NOW, runId: 'r1', session, pool, recipe }).promise;
  const ran = await startPlanRun({ mode: 'run', now: NOW, runId: 'r1', session, pool, recipe, preview: previewed }).promise;
  return { previewed, ran };
}

const parts = async (bytes) => {
  const out = new Map();
  for (const e of readZip(bytes).entries) out.set(e.name, await e.read());
  return out;
};

const stable = (rows) => rows.map(({ duration_ms: _ms, ...rest }) => rest);
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

function words(row, tag) {
  const w = row.reason;
  assert.ok(typeof w === 'string' && w.length > 0, `${tag}: no words`);
  assert.equal(/[{}]/.test(w) || /\[object/.test(w) || /undefined|NaN/.test(w), false, `${tag}: ${w}`);
  assert.notEqual(w, S.readFailed, `${tag}: generic words`);
  assert.equal(w.includes(row.reason_code), false, `${tag}: the code name in the words`);
}

const columnNames = (n) => Array.from({ length: n }, (_, i) => `Column${i + 1}`);
const SHAPES = {
  identity: { shape: (rows) => rows, header: (n) => columnNames(n) },
  filter: { shape: (rows) => rows.slice(0, 2), header: (n) => columnNames(n) },
  rename: { shape: (rows) => rows, header: (n) => ['Renamed', ...columnNames(n).slice(1)] },
  addcolumn: { shape: (rows) => rows, header: (n) => [...columnNames(n), 'Added'], extra: 'n:1' },
  tables: { shape: (rows) => rows, tables: true },
  namedsheet: { shape: (rows) => rows, header: (n) => columnNames(n) }
};
const cellText = (c) => (c ? (c.t === 'e' ? 'e:error' : `${c.t}:${c.v}`) : 'blank');
const trimmed = (rows) => {
  const out = rows.slice();
  while (out.length && out[out.length - 1].every((c) => !c)) out.pop();
  return out;
};

async function checkGrid(tag, recipeName, wb, ix, row, got) {
  const spec = SHAPES[recipeName];
  let src;
  if (spec.tables) {
    const t = ix.tables.find((x) => x.name === row.unit);
    const range = parseRange(t.ref);
    const grid = await readUsedGrid(wb, t.sheet);
    src = grid.slice(range.r1, range.r2 + 1).map((r) => r.slice(range.c1, range.c2 + 1));
  } else {
    src = await readUsedGrid(wb, row.unit);
  }
  const width = Math.max(0, ...src.map((r) => r.length));
  const data = spec.tables ? src.slice(1) : src;
  const wantHeader = spec.tables ? src[0].map(cellText) : spec.header(width).map((n) => `s:${n}`);
  if (!wantHeader.length) {
    assert.equal(got.length, 0, `${tag} ${row.unit}: a unit with no columns gives an empty result`);
    return;
  }
  const wantRows = trimmed(spec.shape(data));
  assert.deepEqual(got[0].map(cellText), wantHeader, `${tag} ${row.unit}: header`);
  assert.equal(got.length, 1 + wantRows.length, `${tag} ${row.unit}: row count`);
  wantRows.forEach((srcRow, r) => {
    for (let c = 0; c < width; c++) assert.equal(cellText(got[r + 1][c]), cellText(srcRow[c]), `${tag} ${row.unit}: r${r} c${c}`);
    if (spec.extra) assert.equal(cellText(got[r + 1][width]), spec.extra, `${tag} ${row.unit}: added column r${r}`);
  });
}

const declared = ['[Content_Types].xml', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml'];

async function outputsOf(ran) {
  const out = [];
  for (const fp of ran.plan.files) {
    const v = ran.perFile.get(fp.fileId);
    if (!v) continue;
    for (const o of v.outputs || []) out.push([`${fp.fileId}/${o.name}`, o.bytes]);
  }
  if (ran.combined) out.push(['combined', ran.combined.bytes]);
  const built = await buildPlanOutput({ ...ran, rows: ran.rows.map((r) => ({ ...r, duration_ms: 0 })) });
  if (built.ok) for (const e of readZip(built.bytes).entries) out.push([`zip/${e.name}`, await e.read()]);
  return out;
}

const coverage = { seeds: 0, files: 0, damaged: 0, changedUnits: 0, hiddenSheets: 0, headerOnlyTables: 0, tables: 0, merges: 0, longNames: 0, emojiNames: 0, twoFiles: 0, refusedOrFailed: 0, recipes: {}, modes: {} };

function buildSet(seed) {
  const rng = rngOf(seed + 500000);
  const files = [{ relPath: 'gen.xlsx', ...buildWorkbook(seed) }];
  if (rng() < 0.5) files.push({ relPath: pick(rng, ['two.xlsx', 'aaa/two.xlsx', 'zzz/two.xlsx']), ...buildWorkbook(seed + 700000) });
  return files.reverse();
}

async function checkSeed(seed) {
  const files = buildSet(seed);
  const befores = files.map((f) => f.bytes.slice());
  const rng = rngOf(seed + 100000);
  const [recipeName, make] = pick(rng, RECIPES);
  const output = pick(rng, MODES);
  const main = files.find((f) => f.relPath === 'gen.xlsx');
  const parsed = make(main.spec, output);
  const recipe = parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope: parsed.scope, query: { source: 'inline', m: parsed.m }, output: parsed.output })).recipe;
  const tag = `seed=${seed} ${recipeName}/${output.mode}${output.name === 'same' || output.name === '{file.name}' ? `[${output.name}]` : ''}${files.map((f) => (f.spec.damage ? `/${f.spec.damage}` : '')).join('')}${files.length > 1 ? '/two files' : ''}`;
  let first;
  let second;
  try {
    const cache = new Map();
    first = await runOnce(files, recipe, cache);
    second = await runOnce(files, recipe, cache, first);
  } catch (e) {
    assert.fail(`${tag}: the executor threw ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`);
  }
  const { previewed, ran } = first;
  assert.equal(previewed.ok, true, `${tag}: preview not ok`);
  assert.equal(ran.ok, true, `${tag}: run not ok`);
  assert.equal(ran.defect, false, `${tag}: the run found a plan that did not equal its preview`);
  const combinedMode = output.mode === 'combined';
  const noHash = (rows) => rows.map(({ new_hash: _h, ...rest }) => rest);
  assert.deepEqual(combinedMode ? noHash(stable(ran.rows)) : stable(ran.rows), combinedMode ? noHash(stable(previewed.rows)) : stable(previewed.rows), `${tag}: the Preview rows are not the run rows`);
  if (combinedMode) {
    for (const row of previewed.rows.filter((r) => r.verdict === 'changed')) assert.equal(row.new_hash, '', `${tag} ${row.unit}: a Preview has no combined file to hash`);
    for (const row of ran.rows.filter((r) => r.verdict === 'changed')) assert.equal(row.new_hash, ran.combined.sha256, `${tag} ${row.unit}: new_hash is the combined file's`);
  }
  assert.deepEqual(stable(second.ran.rows), stable(ran.rows), `${tag}: the same input gave other rows`);
  const a = await outputsOf(ran);
  const b = await outputsOf(second.ran);
  assert.deepEqual(a.map(([k]) => k), b.map(([k]) => k), `${tag}: the same input gave other outputs`);
  a.forEach(([k, v], i) => assert.ok(same(v, b[i][1]), `${tag}: output ${k} differs between two runs`));
  files.forEach((f, i) => assert.ok(same(f.bytes, befores[i]), `${tag}: the input bytes of ${f.relPath} were changed by the run`));

  const sortedPaths = files.map((f) => f.relPath).sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
  assert.deepEqual(ran.plan.files.map((fp) => ran.indexes.find((ix) => ix.id === fp.fileId).relPath), sortedPaths, `${tag}: the plan lists the files in path order`);
  const fileOrder = [];
  for (const row of ran.rows) if (fileOrder[fileOrder.length - 1] !== row.file) fileOrder.push(row.file);
  assert.deepEqual(fileOrder, sortedPaths.map((p) => p.split('/').pop()), `${tag}: the rows follow the path order`);

  const changedAll = [];
  for (const fp of ran.plan.files) {
    const ix = ran.indexes.find((x) => x.id === fp.fileId);
    const name = ix.relPath.split('/').pop();
    const mine = files.find((f) => f.relPath === ix.relPath);
    const rows = ran.rows.filter((r) => r.file === name);
    if (fp.skipped) assert.equal(rows.length, 1, `${tag} ${name}: one row for a skipped file`);
    else assert.deepEqual(rows.map((r) => r.unit).sort(), fp.units.map((u) => u.name).sort(), `${tag} ${name}: exactly one verdict row per unit`);
    const changed = rows.filter((r) => r.verdict === 'changed');
    if (!fp.skipped && changed.length && output.mode !== 'combined') {
      const per = ran.perFile.get(fp.fileId);
      const source = await openWorkbook(mine.bytes, name);
      if (output.mode === 'newSheet') {
        const outBytes = per.outputs[0].bytes;
        const added = changed.map((r) => splitSheetOutput(r.output).sheet);
        const back = await openWorkbook(outBytes, 'out.xlsx');
        assert.deepEqual(back.sheets.map((s) => s.name), [...mine.spec.names, ...added], `${tag} ${name}: declared sheets`);
        const pa = await parts(mine.bytes);
        const pb = await parts(outBytes);
        for (const k of pa.keys()) {
          assert.ok(pb.has(k), `${tag} ${name}: part ${k} is gone`);
          if (!declared.includes(k)) assert.ok(same(pa.get(k), pb.get(k)), `${tag} ${name}: part ${k} changed`);
        }
        for (const k of pb.keys()) if (!pa.has(k)) assert.match(k, /^xl\/worksheets\/sheet\d+\.xml$/, `${tag} ${name}: part ${k} is new`);
        for (let i = 0; i < changed.length; i++) await checkGrid(`${tag} ${name}`, recipeName, source, ix, changed[i], await readUsedGrid(back, added[i]));
      } else {
        assert.equal(per.outputs.length, changed.length, `${tag} ${name}: an output for every changed unit`);
        for (let i = 0; i < per.outputs.length; i++) {
          const back = await openWorkbook(per.outputs[i].bytes, 'o.xlsx');
          assert.deepEqual(back.sheets.map((s) => s.name), ['Result'], `${tag} ${name}: declared sheets`);
          await checkGrid(`${tag} ${name}`, recipeName, source, ix, changed[i], await readUsedGrid(back, 'Result'));
        }
      }
    }
    changedAll.push(...changed);
  }
  const HEALTHY = { changed: ['', 'output.nameTaken'], skipped: ['skip.noMatchingUnit'], failed: ['unit.nameCollision', 'unit.error'] };
  for (const row of ran.rows) {
    const mine = files.find((f) => f.relPath.split('/').pop() === row.file);
    const goodRow = (HEALTHY[row.verdict] || []).includes(row.reason_code);
    if (mine.spec.damage) {
      assert.ok(goodRow || (['refused', 'failed'].includes(row.verdict) && /^(file|zip|xml|cfb|limit|ovba|opc|check)\./.test(row.reason_code)), `${tag} ${row.file}: a damaged file's row is ${row.verdict} ${row.reason_code}`);
    } else {
      assert.ok((HEALTHY[row.verdict] || []).includes(row.reason_code), `${tag} ${row.file} ${row.unit}: a good file's row is ${row.verdict} ${row.reason_code}: ${row.reason}`);
    }
    assert.notEqual(row.reason_code, 'internal', `${tag}: a throw became a row (${row.unit})`);
    if (['refused', 'skipped', 'failed', 'not-released'].includes(row.verdict)) words(row, `${tag} ${row.unit || '(file)'} ${row.verdict} ${row.reason_code}`);
    if (row.verdict === 'changed') {
      assert.equal(row.verified, true, `${tag} ${row.unit}: changed but not verified`);
      assert.match(row.new_hash, /^[0-9a-f]{64}$/, `${tag} ${row.unit}: no new_hash`);
    }
  }
  if (combinedMode && changedAll.length) {
    assert.ok(ran.combined, `${tag}: no combined workbook`);
    const back = await openWorkbook(ran.combined.bytes, 'Combined.xlsx');
    assert.deepEqual(back.sheets.map((s) => s.name), ran.combined.sheetNames, `${tag}: declared sheets`);
    assert.equal(new Set(ran.combined.sheetNames.map((n) => n.toLowerCase())).size, ran.combined.sheetNames.length, `${tag}: sheet names are unique`);
    assert.equal(back.sheets.length, changedAll.length, `${tag}: a sheet for every changed unit`);
  }
  const built = await buildPlanOutput(ran);
  if (built.ok) {
    const inZip = new Map();
    for (const e of readZip(built.bytes).entries) inZip.set(e.name, await e.read());
    const claimed = new Set();
    for (const row of built.rows.filter((r) => r.verdict === 'changed')) {
      assert.ok(row.output, `${tag} ${row.file} ${row.unit}: a changed row names no output file`);
      const where = output.mode === 'newFile' ? { file: row.output } : splitSheetOutput(row.output);
      const data = inZip.get(where.file);
      assert.ok(data, `${tag} ${row.file} ${row.unit}: the report names ${row.output}, which is not in the zip`);
      if (output.mode !== 'combined') {
        assert.equal(await sha256Bytes(data), row.new_hash, `${tag} ${row.file} ${row.unit}: the file ${row.output} is not the one the row hashed`);
        if (output.mode === 'newFile') assert.ok(!claimed.has(row.output), `${tag} ${row.file} ${row.unit}: ${row.output} is named by two rows`);
        claimed.add(row.output);
      }
    }
  }
  coverage.seeds += 1;
  coverage.files += files.length;
  coverage.twoFiles += files.length > 1 ? 1 : 0;
  coverage.damaged += files.filter((f) => f.spec.damage).length;
  coverage.changedUnits += changedAll.length;
  coverage.refusedOrFailed += ran.rows.filter((r) => ['refused', 'failed', 'not-released'].includes(r.verdict)).length;
  for (const f of files) {
    coverage.hiddenSheets += f.spec.hidden.filter(Boolean).length;
    coverage.tables += f.spec.sheets.reduce((n, sp) => n + sp.tables.length, 0);
    coverage.headerOnlyTables += f.spec.sheets.reduce((n, sp) => n + sp.tables.filter((t) => t.height === 1).length, 0);
    coverage.merges += f.spec.sheets.reduce((n, sp) => n + sp.merges.length, 0);
    coverage.longNames += f.spec.names.filter((n) => n.length === 31).length;
    coverage.emojiNames += f.spec.names.filter((n) => /\p{Extended_Pictographic}/u.test(n)).length;
  }
  coverage.recipes[recipeName] = (coverage.recipes[recipeName] || 0) + 1;
  coverage.modes[output.mode] = (coverage.modes[output.mode] || 0) + 1;
}

const seeds = ONLY ? [ONLY] : Array.from({ length: GEN }, (_, i) => i + 1);
for (const seed of seeds) {
  test(`S13: generated workbook, seed ${seed} of ${GEN}`, async () => {
    await checkSeed(seed);
  });
}

test('S13: the generator reached what the brief lists', { skip: ONLY !== null || GEN < 200 }, () => {
  const c = coverage;
  assert.ok(c.files >= 250, `files ${c.files}`);
  assert.ok(c.twoFiles >= 50, `two-file sets ${c.twoFiles}`);
  assert.ok(c.damaged >= 8, `damaged ${c.damaged}`);
  assert.ok(c.changedUnits >= 300, `changed units ${c.changedUnits}`);
  assert.ok(c.refusedOrFailed >= 8, `refused or failed ${c.refusedOrFailed}`);
  assert.ok(c.tables >= 200, `tables ${c.tables}`);
  assert.ok(c.headerOnlyTables >= 40, `header-only tables ${c.headerOnlyTables}`);
  assert.ok(c.hiddenSheets >= 20, `hidden sheets ${c.hiddenSheets}`);
  assert.ok(c.merges >= 40, `merged ranges ${c.merges}`);
  assert.ok(c.longNames >= 20, `31-character names ${c.longNames}`);
  assert.ok(c.emojiNames >= 20, `emoji names ${c.emojiNames}`);
  for (const [name] of RECIPES) assert.ok((c.recipes[name] || 0) >= 15, `recipe ${name} ${c.recipes[name]}`);
  for (const m of MODES) assert.ok((c.modes[m.mode] || 0) >= 40, `mode ${m.mode} ${c.modes[m.mode]}`);
});

const GEN16 = Number(process.env.GEN16 || 80);
const ALIGN_M = 'let\n    Source = 2\nin\n    Source';
const ALIGN_HASH = await sha256Text(ALIGN_M);
const DAMAGED_MASHUP = Uint8Array.from(Buffer.from('<?xml version="1.0" encoding="utf-16"?><DataMashup xmlns="http://schemas.microsoft.com/DataMashup">***</DataMashup>', 'utf16le'));
const SHORT_MASHUP = Uint8Array.from(Buffer.from('<?xml version="1.0" encoding="utf-16"?><DataMashup xmlns="http://schemas.microsoft.com/DataMashup">AAAA</DataMashup>', 'utf16le'));
const inject = (over) => ({ recipe: 'inject', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, inject: { target: 'query', op: 'replace', match: 'name', name: 'RawInput', newName: null, source: 'inline', text: 'let\n    Source = 1\nin\n    Source', refreshOnLoad: true, ...over } });
const align = (target, name) => ({ recipe: 'align', v: 1, scope: { type: 'workbook', match: 'all', excludeHidden: true }, align: { target, name, hash: ALIGN_HASH } });
const replaceIn = (list) => ({ recipe: 'replace', v: 1, replace: { in: list, find: 'Source', with: 'Src', kind: 'text', matchCase: true } });
const KINDS16 = [
  ['query replace by name', inject({}), ['q'], true, { q: 'RawInput' }],
  ['query replace by pattern', inject({ match: 'pattern', name: 'Raw*' }), ['q'], true, { q: 'Raw*' }],
  ['query rename', inject({ op: 'rename', name: 'RawInput', newName: 'Raw2' }), ['q'], true, { q: 'RawInput' }],
  ['query remove', inject({ op: 'remove', name: 'RawInput' }), ['q'], true, { q: 'RawInput' }],
  ['query add', inject({ op: 'add', name: 'AddedQuery' }), ['q'], true, { q: 'AddedQuery' }],
  ['align query', align('query', 'RawInput'), ['q'], false, { q: 'RawInput' }],
  ['align module', align('module', 'Module1'), ['m'], false, { m: 'Module1' }],
  ['code in m', replaceIn(['m']), ['q'], true, { q: '(queries)' }],
  ['code in vba', replaceIn(['vba']), ['m'], true, { m: '(macros)' }],
  ['code in m and vba', replaceIn(['m', 'vba']), ['q', 'm'], true, { q: '(queries)', m: '(macros)' }],
  ['module replace', inject({ target: 'module', name: 'Module1', text: 'Option Explicit\r\n' }), ['m'], true, { m: 'Module1' }],
  ['module replace by pattern', inject({ target: 'module', match: 'pattern', name: 'Module*', text: 'Option Explicit\r\n' }), ['m'], true, { m: 'Module*' }],
  ['module add', inject({ target: 'module', op: 'add', name: 'Module9', text: 'Option Explicit\r\n' }), ['m'], true, { m: 'Module9' }],
  ['module remove', inject({ target: 'module', op: 'remove', name: 'Module1' }), ['m'], true, { m: 'Module1' }]
];

async function withPart(bytes, part, change) {
  const pkg = new Package(readZip(bytes));
  pkg.set(part, change(new Uint8Array(await pkg.bytes(part))));
  return pkg.write();
}
const withTrailingBytes = (b) => {
  const text = Buffer.from(b).toString('utf16le');
  const body = /(<DataMashup[^>]*>)([^<]*)(<\/DataMashup>)/.exec(text);
  const grown = Buffer.concat([Buffer.from(body[2], 'base64'), Buffer.from([0, 0])]).toString('base64');
  return Uint8Array.from(Buffer.from(text.replace(body[0], `${body[1]}${grown}${body[3]}`), 'utf16le'));
};
const flipFirst = (b) => { const c = b.slice(); c[0] ^= 0xff; return c; };
const cutTo = (n) => (b) => b.slice(0, n);
const zeroAt = (at) => (b) => { const c = b.slice(); c.fill(0, at, at + 16); return c; };

async function lowLevelRows(bytes, spec) {
  const recipe = parseRecipe(JSON.stringify(spec)).recipe;
  const meta = { id: 'f0001', name: 'gen.xlsx', relPath: 'gen.xlsx', size: bytes.length };
  const ix = await indexWorkbook(bytes, meta);
  const plan = resolvePlan(recipe, [ix], { now: NOW });
  const results = new Map();
  for (const fp of plan.files) {
    if (fp.skipped) continue;
    results.set(fp.fileId, await executeFile(await openWorkbook(bytes, 'gen.xlsx'), fp, { now: NOW, recipe, meta: ix, runId: 'r1', acknowledgeSignature: true, alignText: ALIGN_M }));
  }
  return { ix, rows: reportRows(plan, [ix], results, 'r1') };
}

async function rowsFor(bytes, spec, canPreview) {
  if (!canPreview) {
    const { ix, rows } = await lowLevelRows(bytes, spec);
    return { ix, rows };
  }
  const recipe = parseRecipe(JSON.stringify(spec)).recipe;
  const { previewed, ran } = await runOnce([{ relPath: 'gen.xlsx', bytes }], recipe, new Map());
  assert.equal(ran.defect, false, 'the run found a plan that did not equal its preview');
  assert.deepEqual(stable(ran.rows), stable(previewed.rows), 'plan and run disagree');
  return { ix: ran.indexes[0], rows: ran.rows };
}

const shape = (r) => [r.verdict, r.reason_code, r.unit];
const damageStats = { codes: new Set(), seeds: 0, none: 0, queries: 0, macros: 0, both: 0, warned: 0, kinds: 0, refusedRows: 0 };

async function checkDamaged(seed) {
  const rng = rngOf(seed + 900000);
  const { bytes } = buildWorkbook(seed, { graft: true, clean: true });
  const kind = pick(rng, ['none', 'queries', 'queries', 'macros', 'macros', 'both', 'warned']);
  const qVariant = pick(rng, [() => DAMAGED_MASHUP, () => SHORT_MASHUP]);
  const mVariant = pick(rng, [flipFirst, zeroAt(30), cutTo(512), zeroAt(48), zeroAt(512), zeroAt(1100)]);
  let damaged = bytes;
  if (kind === 'queries' || kind === 'both') damaged = await withPart(damaged, 'customXml/item1.xml', qVariant);
  if (kind === 'warned') damaged = await withPart(damaged, 'customXml/item1.xml', withTrailingBytes);
  if (kind === 'macros' || kind === 'both') damaged = await withPart(damaged, 'xl/vbaProject.bin', mVariant);
  const tag = `seed=${seed} damage=${kind}`;
  const order = KINDS16.map((k, i) => [k, i]).sort(() => rng() - 0.5).slice(0, 4);
  for (const [[name, spec, halves, canPreview, refusedUnits]] of order.map((x) => [x[0]])) {
    const label = `${tag} ${name}`;
    const base = await rowsFor(bytes, spec, canPreview);
    const got = await rowsFor(damaged, spec, canPreview);
    if (kind === 'warned') {
      assert.deepEqual([got.ix.pq.reason, got.ix.queries.length > 0], ['pq.format', true], `${label}: the warned file is not read-with-warnings`);
      assert.deepEqual(got.rows.map((r) => r.unit), base.rows.map((r) => r.unit), `${label}: rows the undamaged file does not have`);
      got.rows.forEach((r, i) => {
        const was = base.rows[i];
        const queryRow = halves.includes('q') && !base.ix.modules.some((m) => m.name === r.unit) && was.verdict !== 'skipped';
        const want = queryRow ? ['refused', 'pq.format'] : [was.verdict, was.reason_code];
        assert.deepEqual([r.verdict, r.reason_code], want, `${label} row ${i}: ${r.verdict}:${r.reason_code} where the undamaged file has ${was.verdict}:${was.reason_code}`);
      });
      damageStats.kinds += 1;
      continue;
    }
    const qBad = kind === 'queries' || kind === 'both';
    const mBad = kind === 'macros' || kind === 'both';
    const moduleNames = new Set(base.ix.modules.map((m) => m.name));
    const both = halves.length === 2;
    const baseQ = both ? base.rows.filter((r) => !moduleNames.has(r.unit)) : base.rows;
    const baseM = both ? base.rows.filter((r) => moduleNames.has(r.unit)) : base.rows;
    const want = [];
    if (halves.includes('q')) {
      if (qBad) want.push(['refused', 'pq.format', refusedUnits.q]);
      else want.push(...baseQ.map(shape));
    }
    if (halves.includes('m')) {
      if (mBad) want.push(['refused', got.ix.vba.error, refusedUnits.m]);
      else want.push(...baseM.map(shape));
    }
    assert.equal(got.rows.length, want.length, `${label}: ${got.rows.map((r) => r.verdict + ':' + r.reason_code).join(' ')} for ${want.map((w) => w[0] + ':' + w[1]).join(' ')}`);
    got.rows.forEach((r, i) => {
      assert.notEqual(r.verdict, 'skipped', `${label}: a damaged half is skipped (${r.reason_code})`);
      assert.equal(r.verdict, want[i][0], `${label} row ${i}`);
      assert.equal(r.reason_code, want[i][1], `${label} row ${i}`);
      if (want[i][2] !== null) assert.equal(r.unit, want[i][2], `${label} row ${i}`);
      if (r.verdict === 'refused' && ['pq.format', got.ix.vba.error].includes(r.reason_code)) {
        assert.equal(r.reason, errorMessage(r.reason_code), `${label} row ${i}: the words`);
        assert.notEqual(r.reason, S.readFailed, `${label} row ${i}: generic words`);
        assert.equal(/[{}]|\[object|undefined|NaN/.test(r.reason), false, `${label} row ${i}: a placeholder in the words`);
        damageStats.refusedRows += 1;
        damageStats.codes.add(r.reason_code);
      }
    });
    if (kind === 'none') assert.deepEqual(got.rows.map(shape), base.rows.map(shape), `${label}: an undamaged file changed`);
    damageStats.kinds += 1;
  }
  damageStats.seeds += 1;
  damageStats[kind] += 1;
}

const seeds16 = ONLY ? [] : Array.from({ length: GEN16 }, (_, i) => i + 1);
for (const seed of seeds16) {
  test(`S16: generated workbook with damaged query data or macros, seed ${seed} of ${GEN16}`, async () => {
    await checkDamaged(seed);
  });
}

test('S16: the damaged-half seeds reached each damage and each recipe kind', { skip: ONLY !== null || GEN16 < 60 }, () => {
  assert.ok(damageStats.none >= 5, `undamaged ${damageStats.none}`);
  assert.ok(damageStats.queries >= 12, `query data damaged ${damageStats.queries}`);
  assert.ok(damageStats.macros >= 12, `macros damaged ${damageStats.macros}`);
  assert.ok(damageStats.both >= 6, `both damaged ${damageStats.both}`);
  assert.ok(damageStats.warned >= 3, `read with warnings ${damageStats.warned}`);
  assert.ok(damageStats.refusedRows >= 100, `refused rows checked ${damageStats.refusedRows}`);
  assert.ok(damageStats.codes.has('pq.format') && [...damageStats.codes].filter((c) => c.startsWith('cfb.')).length >= 4, `codes ${[...damageStats.codes]}`);
});

