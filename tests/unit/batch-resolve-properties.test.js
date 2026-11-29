import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { resolvePlan } from '../../src/batch/resolve/resolve.js';
import { releasedFiles } from '../../src/app/outputs.js';
import { NameBook } from '../../src/core/sheet/names.js';
import { sanitizeFileName } from '../../src/core/filename.js';

const NOW = '2026-11-28T08:00:00.000Z';
const BASE_SEED = 20261128;
const CASES = 500;
const M = 'Excel.CurrentWorkbook(){[Name="{unit.name}"]}[Content]';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = ['Data', 'data', 'DATA', 'Sheet1', 'Summary', 'A B', 'O\'Brien', '\'quoted\'', 'History', 'CON', 'NUL', 'x'.repeat(40), '\u{1F600}'.repeat(20), 'Caf\u00e9', 'a-b_c', 'Q1 2026', 'trailing.', ' padded ', 'a:b', 'Cost/Price', 'line\nbreak', 'Region', 'North', 'South', 'Totals', 'T1', 'T2', 'Raw'];
const FOLDERS = ['east', 'west', 'a b', 'CON', 'Donn\u00e9es', 'x:y', 'Q1', 'q1', 'archive 2026', 'trailing.'];
const STEMS = ['book', 'Book', 'report', 'CON', 'nul', 'Q1 sales', 'caf\u00e9', 'a:b', 'x'.repeat(150), '\u{1F600}'.repeat(30), 'same', 'SAME', 'with space ', '.hidden'];
const LITERALS = ['', 'out', '__', ' ', 'a/b', 'CON', 'NUL.txt', '..', 'x'.repeat(200), '\u{1F600}', 'a:b', '?', '{foo.bar}', '{unit}', 'Result'];
const TOKENS = ['{file.name}', '{file.folder}', '{unit.name}', '{unit.index}'];
const ENDINGS = ['.xlsx', '.XLSX', '.Xlsx', '.xlsm', '.xlsx.bak', '.', '.xls', 'xlsx'];
const GLOBS = ['*', 'Data*', 'D?ta', '*1*', 'T?', '[ab]*', 'S*'];

