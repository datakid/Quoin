import { expect } from '@playwright/test';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { give, inject, openSet, previewButton, getButton, matrix, zipOf } from './fable-batch.js';

export const b64 = (bytes) => Buffer.from(bytes).toString('base64');

export const download = async (page) => {
  const [file] = await Promise.all([page.waitForEvent('download'), getButton(page).click()]);
  return zipOf(file);
};

export const reopen = (entries, path) => indexWorkbook(entries.get(path), { id: 'x', name: path.split('/').pop(), relPath: path, size: entries.get(path).length });

export const shownRow = (page, at) => page.evaluate((i) => window.__quoin.shell.matrix.grid.rowAt(i), at);

export const shownRows = (page, count) => page.evaluate((n) => Array.from({ length: n }, (_, i) => window.__quoin.shell.matrix.grid.rowAt(i)), count);

export async function previewRecipe(page, recipe) {
  await give(page, recipe);
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
}

export async function applyChain(page, name, bytes, steps) {
  let current = bytes;
  for (const step of steps) {
    await openSet(page, [[name, null, b64(current)]]);
    await previewRecipe(page, inject({ target: 'query', ...step }));
    current = (await download(page)).get(`books/${name}`);
  }
  return current;
}
