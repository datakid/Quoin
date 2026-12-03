import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openWorkbook } from '../../../src/core/workbook.js';
import { applyChangeSet, emptyChangeSet } from '../../../src/core/save.js';
import { runOnce } from '../../../src/core/m/engine.js';
import { indexWorkbook } from '../../../src/batch/index/file-index.js';
import { parseRecipe } from '../../../src/batch/recipe/recipe.js';
import { resolvePlan } from '../../../src/batch/resolve/resolve.js';
import { executeFile } from '../../../src/batch/execute/index.js';

const NOW = '2026-11-14T10:00:00.000Z';
const name = 'pq_simple.xlsx';
const bytes = new Uint8Array(readFileSync(fileURLToPath(new URL(`../../../tests/fixtures/external/${name}`, import.meta.url))));
const index = await indexWorkbook(bytes, { id: 'f1', name, relPath: name, size: bytes.length });
const CELL_LIMIT = 32767;
const COLUMN_LIMIT = 16384;
const columns = (n) => `#table(List.Transform(List.Numbers(1, ${n}), each "c" & Text.From(_)), {List.Transform(List.Numbers(1, ${n}), each _)})`;

const cases = [
  ['L1 cell text of 32767 characters', `#table({"A"}, {{Text.Repeat("x", ${CELL_LIMIT})}})`, 'Probe', 'write'],
  ['L2 cell text of 32768 characters', `#table({"A"}, {{Text.Repeat("x", ${CELL_LIMIT + 1})}})`, 'Probe', 'refuse'],
  ['L3 a header of 32768 characters', `#table({Text.Repeat("h", ${CELL_LIMIT + 1})}, {{1}})`, 'Probe', 'refuse'],
  ['L4 16384 columns', columns(COLUMN_LIMIT), 'Probe', 'write'],
  ['L5 16385 columns', columns(COLUMN_LIMIT + 1), 'Probe', 'refuse'],
  ['L6 a lone surrogate in a cell text', '#table({"A"}, {{"a#(d83d)b"}})', 'Probe', 'refuse'],
  ['L7 a lone surrogate in a sheet name', '#table({"A"}, {{1}})', 'a\ud83db', 'refuse'],
  ['L8 a sheet name of 32 characters', '#table({"A"}, {{1}})', 'a'.repeat(32), 'write'],
  ['L9 the reserved sheet name History', '#table({"A"}, {{1}})', 'History', 'write']
];

let accepted = 0;
let unstated = 0;
console.log('Through the batch path (a transform recipe with output newSheet), which is what a user reaches:');
for (const [label, m, sheet, expectation] of cases) {
  const recipe = parseRecipe(JSON.stringify({ recipe: 'transform', v: 1, scope: { type: 'tables', match: 'all' }, query: { source: 'inline', m }, output: { mode: 'newSheet', name: sheet } })).recipe;
  const wb = await openWorkbook(bytes, name);
  const plan = resolvePlan(recipe, [index], { now: NOW });
  const res = await executeFile(wb, plan.files[0], { now: NOW, recipe, meta: index, runId: 'r1' });
  const written = res.outputs && res.outputs.length > 0;
  const codes = [...new Set(res.rows.map((r) => r.reason_code).filter(Boolean))];
  const generic = codes.includes('write.selfcheck');
  if (written && expectation === 'refuse') {
    accepted += 1;
    console.log(`${label} -> WRITTEN (defect: Excel cannot hold it)`);
  } else if (!written && expectation === 'write') {
    accepted += 1;
    console.log(`${label} -> refused ${codes.join(', ')} (defect: it is valid)`);
  } else if (!written && generic) {
    unstated += 1;
    console.log(`${label} -> nothing written, but only the final self-check says so: ${codes.join(', ')}, the reason is not stated`);
  } else console.log(`${label} -> ${written ? 'written' : `refused ${codes.join(', ')}`}`);
}

console.log('\nThrough the core API directly (applyChangeSet with a sheet to add), for the record:');
const tableOf = (m) => runOnce({ sectionText: `section Section1;\r\n\r\nshared Result =\r\n${m};`, queryName: 'Result', now: NOW, previewRows: 1 }).value;
for (const [label, m, sheet] of cases) {
  const cs = emptyChangeSet();
  cs.sheets.add.push({ name: sheet, table: tableOf(m), culture: 'en-US' });
  try {
    await applyChangeSet(await openWorkbook(bytes, name), cs, { now: new Date(NOW) });
    console.log(`${label} -> written`);
  } catch (e) {
    console.log(`${label} -> refused ${e.code || e.constructor.name}`);
  }
}

console.log(accepted ? `\n${accepted} probes gave the wrong result through the batch path: defect` : '\nthe batch path gave the right result for every probe');
console.log(unstated ? `${unstated} probes are refused only by the final self-check, with no reason named` : 'every refusal names its reason');
process.exitCode = accepted || unstated ? 1 : 0;
