import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ERRORS, errorMessage, reasonWords, S } from '../../src/ui/strings.js';
import { root } from './helpers.js';

const sources = [];
const walk = (dir) => {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js') && !p.endsWith('strings.js')) sources.push(readFileSync(p, 'utf8'));
  }
};
walk(join(root, 'src'));
const all = sources.join('\n');

test('T-E-11: every message names what happened and what to do or what was kept, without banned words', () => {
  for (const [code, text] of Object.entries(ERRORS)) {
    if (/^\{\w+\}$/.test(text)) continue;
    assert.ok(text.length > 10, code);
    assert.equal(/!/.test(text), false, code);
    assert.equal(/\b(please|oops|sorry)\b/i.test(text), false, code);
  }
});

test('T-E-11: no key in the error table is unused', () => {
  const unused = Object.keys(ERRORS).filter((k) => !all.includes(`'${k}'`) && !all.includes(`"${k}"`));
  assert.deepEqual(unused, []);
});

test('T-E-11: an unknown code gets the generic message, never the code', () => {
  assert.equal(errorMessage('zip.nothing'), S.readFailed);
  assert.equal(errorMessage(undefined), S.readFailed);
});

test('T-E-11: placeholders in a message are filled from the values given', () => {
  assert.match(errorMessage('vba.encoding', { line: 3, col: 4, char: 'x', cp: 1252 }), /Line 3, column 4: x is not in the character set \(code page 1252\) the macros are stored in, so it cannot be saved/);
  assert.equal(/\{/.test(errorMessage('m.timeout', { s: 30 })), false);
});

test('reasonWords gives the sentence for a code, adds the detail on a refused row, and keeps a failure\'s own reason', () => {
  const loaded = errorMessage('refused.loaded');
  assert.equal(reasonWords({ verdict: 'refused', reason_code: 'refused.loaded', reason: 'Sheet1!Table1' }), `${loaded} (loaded to Sheet1!Table1)`);
  assert.equal(reasonWords({ verdict: 'refused', reason_code: 'refused.loaded', reason: '' }), loaded);
  assert.equal(reasonWords({ verdict: 'skipped', reason_code: 'skip.notApplicable', reason: '' }), errorMessage('skip.notApplicable'));
  assert.equal(reasonWords({ verdict: 'failed', reason_code: 'unit.error', reason: 'The query timed out after 30 seconds.' }), 'The query timed out after 30 seconds.');
  assert.equal(reasonWords({ verdict: 'changed', reason_code: '', reason: '' }), '');
  assert.equal(reasonWords({ verdict: 'unchanged', reason_code: '', reason: 'x' }), 'x');
});


test('a failed unit row whose reason is the detail reads as a sentence that names the detail', () => {
  const cases = [['unit.notTable', 'list'], ['unit.binding', 'c:\\x.csv'], ['unit.nameCollision', 'StudentResults'], ['unit.missing', 'Nope']];
  for (const [code, detail] of cases) {
    const text = reasonWords({ verdict: 'failed', reason_code: code, reason: detail });
    assert.ok(text.includes(detail), code);
    assert.ok(text.length > detail.length + 20, code);
    assert.equal(/\{/.test(text), false, code);
  }
});

test('a failed row of another code keeps its own reason, and the detail codes keep a refused row\'s form', () => {
  assert.equal(reasonWords({ verdict: 'failed', reason_code: 'unit.error', reason: 'boom' }), 'boom');
  assert.equal(reasonWords({ verdict: 'skipped', reason_code: 'skip.missingColumn', reason: "The column 'Amount' of the table wasn't found." }), "The column 'Amount' of the table wasn't found.");
});

test('the scope pattern error names the pattern, and the name-taken flag has a sentence', () => {
  assert.match(errorMessage('scope.pattern', { token: '(', detail: '(' }), /The pattern \( is not a valid regular expression/);
  assert.equal(/\{/.test(errorMessage('output.nameTaken')), false);
  assert.match(errorMessage('output.nameTaken'), /later sheets and tables cannot read it/);
});

test('a refused module text reads with its line and column filled in, and a refused row of any other code keeps the detail in brackets', () => {
  const text = reasonWords({ verdict: 'refused', reason_code: 'vba.encoding', reason: '2:10' });
  assert.match(text, /^Line 2, column 10: /);
  assert.equal(/\{\w+\}/.test(text), false);
  assert.equal(reasonWords({ verdict: 'refused', reason_code: 'vba.encoding', reason: 'x' }), `${errorMessage('vba.encoding')} (x)`);
  assert.equal(reasonWords({ verdict: 'refused', reason_code: 'refused.loaded', reason: '2:10' }), `${errorMessage('refused.loaded')} (loaded to 2:10)`);
  assert.equal(reasonWords({ verdict: 'failed', reason_code: 'vba.encoding', reason: '2:10' }), '2:10');
});

test('a failed row with m.timeout says it stopped at the time limit unless the row has its own reason', () => {
  assert.equal(reasonWords({ verdict: 'failed', reason_code: 'm.timeout', reason: '' }), 'Stopped at the time limit');
  assert.equal(reasonWords({ verdict: 'failed', reason_code: 'm.timeout', reason: 'the deadline passed before the next unit' }), 'the deadline passed before the next unit');
  assert.equal(reasonWords({ verdict: 'skipped', reason_code: 'm.timeout', reason: '' }), errorMessage('m.timeout'));
});

test('every macro refusal a batch row can carry names its line and leaves no placeholder', () => {
  const rows = {
    'vba.encoding': ['2:6', /^Line 2, column 6: a character is not in the character set of this macro project, so it cannot be saved/],
    'vba.nul': ['2:6', /^Line 2, column 6: a null character/],
    'vba.surrogate': ['2:6', /^Line 2, column 6: this is half of a symbol \(such as an emoji\), which cannot be saved/],
    'vba.lineLength': ['2:1024', /^Line 2 is longer than VBA allows/],
    'vba.attribute': ['3:1', /^Line 3 starts with Attribute/],
    'vba.tooLarge': ['1:1', /^This macro is larger than a macro project can hold/]
  };
  for (const [code, [reason, pattern]] of Object.entries(rows)) {
    const words = reasonWords({ verdict: 'refused', reason_code: code, reason });
    assert.match(words, pattern, code);
    assert.doesNotMatch(words, /[{}]/, code);
    assert.doesNotMatch(words, new RegExp(reason.replace(':', '\\:') + '\\)'), code);
  }
});

test('the words of the S11 requests: a damaged or oversize file, a missing scope, a stopped file, no lower case product name, no dead string', () => {
  assert.equal(ERRORS['file.tooLarge'], 'This file is too large to open safely. It is over 200 MB, or it holds more data than Quoin can handle once opened.');
  assert.equal(ERRORS['xml.parse'], 'A part of the workbook is not valid XML and could not be read. Open the file in Excel, save a copy and try that copy.');
  assert.equal(ERRORS['xml.doctype'], 'This workbook contains XML features that Quoin does not open. Open it in Excel, save a copy and try that copy.');
  assert.equal(ERRORS['skip.noMatchingUnit'], 'No sheet or table in this file matches the scope. The file was left as it is.');
  assert.equal(ERRORS['pool.failed'], 'Quoin stopped working on this file before it finished, so nothing was written for it. Run it again.');
  assert.equal(ERRORS['unit.missingColumn'], undefined);
  for (const [code, words] of Object.entries(ERRORS)) assert.doesNotMatch(String(words), /\bquoin\b/, code);
});

test('the words of the R6 requests: no unit, no released, no hash in a sentence a person reads; a next step where there was none', () => {
  const bad = [];
  for (const [code, words] of Object.entries(ERRORS)) {
    if (/\bunits?\b/i.test(String(words))) bad.push(`${code}: unit`);
    if (/\breleased?\b/i.test(String(words))) bad.push(`${code}: released`);
    if (/\binspected\b/i.test(String(words))) bad.push(`${code}: inspected`);
  }
  assert.deepEqual(bad, []);
  assert.equal(ERRORS['m.timeout'], 'Stopped: the {s}-second time limit was reached.');
  assert.match(ERRORS['file.xlsb'], /Save a copy as \.xlsx or \.xlsm in Excel\.$/);
  assert.match(ERRORS['refused.loaded'], /^This query's results are in the workbook \(in a table or a connection\)/);
  assert.match(ERRORS['refused.renameLoaded'], /^This query's results are in the workbook \(in a table or a connection\)/);
  assert.match(ERRORS['vba.surrogate'], /half of a symbol \(such as an emoji\)/);
  assert.match(ERRORS['pq.none'], /no Power Query queries/);
  assert.match(ERRORS['file.lockFile'], /temporary file Excel keeps while a workbook is open/);
  assert.match(ERRORS['check.vba'], /Use Copy details/);
  assert.equal(ERRORS['check.vba'].includes('Copy details'), S.copyDetails === 'Copy details');
});

test('the words of the R7 requests: a loaded query says where, a module kind has no stray suffix, and each refusal says what was refused', () => {
  assert.equal(reasonWords({ verdict: 'refused', reason_code: 'refused.loaded', reason: 'Input!RawInput' }), `${ERRORS['refused.loaded']} (loaded to Input!RawInput)`);
  assert.equal(reasonWords({ verdict: 'refused', reason_code: 'refused.renameLoaded', reason: 'connection Spare' }), `${ERRORS['refused.renameLoaded']} (loaded to connection Spare)`);
  assert.equal(reasonWords({ verdict: 'refused', reason_code: 'refused.moduleKind', reason: 'document' }), ERRORS['refused.moduleKind']);
  assert.equal(reasonWords({ verdict: 'refused', reason_code: 'refused.other', reason: 'x' }), `${errorMessage('refused.other')} (x)`);
  assert.match(ERRORS['pq.none'], /cannot create the first one\. Nothing was changed\.$/);
  assert.match(ERRORS['pq.format'], /^The query data in this workbook is damaged or in a form Quoin cannot change\./);
  assert.match(ERRORS['refused.noMacros'], /and Quoin cannot create one\. Nothing was changed\.$/);
  assert.match(ERRORS['vba.locked'], /^The macros in this workbook are locked in Excel, so Quoin cannot change them\. Nothing was changed\.$/);
  assert.match(ERRORS['vba.surrogate'], /Remove it or use the whole symbol\.$/);
  assert.match(ERRORS['unit.binding'], /when it runs on many files\. Nothing was written\.$/);
  assert.doesNotMatch(ERRORS['unit.binding'], /Choose a copy/);
});
