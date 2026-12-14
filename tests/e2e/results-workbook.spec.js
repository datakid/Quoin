import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { readZip } from '../../src/core/zip-read.js';
import { openApp, loadFile, fx, item, editor } from './helpers.js';

const dialog = (page) => page.getByRole('dialog', { name: 'Queries into one workbook' });
const row = (page, name) => dialog(page).locator(`.book-row[data-query="${name}"]`);
const box = (page, name) => row(page, name).getByRole('checkbox');

async function openBook(page) {
  await page.locator('.run-split').click();
  await page.getByRole('menuitem', { name: 'Run queries into one workbook' }).click();
  await expect(dialog(page)).toBeVisible();
}

async function pick(page, names) {
  await dialog(page).getByRole('checkbox', { name: 'Select all' }).uncheck();
  for (const name of names) await box(page, name).check();
}

async function sheetNames(path) {
  const entry = readZip(new Uint8Array(readFileSync(path))).entries.find((e) => e.name === 'xl/workbook.xml');
  return [...new TextDecoder().decode(await entry.read()).matchAll(/<sheet name="([^"]*)"/g)].map((m) => m[1]);
}

test.beforeEach(async ({ page }) => {
  await openApp(page);
  await loadFile(page, fx('many-queries.xlsx'));
});

async function repair(page) {
  await item(page, 'Sales_Broken').click();
  await editor(page).fill('error "boom"');
}

test('picked queries become one workbook with a sheet each, and a failed one is named and left out', async ({ page }) => {
  await repair(page);
  await openBook(page);
  await pick(page, ['Sales_Clean', 'Sales_Summary', 'Sales_Broken']);
  await row(page, 'Sales_Summary').getByRole('textbox').fill('Summary');
  await expect(dialog(page).getByRole('status')).toHaveText(/^3 of \d+ selected$/);
  await dialog(page).getByRole('button', { name: 'Run selected' }).click();
  await expect(dialog(page).getByRole('status')).toHaveText('2 of 3 ready to save.');
  await expect(row(page, 'Sales_Clean').locator('.book-note')).toHaveText(/^[\d,]+ rows?$/);
  await expect(row(page, 'Sales_Broken').locator('.book-note')).toHaveText('Left out: boom');
  await expect(row(page, 'Sales_Broken').locator('.chip')).toHaveText('edited');
  const [download] = await Promise.all([page.waitForEvent('download'), dialog(page).getByRole('button', { name: 'Download .xlsx' }).click()]);
  expect(download.suggestedFilename()).toBe('many-queries-results.xlsx');
  expect(await sheetNames(await download.path())).toEqual(['Sales_Clean', 'Summary']);
  await expect(dialog(page).getByRole('status')).toHaveText('Saved many-queries-results.xlsx with 2 sheets.');
  await expect(row(page, 'Sales_Summary').locator('.book-note')).toHaveText(/on sheet Summary$/);
  expect(page.__problems).toEqual([]);
});

test('functions cannot be picked, the choice is remembered, and Escape closes', async ({ page }) => {
  await openBook(page);
  await expect(box(page, 'fx_SalesYear')).toBeDisabled();
  await expect(row(page, 'fx_SalesYear').locator('.book-note')).toHaveText('Function, no table to save');
  await pick(page, ['Sales_Clean']);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await openBook(page);
  await expect(box(page, 'Sales_Clean')).toBeChecked();
  await expect(box(page, 'Sales_Raw')).not.toBeChecked();
});

test('a syntax error in any query is said plainly and leaves no query marked as running', async ({ page }) => {
  await openBook(page);
  await pick(page, ['Sales_Clean', 'Sales_Summary']);
  await dialog(page).getByRole('button', { name: 'Run selected' }).click();
  await expect(dialog(page).getByRole('status')).toHaveText(/^Nothing ran because a query has a syntax error: /);
  await expect(dialog(page).getByRole('button', { name: 'Download .xlsx' })).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(item(page, 'Sales_Clean').locator('[data-status]')).toHaveAttribute('data-status', 'error');
  await expect(item(page, 'Sales_Summary').locator('[data-status]')).toHaveAttribute('data-status', 'error');
});

test('a run can be stopped and then nothing is offered for saving', async ({ page }) => {
  await repair(page);
  await openBook(page);
  await box(page, 'From_File').uncheck();
  await box(page, 'From_Sql').uncheck();
  await dialog(page).getByRole('button', { name: 'Run selected' }).click();
  await dialog(page).getByRole('button', { name: 'Stop' }).click();
  await expect(dialog(page).getByRole('status')).toHaveText('Stopped. Nothing was saved.');
  await expect(dialog(page).getByRole('button', { name: 'Download .xlsx' })).toBeHidden();
});

test('the command palette opens the same dialog', async ({ page }) => {
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>one workbook');
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeVisible();
});
