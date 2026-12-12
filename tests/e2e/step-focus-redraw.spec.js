import { test, expect } from '@playwright/test';
import { openApp, fx } from './helpers.js';

async function openSales(page) {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openApp(page);
  await page.setInputFiles('input[type=file]', fx('many-queries.xlsx'));
  await page.waitForSelector('.nav-list [role=treeitem][data-type=query]');
  await page.getByRole('searchbox').fill('Sales_Clean');
  await page.locator('.nav-list [role=treeitem][data-name="Sales_Clean"]').dblclick();
}

const focusedStep = (page) => page.evaluate(() => {
  const el = document.activeElement;
  const item = el && el.closest && el.closest('.step-item');
  const name = item && item.querySelector('.step-name');
  return name ? { name: name.textContent, more: el.classList.contains('step-more') } : null;
});

test('T-WB-15c: a step row that has focus keeps it when the step list is redrawn after an edit', async ({ page }) => {
  await openSales(page);
  const rows = page.locator('.step-row');
  await page.locator('.editor-wrap textarea').first().evaluate((el) => {
    el.focus();
    el.setSelectionRange(0, 0);
  });
  await page.keyboard.type(' ');
  const last = rows.nth((await rows.count()) - 1);
  const name = await last.locator('.step-name').textContent();
  await last.focus();
  await page.waitForTimeout(400);
  expect(await focusedStep(page)).toEqual({ name, more: false });
  await page.keyboard.press('Alt+Shift+ArrowUp');
  await expect(page.locator('.step-preview')).toBeVisible();
});

test('T-WB-15c: the menu button of a step keeps focus across a redraw, and a redraw does not take focus from the editor', async ({ page }) => {
  await openSales(page);
  const rows = page.locator('.step-row');
  const editor = page.locator('.editor-wrap textarea').first();
  await editor.evaluate((el) => {
    el.focus();
    el.setSelectionRange(0, 0);
  });
  await page.keyboard.type(' ');
  const item = rows.nth(1).locator('xpath=..');
  const name = await rows.nth(1).locator('.step-name').textContent();
  await item.locator('.step-more').focus();
  await page.waitForTimeout(400);
  expect(await focusedStep(page)).toEqual({ name, more: true });
  await editor.focus();
  await page.keyboard.type(' ');
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => document.activeElement.tagName)).toBe('TEXTAREA');
});
