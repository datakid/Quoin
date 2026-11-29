import { test, expect } from '@playwright/test';
import { ext, openApp, loadFile, item, editor } from './helpers.js';

async function collapsed(page) {
  await page.setViewportSize({ width: 1400, height: 900 });
  const problems = await openApp(page);
  await loadFile(page, ext('pq_simple.xlsx'));
  await item(page, 'StudentResults').click();
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Write', exact: true }).click();
  await expect(page.locator('main[data-dock], .main[data-dock]').first()).toHaveAttribute('data-dock', 'collapsed');
  return problems;
}

test('T-WB-20y: Find and Replace open the dock when the Write preset had collapsed it, with the cursor in the find field', async ({ page }) => {
  const problems = await collapsed(page);
  await editor(page).focus();
  await page.keyboard.press('Control+Shift+f');
  await expect(page.locator('#dock-panel-find')).toBeVisible();
  await expect(page.locator('.find-input').first()).toBeFocused();
  await expect(page.locator('[data-dock]').first()).toHaveAttribute('data-dock', 'expanded');
  expect(problems).toEqual([]);
});

test('T-WB-20y: References opens the dock when it was collapsed and the dock toggle reports it expanded', async ({ page }) => {
  await collapsed(page);
  await editor(page).fill('let\n    Source = 1,\n    Next = Source\nin\n    Next');
  await editor(page).evaluate((el) => {
    el.focus();
    el.setSelectionRange(el.value.indexOf('Source') + 2, el.value.indexOf('Source') + 2);
  });
  await page.keyboard.press('Shift+F12');
  await expect(page.locator('.refs-head')).toBeVisible();
  await expect(page.locator('.refs-head')).toContainText('2 places');
  await expect(page.getByRole('button', { name: 'Collapse the result dock' })).toHaveAttribute('aria-expanded', 'true');
});
