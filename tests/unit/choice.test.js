import test from 'node:test';
import assert from 'node:assert/strict';
import { stepIndex, matchTyped, placeList } from '../../src/ui/choice.js';

test('T-CHOICE-1 arrows, Home, End and pages move by the rules of a listbox and stop at the ends', () => {
  assert.equal(stepIndex('ArrowDown', 0, 3), 1);
  assert.equal(stepIndex('ArrowDown', 2, 3), 2);
  assert.equal(stepIndex('ArrowUp', 0, 3), 0);
  assert.equal(stepIndex('Home', 2, 5), 0);
  assert.equal(stepIndex('End', 0, 5), 4);
  assert.equal(stepIndex('PageDown', 1, 30, 10), 11);
  assert.equal(stepIndex('PageDown', 25, 30, 10), 29);
  assert.equal(stepIndex('PageUp', 3, 30, 10), 0);
  assert.equal(stepIndex('ArrowDown', 0, 0), -1);
  assert.equal(stepIndex('x', 2, 5), 2);
});

test('T-CHOICE-2 typing finds the next label that starts with the text, and a repeated letter cycles', () => {
  const labels = ['ar-EG', 'de-DE', 'en-GB', 'en-US', 'fr-FR'];
  assert.equal(matchTyped(labels, 'e', 0), 2);
  assert.equal(matchTyped(labels, 'e', 2), 3);
  assert.equal(matchTyped(labels, 'ee', 2), 3);
  assert.equal(matchTyped(labels, 'eee', 3), 2);
  assert.equal(matchTyped(labels, 'en-u', 0), 3);
  assert.equal(matchTyped(labels, 'en-g', 3), 2);
  assert.equal(matchTyped(labels, 'z', 0), -1);
  assert.equal(matchTyped(labels, '', 0), -1);
  assert.equal(matchTyped([], 'a', 0), -1);
});

test('T-CHOICE-3 the list opens below when it fits and above when it does not, and stays inside the window', () => {
  const view = { width: 800, height: 600 };
  const fits = placeList({ left: 100, top: 100, bottom: 132, width: 200 }, 120, view);
  assert.equal(fits.flip, false);
  assert.equal(fits.top, 136);
  const tight = placeList({ left: 100, top: 520, bottom: 552, width: 200 }, 200, view);
  assert.equal(tight.flip, true);
  assert.equal(tight.top, 520 - 4 - 200);
  const long = placeList({ left: 100, top: 100, bottom: 132, width: 200 }, 2000, view);
  assert.equal(long.maxHeight, 320);
  const edge = placeList({ left: 700, top: 100, bottom: 132, width: 200 }, 100, view);
  assert.equal(edge.left, 800 - 8 - 200);
});
