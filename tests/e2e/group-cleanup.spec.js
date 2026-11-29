import { test, expect } from '@playwright/test';
import { openApp, fx } from './helpers.js';

const row = (page, name) => page.locator(`.nav-list [role=treeitem][data-name="${name}"]`);
const popups = (page) => page.locator('body > ul.autocomplete');
const tips = (page) => page.locator('body > .signature');
const lives = (page) => page.locator('body > .ac-live');

async function openTwo(page) {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openApp(page);
  await page.setInputFiles('input[type=file]', fx('many-queries.xlsx'));
  await page.waitForSelector('.nav-list [role=treeitem][data-type=query]');
  await page.locator('.rail').evaluate((el) => {
    el.scrollTop = 0;
  });
  for (const n of ['Staging_01', 'Staging_02']) await row(page, n).dblclick();
  await expect(page.locator('.tabstrip').getByRole('tab')).toHaveCount(2);
}

test('T-WB-12b: closing a split group takes its completion list, its live region and its signature tip out of the page', async ({ page }) => {
  await openTwo(page);
  await expect(popups(page)).toHaveCount(1);
  await expect(tips(page)).toHaveCount(1);
  await expect(lives(page)).toHaveCount(1);
  await page.keyboard.press('Control+\\');
  await expect(page.locator('.editor-group')).toHaveCount(2);
  await expect(popups(page)).toHaveCount(2);
  await expect(tips(page)).toHaveCount(2);
  await expect(lives(page)).toHaveCount(2);
  await page.keyboard.press('Control+\\');
  await expect(page.locator('.editor-group')).toHaveCount(1);
  await expect(popups(page)).toHaveCount(1);
  await expect(tips(page)).toHaveCount(1);
  await expect(lives(page)).toHaveCount(1);
  await page.keyboard.press('Control+\\');
  await page.keyboard.press('Control+\\');
  await page.keyboard.press('Control+\\');
  await page.keyboard.press('Control+\\');
  await expect(page.locator('.editor-group')).toHaveCount(1);
  await expect(popups(page)).toHaveCount(1);
  await expect(tips(page)).toHaveCount(1);
  await expect(lives(page)).toHaveCount(1);
});
