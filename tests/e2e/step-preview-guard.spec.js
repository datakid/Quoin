import { test, expect } from '@playwright/test';
import { openApp, fx } from './helpers.js';

const text = (page) => page.locator('.editor-wrap textarea').first().inputValue();
const preview = (page) => page.locator('.step-preview');

async function openPair(page) {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openApp(page);
  await page.setInputFiles('input[type=file]', fx('many-queries.xlsx'));
  await page.waitForSelector('.nav-list [role=treeitem][data-type=query]');
  const search = page.getByRole('searchbox');
  await search.fill('Sales_Clean');
  await page.locator('.nav-list [role=treeitem][data-name="Sales_Clean"]').dblclick();
  await search.fill('Staging_01');
  await page.locator('.nav-list [role=treeitem][data-name="Staging_01"]').dblclick();
  await page.getByRole('tab', { name: /^Sales_Clean/ }).click();
  const rows = page.locator('.step-row');
  await rows.nth((await rows.count()) - 1).focus();
  await page.keyboard.press('Alt+Shift+ArrowUp');
  await expect(preview(page)).toBeVisible();
}

test('T-WB-15b: a step preview closes when another tab becomes the item, so Apply cannot rewrite the wrong query', async ({ page }) => {
  await openPair(page);
  await page.keyboard.press('Alt+2');
  await expect(page.locator('.tabstrip [role=tab][aria-selected=true]')).toContainText('Staging_01');
  await expect(preview(page)).toBeHidden();
  const staging = await text(page);
  expect(staging).not.toContain('Sales_Raw');
  await page.getByRole('tab', { name: /^Sales_Clean/ }).click();
  expect(await text(page)).toContain('Sales_Raw');
  await expect(preview(page)).toBeHidden();
});

test('T-WB-15b: a step preview closes when the text changes under it, and cancelling then moving again still works', async ({ page }) => {
  await openPair(page);
  const before = await text(page);
  await page.locator('.editor-wrap textarea').first().evaluate((el) => {
    el.focus();
    el.setSelectionRange(0, 0);
  });
  await page.keyboard.type(' ');
  await expect(preview(page)).toBeHidden();
  expect(await text(page)).toBe(` ${before}`);
  const rows = page.locator('.step-row');
  await rows.nth((await rows.count()) - 1).focus();
  await page.keyboard.press('Alt+Shift+ArrowUp');
  await expect(preview(page)).toBeVisible();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(preview(page)).toBeHidden();
  await rows.nth((await rows.count()) - 1).focus();
  await page.keyboard.press('Alt+Shift+ArrowUp');
  await expect(preview(page)).toBeVisible();
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(preview(page)).toBeHidden();
  expect(await text(page)).not.toBe(` ${before}`);
});

test('T-WB-20z: the F2 rename box closes when another tab becomes the item and does not come back with it', async ({ page }) => {
  await openPair(page);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.locator('.editor-wrap textarea').first().evaluate((el) => {
    const at = el.value.indexOf('Promoted') + 2;
    el.focus();
    el.setSelectionRange(at, at);
  });
  await page.keyboard.press('F2');
  await expect(page.locator('.rename-pop')).toHaveCount(1);
  await page.keyboard.press('Alt+2');
  await expect(page.locator('.tabstrip [role=tab][aria-selected=true]')).toContainText('Staging_01');
  await expect(page.locator('.rename-pop')).toHaveCount(0);
  expect(await text(page)).not.toContain('Promoted');
  await page.getByRole('tab', { name: /^Sales_Clean/ }).click();
  expect(await text(page)).toContain('Promoted =');
  await expect(page.locator('.rename-pop')).toHaveCount(0);
});