const pick = (r, list) => list[Math.floor(r() * list.length)];
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const chance = (r, p) => r() < p;
const shuffle = (r, list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

function uniqueNames(r, count) {
  const seen = new Set();
  const out = [];
  for (let guard = 0; out.length < count && guard < 60; guard++) {
    const name = chance(r, 0.15) ? `N${int(r, 1, 99)}` : pick(r, NAMES);
    if (seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    out.push(name);
  }
  return out;
}

function makeIndex(r, id, relPath) {
  const name = relPath.split('/').pop();
  const base = { id, name, relPath, size: 1000, format: 'xlsx', queries: [], modules: [], pq: { editable: true, reason: null }, vba: { present: false, signed: false, locked: false, writable: true }, warnings: [] };
  if (chance(r, 0.08)) return { ...base, status: 'refused', refused: { code: pick(r, ['file.encrypted', 'file.unsupportedExtension']) }, sheets: [], tables: [] };
  const sheetNames = uniqueNames(r, int(r, 0, 6));
  const ordered = sheetNames.map((n, i) => ({ name: n, index: i, state: chance(r, 0.15) ? 'hidden' : 'visible', type: chance(r, 0.1) ? 'chartsheet' : 'worksheet', part: `xl/worksheets/sheet${i + 1}.xml`, nonEmpty: pick(r, [true, false, null]) }));
  const sheets = chance(r, 0.25) ? shuffle(r, ordered) : ordered;
  const tableNames = uniqueNames(r, sheets.length ? int(r, 0, 6) : 0);
  const tables = tableNames.map((n) => ({ name: n, sheet: pick(r, sheets).name, ref: 'A1:C4', headerRowCount: pick(r, [0, 1, 1, 1]), tableType: 'worksheet' }));
  return { ...base, status: 'ready', refused: null, sheets, tables };
}

function makeIndexes(r) {
  const count = int(r, 1, 9);
  const seen = new Set();
  const out = [];
  for (let i = 0; i < count; i++) {
    const folders = Array.from({ length: int(r, 0, 2) }, () => pick(r, FOLDERS));
    const file = `${pick(r, STEMS)}${pick(r, ['.xlsx', '.xlsx', '.xlsm', '.XLSX'])}`;
    const relPath = [...folders, file].join('/');
    if (seen.has(relPath)) continue;
    seen.add(relPath);
    out.push(makeIndex(r, `f${i}`, relPath));
  }
  return out;
}

function makeTemplate(r) {
  if (chance(r, 0.3)) return undefined;
  const parts = Array.from({ length: int(r, 1, 5) }, () => (chance(r, 0.6) ? pick(r, TOKENS) : pick(r, LITERALS)));
  if (!parts.some((p) => p === '{unit.name}' || p === '{unit.index}')) parts.push(pick(r, ['{unit.index}', '{unit.name}']));
  const joined = parts.join(pick(r, ['', '-', '_']));
  return chance(r, 0.4) ? `${joined}${pick(r, ENDINGS)}` : joined;
}

function makeRecipe(r, indexes) {
  const type = pick(r, ['tables', 'tables', 'sheets', 'sheets', 'workbook']);
  const scope = { type, match: 'all' };
  if (type !== 'workbook') {
    const kind = pick(r, ['all', 'all', 'pattern', 'position']);
    scope.match = kind;
    if (kind === 'pattern') Object.assign(scope, chance(r, 0.4) ? { pattern: '^(Data|T\\d|Q1.*)$', patternKind: 'regex' } : { pattern: pick(r, GLOBS) });
    if (kind === 'position') scope.position = pick(r, [{ kind: 'first' }, { kind: 'last' }, { kind: 'index', index: int(r, 1, 4) }, { kind: 'range', from: 1, to: int(r, 1, 3) }]);
    if (chance(r, 0.3)) scope.exclude = Array.from({ length: int(r, 1, 3) }, () => pick(r, NAMES));
    if (chance(r, 0.3)) scope.excludeHidden = false;
    if (type === 'tables' && chance(r, 0.25)) scope.onlyWithHeader = true;
    if (chance(r, 0.2)) scope.onlyNonEmpty = true;
  }
  const mode = pick(r, ['newFile', 'newFile', 'newSheet', 'combined']);
  const name = makeTemplate(r);
  const output = name === undefined ? { mode } : { mode, name };
  const overrides = [];
  if (type !== 'workbook' && chance(r, 0.4)) {
    for (const ix of shuffle(r, indexes).slice(0, int(r, 1, 3))) {
      const pool = type === 'tables' ? ix.tables.map((t) => t.name) : ix.sheets.map((s) => s.name);
      const units = Array.from({ length: int(r, 1, 3) }, () => (pool.length && chance(r, 0.8) ? pick(r, pool) : pick(r, NAMES)));
      overrides.push({ file: chance(r, 0.5) ? ix.name : ix.relPath, path: ix.relPath, units });
    }
  }
  return parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope, query: { source: 'inline', m: M }, output, overrides })).recipe;
}

const fillTemplate = (template, file, unit) => template.replace(/\{(file\.name|file\.folder|unit\.name|unit\.index)\}/g, (_, token) => ({
  'file.name': file.name.replace(/\.[^.]+$/, ''),
  'file.folder': file.relPath.slice(0, file.relPath.lastIndexOf('/') + 1),
  'unit.name': unit.name,
  'unit.index': String(unit.index)
})[token]);

const lower = (text) => text.toLowerCase();

const globOf = (pattern) => new RegExp(`^${[...pattern].map((ch) => (ch === '*' ? '.*' : ch === '?' ? '.' : ch.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'))).join('')}$`, 'isu');

