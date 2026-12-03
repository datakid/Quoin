import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startPlanRun } from '../../src/app/plan-run.js';
import { startCollect } from '../../src/app/collect-run.js';
import { SetSession } from '../../src/app/set-session.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { parseRecipe } from '../../src/batch/recipe/recipe.js';
import { reasonWords } from '../../src/ui/strings.js';

const NOW = '2026-11-14T10:00:00.000Z';
const EXT = new URL('../fixtures/external/', import.meta.url);
const NEW_M = 'let\n    Source = 2\nin\n    Source';
const bytesOf = () => new Uint8Array(fs.readFileSync(new URL('pq_simple.xlsx', EXT)));
const recipe = () => parseRecipe(JSON.stringify({ recipe: 'inject', v: 1, inject: { target: 'query', op: 'replace', match: 'name', name: 'StudentResults', source: 'inline', text: NEW_M, refreshOnLoad: false } })).recipe;

async function settledSet(names) {
  const s = new SetSession();
  s.addFiles(names.map((name) => ({ name, relPath: name, size: 3, lastModified: 1, file: new Blob([bytesOf()]) })));
  for (const f of s.list()) {
    const index = await indexWorkbook(bytesOf(), { id: f.id, name: f.name, relPath: f.relPath, size: f.size });
    s.indexed(f.id, index);
  }
  return s;
}

const failingPool = (error) => ({
  async submit() {
    return { status: 'failed', error };
  },
  cancel() {}
});

test('T-POOL-T6 a pool reply failed with m.timeout becomes the row code m.timeout in a Preview, and any other failure stays pool.failed', async () => {
  for (const [error, code] of [['m.timeout', 'm.timeout'], ['crash', 'pool.failed'], ['', 'pool.failed']]) {
    const session = await settledSet(['one.xlsx']);
    const out = await startPlanRun({ mode: 'preview', now: NOW, runId: 'r1', session, pool: failingPool(error), recipe: recipe() }).promise;
    assert.equal(out.ok, true);
    assert.deepEqual(out.rows.map((r) => [r.verdict, r.reason_code]), [['failed', code]], error);
  }
});

test('T-POOL-T7 a pool reply failed with m.timeout becomes the row code m.timeout in a collect run, and any other failure stays pool.failed', async () => {
  for (const [error, code] of [['m.timeout', 'm.timeout'], ['crash', 'pool.failed']]) {
    const session = await settledSet(['one.xlsx']);
    const out = await startCollect({ session, pool: failingPool(error), now: NOW, runId: 'r1' }).promise;
    assert.equal(out.ok, true);
    const rows = out.rows.filter((r) => r.file === 'one.xlsx');
    assert.deepEqual([rows.length, rows[0].verdict, rows[0].reason_code], [1, 'failed', code], error);
  }
});

test('T-POOL-T8 the row of a file the pool stopped reads as the time limit in words', async () => {
  const session = await settledSet(['one.xlsx']);
  const out = await startPlanRun({ mode: 'preview', now: NOW, runId: 'r1', session, pool: failingPool('m.timeout'), recipe: recipe() }).promise;
  assert.equal(reasonWords(out.rows[0]), 'Stopped at the time limit');
});
