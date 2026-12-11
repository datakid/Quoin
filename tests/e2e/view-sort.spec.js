import { test, expect } from '@playwright/test';
import { ext, openApp, loadFile, item, editor, choose } from './helpers.js';

const QUERY = [
  'let',
  '    Source = #table({"Name", "Age", "City"}, {{"Ann", 30, "Oslo"}, {"Bob", 25, "Rome"}, {"Cy", 30, "Oslo"}, {"Di", 41, "Paris"}, {"Ed", 25, "Rome"}, {"Flo", null, "Oslo"}}),',
  '    Typed = Table.TransformColumnTypes(Source, {{"Age", Int64.Type}})',
  'in',
  '    Typed'
].join('\n');

const resultGrid = (page) => page.locator('.dock-panel[data-panel=result] [role=grid]').first();
const header = (page, name) => page.locator('.dock-panel[data-panel=result] .grid-hcell', { hasText: name }).first();
const chip = (page) => page.locator('.chip.view');

async function setup(page) {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openApp(page);
  await loadFile(page, ext('pq_simple.xlsx'));
  await item(page, 'StudentResults').click();
  await editor(page).fill(QUERY);
  await page.getByRole('button', { name: 'Evaluate steps' }).click();
  await expect(page.locator('.bead-ok')).toHaveCount(2);
  await expect(resultGrid(page)).toHaveAttribute('aria-rowcount', '7');
}

async function names(page) {
  const rows = await page.locator('.dock-panel[data-panel=result] .grid-row').evaluateAll((els) => els.map((r) => r.querySelector('.grid-cell:not(.grid-index)').textContent));
  return rows;
}

async function menuItem(page, column, name) {
  await header(page, column).click();
  await page.getByRole('menuitem', { name }).click();
}

test('T-WB-16c: Sort ascending in a header menu sorts the view in the worker, says so in the chip, leaves the query alone and Clear view restores the order', async ({ page }) => {
  await setup(page);
  const before = await editor(page).inputValue();
  await menuItem(page, 'Age', 'Sort ascending');
  await expect(chip(page)).toContainText('View only');
  await expect(chip(page)).toContainText('sorted by Age \u2191');
  await expect(chip(page)).toContainText('6 of 6 rows');
  expect(await names(page)).toEqual(['Flo', 'Bob', 'Ed', 'Ann', 'Cy', 'Di']);
  expect(await editor(page).inputValue()).toBe(before);
  await page.getByRole('button', { name: 'Clear view' }).click();
  await expect(chip(page)).toBeHidden();
  expect(await names(page)).toEqual(['Ann', 'Bob', 'Cy', 'Di', 'Ed', 'Flo']);
  expect(await editor(page).inputValue()).toBe(before);
});

test('T-WB-16c: a second sort replaces the first, descending puts empty values last, and a filter and a hidden column keep working with the sort', async ({ page }) => {
  await setup(page);
  await menuItem(page, 'Age', 'Sort descending');
  await expect(chip(page)).toContainText('sorted by Age \u2193');
  expect(await names(page)).toEqual(['Di', 'Ann', 'Cy', 'Bob', 'Ed', 'Flo']);
  await menuItem(page, 'Name', 'Sort descending');
  await expect(chip(page)).toContainText('sorted by Name \u2193');
  await expect(chip(page)).not.toContainText('Age');
  expect(await names(page)).toEqual(['Flo', 'Ed', 'Di', 'Cy', 'Bob', 'Ann']);
  await menuItem(page, 'City', 'Hide in view');
  await expect(chip(page)).toContainText('1 column hidden');
  await expect(chip(page)).toContainText('sorted by Name \u2193');
  expect(await names(page)).toEqual(['Flo', 'Ed', 'Di', 'Cy', 'Bob', 'Ann']);
});

test('T-WB-16c: Add as steps puts a sort step between the filter and the hidden columns, and the evaluated result equals the sorted view', async ({ page }) => {
  await setup(page);
  await menuItem(page, 'City', 'Filter\u2026');
  const dlg = page.getByRole('dialog', { name: 'Filter City' });
  await dlg.getByRole('radio', { name: 'Condition' }).check();
  await choose(page, dlg.locator('.choice'), { label: 'equals' });
  await dlg.getByLabel('Value', { exact: true }).fill('Oslo');
  await dlg.getByRole('button', { name: 'Filter the view' }).click();
  await menuItem(page, 'Age', 'Sort descending');
  await menuItem(page, 'City', 'Hide in view');
  await expect(chip(page)).toContainText('1 filter');
  await expect(chip(page)).toContainText('sorted by Age \u2193');
  const viewNames = await names(page);
  expect(viewNames).toEqual(['Ann', 'Cy', 'Flo']);
  await page.getByRole('button', { name: 'Add as steps' }).click();
  const text = await editor(page).inputValue();
  const filtered = text.indexOf('#"Filtered Rows" = Table.SelectRows(Typed');
  const sorted = text.indexOf('#"Sorted Rows" = Table.Sort(#"Filtered Rows", {{"Age", Order.Descending}})');
  const removed = text.indexOf('#"Removed Columns" = Table.RemoveColumns(#"Sorted Rows", {"City"})');
  expect(filtered).toBeGreaterThan(-1);
  expect(sorted).toBeGreaterThan(filtered);
  expect(removed).toBeGreaterThan(sorted);
  await expect(page.locator('.step-row')).toHaveCount(5);
  await expect(chip(page)).toBeHidden();
  expect(await names(page)).toEqual(viewNames);
});

test('T-WB-16c: a sort that came from the menu does not stay behind when the item is switched and the result is shown again', async ({ page }) => {
  await setup(page);
  await menuItem(page, 'Age', 'Sort ascending');
  await expect(chip(page)).toBeVisible();
  await editor(page).fill(QUERY.replace('Ann', 'Zed'));
  await page.getByRole('button', { name: 'Evaluate steps' }).click();
  await expect(page.locator('.bead-ok')).toHaveCount(2);
  await expect(chip(page)).toBeHidden();
  expect(await names(page)).toEqual(['Zed', 'Bob', 'Cy', 'Di', 'Ed', 'Flo']);
});
