import test from 'node:test';
import assert from 'node:assert/strict';
import { SetSession } from '../../src/app/set-session.js';

const ref = (relPath) => ({ name: relPath.split('/').pop(), relPath, size: 10, lastModified: 1000, file: new Blob([new Uint8Array(1)]) });

test('S17: a file whose reading failed is Failed even when no error came with it', () => {
  const s = new SetSession();
  s.addFiles([ref('a.xlsx')]);
  const [f] = s.list();
  s.failed(f.id, null);
  assert.equal(s.file(f.id).badge, 'failed');
  assert.equal(s.counts().failed, 1);
  assert.equal(s.counts().ready, 0);
});
