import { test, expect } from '@playwright/test';
import { ext, openApp, loadFile, item, editor } from './helpers.js';

const NONE = [
  'let',
  '    Source = #table({"A"}, {{1}}),',
  '    A1 = Table.AddColumn(Source, "B", each 1),',
  '    B1 = Table.AddColumn(A1, "C", each 2),',
  '    D1 = Table.AddColumn(B1, "E", each 4),',
  '    Next = D1',
  'in',
  '    Next'
].join('\n');

const ONE = NONE.replace('B1 = Table.AddColumn(A1,', 'B1 = Table.AddColumn(Source,');

const TWO = [
  'let',
  '    Source = #table({"A"}, {{1}}),',
  '    A1 = Table.AddColumn(Source, "B", each 1),',
  '    B1 = Table.AddColumn(Source, "C", each 2),',
  '    C1 = Table.AddColumn(B1, "D", each 3),',
  '    D1 = Table.AddColumn(B1, "E", each 4),',
  '    Next = D1',
  'in',
  '    Next'
].join('\n');

const row = (page) => page.locator('.nav-list [role=treeitem][data-name="StudentResults"]');

async function setup(page, text) {
  await page.setViewportSize({ width: 1400, height: 900 });
  const problems = await openApp(page);
  await loadFile(page, ext('pq_simple.xlsx'));
  await item(page, 'StudentResults').click();
  await editor(page).fill(text);
  return problems;
}

test('T-WB-11b: a navigator row counts the bypassed steps of its query, says so to a screen reader, and loses the count when the text is repaired', async ({ page }) => {
  const problems = await setup(page, TWO);
  await expect(row(page).locator('.badge-bypass')).toHaveText('2 off');
  await expect(row(page).locator('.sr-only').filter({ hasText: 'bypassed' })).toHaveText('2 steps bypassed');
  await expect(row(page).locator('.badge-bypass')).toHaveAttribute('data-tip', '2 steps bypassed');
  await editor(page).fill(NONE);
  await expect(row(page).locator('.badge-bypass')).toHaveCount(0);
  await editor(page).fill(ONE);
  await expect(row(page).locator('.badge-bypass')).toHaveText('1 off');
  await expect(row(page).locator('.sr-only').filter({ hasText: 'bypassed' })).toHaveText('1 step bypassed');
  expect(problems).toEqual([]);
});

test('T-WB-11b: bypassing a step with the B key adds the count to the row and putting it back removes it', async ({ page }) => {
  await setup(page, NONE);
  await expect(row(page).locator('.badge-bypass')).toHaveCount(0);
  const steps = page.locator('.step-row');
  await expect(steps).toHaveCount(5);
  await steps.nth(3).focus();
  await page.keyboard.press('b');
  const apply = page.getByRole('button', { name: 'Apply', exact: true });
  await expect(apply).toBeHidden();
  await expect(row(page).locator('.badge-bypass')).toHaveText('1 off');
  await expect(row(page).locator('.sr-only').filter({ hasText: 'bypassed' })).toHaveText('1 step bypassed');
  await steps.nth(3).focus();
  await page.keyboard.press('b');
  await expect(apply).toBeHidden();
  await expect(row(page).locator('.badge-bypass')).toHaveCount(0);
});

test('T-WB-11b: the count is only drawn for queries, not for macro modules, and a query that is not a let has none', async ({ page }) => {
  await setup(page, 'let\n    Source = 1\nin\n    Source');
  await expect(row(page).locator('.badge-bypass')).toHaveCount(0);
  await editor(page).fill('1 + 1');
  await expect(row(page).locator('.badge-bypass')).toHaveCount(0);
  await expect(page.locator('.nav-list [role=treeitem][data-type=module] .badge-bypass')).toHaveCount(0);
});
