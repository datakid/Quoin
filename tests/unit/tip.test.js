import test from 'node:test';
import assert from 'node:assert/strict';
import { placeTip } from '../../src/ui/tip.js';

const view = { width: 1000, height: 700 };
const size = { width: 120, height: 30 };

test('T-TIP-1 a tip sits below its anchor and is centred on it', () => {
  const at = placeTip({ left: 400, top: 100, width: 40, height: 20, bottom: 120 }, size, view);
  assert.equal(at.side, 'below');
  assert.equal(at.top, 126);
  assert.equal(at.left, 360);
});

test('T-TIP-2 with no room below it goes above', () => {
  const at = placeTip({ left: 400, top: 660, width: 40, height: 20, bottom: 680 }, size, view);
  assert.equal(at.side, 'above');
  assert.equal(at.top, 660 - 6 - 30);
});

test('T-TIP-3 it never leaves the viewport sideways', () => {
  const left = placeTip({ left: 0, top: 100, width: 20, height: 20, bottom: 120 }, size, view);
  assert.equal(left.left, 8);
  const right = placeTip({ left: 990, top: 100, width: 10, height: 20, bottom: 120 }, size, view);
  assert.equal(right.left, 1000 - 8 - 120);
});

test('T-TIP-4 a tip taller than the room on both sides stays on screen at the top edge', () => {
  const at = placeTip({ left: 100, top: 10, width: 40, height: 20, bottom: 30 }, { width: 120, height: 900 }, view);
  assert.equal(at.top, 8);
});