function candidatesOf(index, scope) {
  const sheets = index.sheets.filter((s) => s.type === 'worksheet').sort((a, b) => a.index - b.index);
  const state = new Map(index.sheets.map((s) => [s.name, s.state]));
  const at = new Map(index.sheets.map((s) => [s.name, s.index]));
  if (scope.type === 'sheets') return sheets.filter((s) => !(scope.excludeHidden && s.state !== 'visible') && !(scope.onlyNonEmpty && s.nonEmpty === false)).map((s) => ({ name: s.name, kind: 'sheet' }));
  return index.tables
    .map((t, i) => ({ t, i, at: at.has(t.sheet) ? at.get(t.sheet) : Infinity }))
    .sort((a, b) => (a.at === b.at ? a.i - b.i : a.at < b.at ? -1 : 1))
    .map((x) => x.t)
    .filter((t) => !(scope.excludeHidden && state.has(t.sheet) && state.get(t.sheet) !== 'visible') && !(scope.onlyWithHeader && !(t.headerRowCount >= 1)))
    .map((t) => ({ name: t.name, kind: 'table' }));
}

function ruleOracle(index, scope) {
  let picked = candidatesOf(index, scope);
  if (scope.match === 'pattern') {
    const re = scope.patternKind === 'regex' ? new RegExp(scope.pattern) : globOf(scope.pattern);
    picked = picked.filter((c) => re.test(c.name));
  } else if (scope.match === 'position') {
    const p = scope.position;
    picked = p.kind === 'first' ? picked.slice(0, 1) : p.kind === 'last' ? picked.slice(-1) : p.kind === 'index' ? picked.slice(p.index - 1, p.index) : picked.slice(p.from - 1, p.to);
  }
  if (scope.exclude) picked = picked.filter((c) => !scope.exclude.some((e) => lower(e) === lower(c.name)));
  return picked;
}

function pinOracle(index, scope, names) {
  const pool = scope.type === 'tables'
    ? index.tables.map((t, i) => ({ name: t.name, kind: 'table', i, at: index.sheets.some((s) => s.name === t.sheet) ? index.sheets.find((s) => s.name === t.sheet).index : Infinity })).sort((a, b) => (a.at === b.at ? a.i - b.i : a.at < b.at ? -1 : 1))
    : index.sheets.filter((s) => s.type === 'worksheet').sort((a, b) => a.index - b.index).map((s) => ({ name: s.name, kind: 'sheet' }));
  const wanted = new Set(names.map(lower));
  const found = pool.filter((c) => wanted.has(lower(c.name)));
  const present = new Set(found.map((c) => lower(c.name)));
  const missing = names.filter((n, i) => !present.has(lower(n)) && names.findIndex((m) => lower(m) === lower(n)) === i);
  return { units: found.map((c) => ({ name: c.name, kind: c.kind })), missing };
}

function pinsOf(overrides, indexes) {
  const matched = new Map();
  const orphans = [];
  for (const pin of overrides) {
    let hits = indexes.filter((f) => f.name === pin.file);
    if (hits.length > 1) hits = hits.filter((f) => f.relPath === pin.path);
    else if (hits.length === 0) hits = indexes.filter((f) => f.relPath === pin.path);
    if (!hits.length) orphans.push({ file: pin.path, units: [...pin.units] });
    for (const f of hits) matched.set(f.id, pin);
  }
  return { matched, orphans };
}
const codePoints = (text) => [...text].length;
const WINDOWS_RESERVED = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i;

