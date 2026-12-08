import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { executeTransform } from '../../src/batch/execute/transform.js';
import { fixture } from './helpers.js';

const NOW = '2026-11-14T10:00:00.000Z';

test('S14: a file warning keeps its part when it has one and carries only its code when it has none', async () => {
  const wb = await openWorkbook(fixture('pq_simple.xlsx'), 'pq_simple.xlsx');
  wb.warnings = [{ code: 'pq.unknown', part: 'xl/customXml/item1.xml' }, { code: 'pq.other' }];
  const held = await executeTransform(wb, { fileId: 'f1', actions: [], units: [] }, { compute: 'excel' }, { now: NOW, meta: { name: 'a.xlsx', relPath: 'a.xlsx' }, runId: 'r1' });
  assert.deepEqual(held.warnings, [{ code: 'pq.unknown', part: 'xl/customXml/item1.xml' }, { code: 'pq.other' }]);
  assert.equal('part' in held.warnings[1], false);
});
