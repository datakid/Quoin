import test from 'node:test';
import assert from 'node:assert/strict';
import { typeLabel, cellDisplay } from '../../src/ui/grid.js';
import { S } from '../../src/ui/strings.js';
import { badgeWord } from '../../src/ui/set/shell.js';

const PRIMITIVES = ['any', 'none', 'null', 'logical', 'number', 'time', 'date', 'datetime', 'datetimezone', 'duration', 'text', 'binary', 'type', 'list', 'record', 'table', 'function'];

test('T-B-19: typeLabel takes the four short labels from strings.js', () => {
  assert.equal(typeLabel({ type: 'text' }), S.typeText);
  assert.equal(typeLabel({ type: 'number' }), S.typeNumber);
  assert.equal(typeLabel({ type: 'logical' }), S.typeLogical);
  assert.equal(typeLabel({ type: 'number', facet: 'int64' }), S.typeInteger);
  assert.equal(typeLabel({ type: 'nullable text' }), S.typeText);
});

test('T-B-19: every other M primitive type falls through to its own name', () => {
  const labelled = new Set(['text', 'number', 'logical']);
  for (const t of PRIMITIVES) {
    if (labelled.has(t)) continue;
    assert.equal(typeLabel({ type: t }), t);
    assert.equal(typeLabel({ type: `nullable ${t}` }), t);
  }
  assert.equal(typeLabel({}), 'any');
});

test('T-B-19: cell text for booleans and line breaks comes from strings.js', () => {
  const fmt = new Intl.NumberFormat('en-US');
  assert.equal(cellDisplay(true, fmt).text, S.booleanTrue);
  assert.equal(cellDisplay(false, fmt).text, S.booleanFalse);
  assert.equal(cellDisplay('a\nb', fmt).text, `a${S.newlineGlyph}b`);
  assert.equal(cellDisplay('a\r\nb', fmt).text, `a${S.newlineGlyph}b`);
});

function sentencesOf(value, path, out) {
  if (typeof value === 'string') out.push([path, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => sentencesOf(v, `${path}[${i}]`, out));
  else if (typeof value === 'function') {
    for (const args of [[3, 5, 7], ['a', 'b', 'c'], [{ files: 2, units: 3, groups: [{ unitsPerFile: 2, files: 2 }] }]]) {
      try {
        const r = value(...args);
        if (typeof r === 'string') out.push([`${path}()`, r]);
        else if (Array.isArray(r) || (r && typeof r === 'object')) sentencesOf(r, `${path}()`, out);
      } catch {
        continue;
      }
    }
  } else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) sentencesOf(v, `${path}.${k}`, out);
}

test('U9: no sentence in S uses the words the review asked to retire', () => {
  const all = [];
  sentencesOf(S, 'S', all);
  assert.ok(all.length > 300);
  const banned = [
    [/\bquoin\b/, 'lowercase quoin in running text', ['S.appName']],
    [/\bFable\b/, 'the internal name Fable', []],
    [/\bhash(es)?\b/i, 'hash', []],
    [/\breleased?\b/i, 'released', []],
    [/\bIndexing\b/, 'Indexing', []],
    [/\bunits?\b/i, 'unit', []],
    [/\brail\b/i, 'rail', []],
    [/\brewire\b/i, 'rewire', []],
    [/\bupstream\b/i, 'upstream', []],
    [/\bfor every VBA\b|\bVBA is\b|\bNo VBA\b/, 'VBA alone', []]
  ];
  const hits = [];
  for (const [path, text] of all) for (const [re, why, allowed] of banned) if (re.test(text) && !allowed.includes(path)) hits.push(`${path}: ${why}: ${text.slice(0, 80)}`);
  assert.deepEqual(hits, []);
});

test('U9: the words people read on the screens are the ones the review asked for', () => {
  assert.equal(S.setTitle(4), '4 files — Quoin');
  assert.equal(S.setTitle(1), '1 file — Quoin');
  assert.equal(S.titleWithApp('a.xlsx'), 'a.xlsx · Quoin');
  assert.equal(S.appName, 'quoin');
  assert.equal(S.matrixNotReleased, 'Not saved');
  assert.equal(S.matrixUnit, 'Sheet or table');
  assert.equal(S.setBadgePending, 'Reading');
  assert.equal(S.setRunIndexing(3, 10), 'Reading 3 of 10');
  assert.equal(S.matrixOldHash, 'Old version ID');
  assert.equal(S.matrixNewHash, 'New version ID');
  assert.equal(S.matrixCompute, 'Calculated by');
  assert.equal(S.noMacros, 'No macros (VBA) in this workbook.');
  assert.equal(S.vbaInfo, 'The macros (VBA project) are shown and edited, never run.');
  assert.equal(S.bindingWants('Sales', 'File.Contents', 'a.csv'), 'The query Sales reads File.Contents from a.csv, which Quoin cannot open itself. Choose a copy of that file, or skip it.');
  assert.equal(S.upstreamLabel, 'Use the results of the queries this one depends on, not the saved values');
  assert.deepEqual([S.timeoutLabel, S.cultureLabel, S.csvGuardLabel], ['Query time limit (seconds)', 'Language and number format (culture)', 'Protect CSV from formulas']);
  assert.deepEqual([S.printSticky, S.printHeadFoot, S.printNoteOverflow('B')], ['Columns repeated on every page of a wide table', 'Header and footer text', 'Column B is wider than the page. It prints on its own page.']);
  assert.deepEqual(S.recipeKind, { collect: 'Export', inject: 'Add or replace code', replace: 'Replace in code', transform: 'Transform', align: 'Make match' });
  assert.equal(S.rowDiffOps.align, 'Make match');
  assert.equal(S.stepsPanel.rewireConfirm, 'Move and update references');
  assert.equal(S.batch.state.skipped, 'Not run (function)');
  assert.equal(S.batch.nothing, 'No queries to run.');
  assert.equal(S.dropRecipeOpen, 'Open a set of workbooks before dropping a recipe.');
  assert.equal(S.resizeRail, 'Resize side panel');
  assert.equal(S.bindingTitleWeb, 'Choose a saved copy of the web page');
  assert.equal(S.setBadgeRefused, 'Refused');
});

test('U9 request 37: the Files list says the word the report carries, Skipped for a lock file or an extension Quoin does not open and Refused for a file it refuses to open', () => {
  for (const reason of ['file.lockFile', 'file.unsupportedExtension']) assert.equal(badgeWord({ skipReason: reason }, 'skipped'), 'Skipped', reason);
  for (const reason of ['file.encrypted', 'file.xlsb', 'file.tooLarge', 'file.notWorkbook', 'zip.crc', 'zip.name', 'xml.parse']) assert.equal(badgeWord({ skipReason: reason }, 'skipped'), 'Refused', reason);
  assert.equal(badgeWord({ skipReason: null }, 'failed'), 'Failed');
  assert.equal(badgeWord({ skipReason: null }, 'ready'), 'Ready');
  assert.equal(badgeWord({ skipReason: null }, 'pending'), 'Reading');
});
