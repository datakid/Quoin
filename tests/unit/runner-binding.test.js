import test from 'node:test';
import assert from 'node:assert/strict';
import { Runner } from '../../src/app/runner.js';

for (const method of ['run', 'runSteps', 'runMany']) {
  test(`${method} answers a rejected source request`, async () => {
    const sent = [];
    const worker = { postMessage: (m) => sent.push(m), terminate() {} };
    const runner = new Runner({ lease: () => ({ worker, release() {} }) });
    try {
      const pending = runner[method]({}, { onNeedBinding: async () => { throw new Error('read failed'); } });
      const { id } = sent[0];
      worker.onmessage({ data: { type: 'need-binding', id, kind: 'file', key: 'source' } });
      await new Promise((resolve) => setImmediate(resolve));
      assert.deepEqual(sent[1], { type: 'binding', id, key: 'source', binding: null });
      worker.onmessage({ data: { type: 'result', id, status: 'error' } });
      assert.equal((await pending).status, 'error');
      assert.equal(runner.running, false);
    } finally {
      runner.cancel();
    }
  });
}
