import { test, expect } from '@playwright/test';
import { ext, openApp, loadFile, item, editor } from './helpers.js';

const QUERY = [
  'let',
  '    Source = #table({"A"}, {{1}, {2}}),',
  '    Added = Table.AddColumn(Source, "B", each 1),',
  '    Wide = Table.RenameColumns(Added, {{"B", "C"}})',
  'in',
  '    Table.FirstN(Wide, 5)'
].join('\n');

const row = (page) => page.locator('.nav-list [role=treeitem][data-name="StudentResults"]');
const steps = (page) => page.locator('.step-row');

async function setup(page) {
  await page.setViewportSize({ width: 1400, height: 900 });
  const problems = await openApp(page);
  await loadFile(page, ext('pq_simple.xlsx'));
  await item(page, 'StudentResults').click();
  await editor(page).fill(QUERY);
  await expect(steps(page)).toHaveCount(3);
  await expect(steps(page).nth(2)).toContainText('Wide');
  return problems;
}

async function evaluates(page) {
  await page.getByRole('button', { name: 'Evaluate steps' }).click();
  await expect(page.locator('.bead-ok')).toHaveCount(3);
}

test('T-WB-15c: a step that the in expression reads is not shown as bypassed, in the steps panel or in the rail', async ({ page }) => {
  const problems = await setup(page);
  await expect(steps(page).nth(2)).not.toContainText('Bypassed');
  await expect(row(page).locator('.badge-bypass')).toHaveCount(0);
  await evaluates(page);
  expect(problems).toEqual([]);
});

test('T-WB-15c: renaming a step in the panel renames its reader in the in expression and the query still runs', async ({ page }) => {
  await setup(page);
  await steps(page).nth(2).focus();
  await page.keyboard.press('F2');
  await page.locator('.step-rename').fill('Done');
  await page.keyboard.press('Enter');
  const text = await editor(page).inputValue();
  expect(text).toContain('Done = Table.RenameColumns(Added');
  expect(text.endsWith('Table.FirstN(Done, 5)')).toBe(true);
  await evaluates(page);
});

test('T-WB-15c: deleting that step points the in expression at the step before it and the query still runs', async ({ page }) => {
  await setup(page);
  await steps(page).nth(2).focus();
  await page.keyboard.press('Delete');
  const apply = page.getByRole('button', { name: 'Apply', exact: true });
  await expect(apply).toBeHidden();
  await expect(steps(page)).toHaveCount(2);
  expect((await editor(page).inputValue()).endsWith('Table.FirstN(Added, 5)')).toBe(true);
  await page.getByRole('button', { name: 'Evaluate steps' }).click();
  await expect(page.locator('.bead-ok')).toHaveCount(2);
});
