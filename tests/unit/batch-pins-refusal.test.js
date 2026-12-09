import test from 'node:test';
import assert from 'node:assert/strict';
import { REFUSAL_CODES, refusalFor } from '../../src/batch/index/refusal.js';
import { QuoinError } from '../../src/core/errors.js';
import { ERRORS } from '../../src/ui/strings.js';

test('S17: every code a file can be refused with has words for it and is given back as itself', () => {
  assert.ok(REFUSAL_CODES.length > 0);
  for (const code of REFUSAL_CODES) {
    assert.ok(ERRORS[code], code);
    assert.equal(refusalFor(new QuoinError(code)), code, code);
  }
});
