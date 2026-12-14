import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sampleBytes } from '../../src/core/sample-workbook.js';

test('the sample on the start screen is the example workbook, byte for byte', () => {
  const example = readFileSync(fileURLToPath(new URL('../../examples/mixed.xlsm', import.meta.url)));
  assert.equal(Buffer.compare(Buffer.from(sampleBytes()), example), 0);
});
