import test from 'node:test';
import assert from 'node:assert/strict';
import { releasedFiles } from '../../src/app/outputs.js';

const index = (id, relPath) => ({ id, relPath, name: relPath.split('/').pop() });
const perFileOf = (ids) => new Map(ids.map((id, i) => [id, { bytes: new Uint8Array([i + 1]) }]));

test('S17: released files come out in folder and file name order, whatever order the indexes arrive in', () => {
  const indexes = [index('f3', 'b/z.xlsx'), index('f1', 'b/a.xlsx'), index('f2', 'a/m.xlsx')];
  const out = releasedFiles({ indexes, perFile: perFileOf(['f1', 'f2', 'f3']) });
  assert.deepEqual(out.map((f) => f.path), ['a/m.xlsx', 'b/a.xlsx', 'b/z.xlsx']);
});

test('S17: two files with the same path are ordered by id, so the same one always gets the plain name', () => {
  const perFile = perFileOf(['f1', 'f2']);
  for (const indexes of [[index('f2', 'a.xlsx'), index('f1', 'a.xlsx')], [index('f1', 'a.xlsx'), index('f2', 'a.xlsx')]]) {
    const out = releasedFiles({ indexes, perFile });
    assert.deepEqual(out.map((f) => [f.fileId, f.path]), [['f1', 'a.xlsx'], ['f2', 'a-2.xlsx']]);
  }
});