function checkResolve(recipe, indexes, r) {
  const plan = resolvePlan(recipe, indexes, { now: NOW });
  assert.deepEqual(resolvePlan(recipe, indexes, { now: NOW }), plan, 'the same input gives the same plan');
  assert.deepEqual(resolvePlan(recipe, shuffle(r, indexes), { now: NOW }), plan, 'the order of the input does not change the plan');
  const sorted = [...indexes].sort((a, b) => (a.relPath < b.relPath ? -1 : a.relPath > b.relPath ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  assert.deepEqual(plan.files.map((f) => f.fileId), sorted.map((i) => i.id), 'files are in path order');
  let total = 0;
  const groups = new Map();
  const pins = pinsOf(recipe.overrides || [], sorted);
  const expectedOrphans = [];
  for (const file of plan.files) {
    const index = indexes.find((i) => i.id === file.fileId);
    assert.equal(file.actions.length, file.units.length, `${index.relPath}: one action per unit`);
    assert.deepEqual(file.units.map((u) => u.index), file.units.map((_, i) => i + 1), `${index.relPath}: unit indexes run from 1`);
    assert.equal(new Set(file.units.map((u) => `${u.kind}\t${lower(u.name)}`)).size, file.units.length, `${index.relPath}: no unit appears twice`);
    assert.ok(file.units.every((u) => u.fileId === file.fileId));
    assert.equal(file.skipped === null, file.units.length > 0, `${index.relPath}: skipped exactly when there are no units`);
    if (index.status === 'refused') assert.deepEqual([file.units, file.actions, file.skipped], [[], [], { code: index.refused.code, detail: null }]);
    file.actions.forEach((action, i) => {
      assert.equal(action.unit, file.units[i]);
      if (recipe.scope.type !== 'workbook') assert.equal(action.target.name, file.units[i].name);
      const template = recipe.output.name !== undefined ? recipe.output.name : { newFile: '{file.name}__{unit.name}.xlsx', newSheet: 'Result', combined: '{file.name}__{unit.name}' }[recipe.output.mode];
      const filled = fillTemplate(template, index, file.units[i]);
      const expected = recipe.output.mode === 'newFile' && !/\.xlsx$/i.test(filled) ? `${filled}.xlsx` : filled;
      assert.equal(action.output.name, expected, `${index.relPath}: the output name is the template with its tokens filled and .xlsx on a new file`);
    });
    if (index.status === 'ready' && recipe.scope.type !== 'workbook') {
      const pin = pins.matched.get(index.id);
      const expected = pin ? pinOracle(index, recipe.scope, pin.units) : { units: ruleOracle(index, recipe.scope), missing: [] };
      assert.equal(file.source, pin ? 'pin' : 'rule');
      assert.deepEqual(file.units.map((u) => ({ name: u.name, kind: u.kind })), expected.units, `${index.relPath}: the units are the ones the ${pin ? 'pin' : 'scope'} selects, in order`);
      if (expected.missing.length) expectedOrphans.push({ file: index.relPath, units: expected.missing });
    }
    if (file.units.length) {
      total += file.units.length;
      groups.set(file.units.length, (groups.get(file.units.length) || 0) + 1);
    }
  }
  const byJson = (a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);
  assert.deepEqual([...plan.orphanPins].sort(byJson), [...pins.orphans, ...expectedOrphans].sort(byJson), 'a pin that names a missing file or unit is reported');
  assert.equal(plan.summary.units, total, 'the unit count is the sum of the units of the files');
  assert.equal(plan.summary.files, plan.files.filter((f) => f.units.length).length);
  assert.deepEqual(plan.summary.groups, [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([unitsPerFile, files]) => ({ unitsPerFile, files })));
  return plan;
}

function checkNames(recipe, indexes, plan) {
  const mode = recipe.output.mode;
  if (mode === 'newFile') {
    const perFile = new Map();
    for (const file of plan.files) if (file.actions.length) perFile.set(file.fileId, { outputs: file.actions.map((a) => ({ name: a.output.name, bytes: new Uint8Array(1) })) });
    const released = releasedFiles({ indexes, perFile });
    assert.equal(released.length, plan.summary.units, 'every unit has an output');
    assert.equal(new Set(released.map((x) => lower(x.path))).size, released.length, 'no two outputs share a path');
    for (const { path } of released) {
      for (const segment of path.split('/')) {
        assert.ok(segment.length > 0, `${path}: empty segment`);
        assert.match(segment, /^[\p{L}\p{N} ._()-]+$/u, `${path}: only letters, digits, space and ._()-`);
        assert.ok(!WINDOWS_RESERVED.test(segment.split('.')[0].trim()), `${path}: reserved Windows name`);
        assert.ok(!/[.\s]$/.test(segment), `${path}: ends with a dot or a space`);
        assert.ok(codePoints(segment) <= 120 + (/-\d+(?:\.[^.]*)?$/.test(segment) ? 6 : 0) + (/^_/.test(segment) ? 1 : 0), `${path}: segment longer than 120`);
      }
    }
    return;
  }
  const checkSheets = (book, actions) => {
    const seen = new Set();
    for (const raw of actions) {
      const name = book.sheet(raw);
      assert.ok(!seen.has(lower(name)), `sheet name ${name} twice`);
      seen.add(lower(name));
      assert.ok(name.length >= 1 && name.length <= 31, `${name}: ${name.length} UTF-16 units`);
      assert.ok(!/[:\\/?*[\]\u0000-\u001f]/.test(name), `${name}: forbidden character`);
      assert.ok(!/^'|'$/.test(name) && lower(name) !== 'history', `${name}: apostrophe edge or History`);
    }
  };
  if (mode === 'newSheet') for (const file of plan.files) {
    if (!file.actions.length) continue;
    const index = indexes.find((i) => i.id === file.fileId);
    const book = new NameBook({ sheets: index.sheets.map((s) => s.name) });
    const before = new Set(index.sheets.map((s) => lower(s.name)));
    checkSheets({ sheet: (raw) => {
      const name = book.sheet(raw);
      assert.ok(!before.has(lower(name)), `${name} is already a sheet of the workbook`);
      return name;
    } }, file.actions.map((a) => a.output.name));
  }
  else checkSheets(new NameBook(), plan.files.flatMap((f) => f.actions.map((a) => a.output.name)));
}

function runCase(seed) {
  const r = rng(seed);
  const indexes = makeIndexes(r);
  const recipe = makeRecipe(r, indexes);
  const plan = checkResolve(recipe, indexes, r);
  checkNames(recipe, indexes, plan);
  return plan;
}

test(`resolve properties hold for ${CASES} seeded random recipes over random indexes (base seed ${BASE_SEED})`, () => {
  let withUnits = 0;
  const modes = {};
  const seen = { pin: 0, pattern: 0, regex: 0, position: 0, exclude: 0, orphan: 0, refused: 0, workbook: 0, hidden: 0 };
  for (let i = 0; i < CASES; i++) {
    const seed = BASE_SEED + i;
    try {
      const plan = runCase(seed);
      if (plan.summary.units > 0) withUnits++;
      modes[plan.recipe.output.mode] = (modes[plan.recipe.output.mode] || 0) + 1;
      const { scope } = plan.recipe;
      if (plan.files.some((f) => f.source === 'pin')) seen.pin++;
      if (scope.match === 'pattern') seen.pattern++;
      if (scope.patternKind === 'regex') seen.regex++;
      if (scope.match === 'position') seen.position++;
      if (scope.exclude) seen.exclude++;
      if (plan.orphanPins.length) seen.orphan++;
      if (plan.files.some((f) => f.skipped && f.skipped.code.startsWith('file.'))) seen.refused++;
      if (scope.type === 'workbook') seen.workbook++;
      if (scope.excludeHidden === false) seen.hidden++;
    } catch (error) {
      error.message = `seed ${seed}: ${error.message}`;
      throw error;
    }
  }
  assert.ok(withUnits > CASES * 0.5, `only ${withUnits} cases had units`);
  assert.ok(['newFile', 'newSheet', 'combined'].every((m) => modes[m] > 50), JSON.stringify(modes));
  assert.ok(Object.values(seen).every((n) => n >= 25), JSON.stringify(seen));
});

test('a released file name that collides stays within 120 code points', () => {
  const wanted = `${'x'.repeat(116)}.xlsx`;
  const index = { id: 'f1', relPath: 'a.xlsx', name: 'a.xlsx' };
  const perFile = new Map([['f1', { outputs: [{ name: wanted, bytes: new Uint8Array(1) }, { name: wanted, bytes: new Uint8Array(1) }] }]]);
  const paths = releasedFiles({ indexes: [index], perFile }).map((x) => x.path);
  assert.equal(new Set(paths).size, 2);
  assert.ok(paths.every((p) => codePoints(p) <= 120), paths.map((p) => codePoints(p)).join(','));
});

test('a sanitized file name that is a reserved Windows name stays within 120 code points', () => {
  const name = sanitizeFileName(`NUL${'x'.repeat(200)}`.replace('NUL', 'NUL.'), '.xlsx');
  assert.equal(name.startsWith('_NUL.'), true);
  assert.ok(codePoints(name) <= 120, String(codePoints(name)));
});
