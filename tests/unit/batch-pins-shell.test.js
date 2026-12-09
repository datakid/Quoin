import test from 'node:test';
import assert from 'node:assert/strict';
import { runBarText, runBarProgress } from '../../src/ui/set/shell.js';

const session = (state, progress, counts = {}) => ({ state, progress, counts: () => ({ files: 0, pending: 0, ready: 0, edited: 0, skipped: 0, refused: 0, failed: 0, ...counts }) });

test('S17: the run bar says Running 0 of 0 before the first progress arrives and the counts after', () => {
  assert.equal(runBarText(session('running', null)), 'Running 0 of 0');
  assert.equal(runBarText(session('running', { done: 3, total: 7 })), 'Running 3 of 7');
});

test('S17: the progress bar has a value only while reading, or while running with progress to show', () => {
  assert.equal(runBarProgress(session('running', null)), null);
  assert.equal(runBarProgress(session('ready', { done: 3, total: 7 })), null);
  assert.deepEqual(runBarProgress(session('running', { done: 3, total: 7 })), { value: 3, max: 7 });
  assert.deepEqual(runBarProgress(session('indexing', null, { files: 5, pending: 2 })), { value: 3, max: 5 });
});
