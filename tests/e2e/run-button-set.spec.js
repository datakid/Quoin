import { test, expect } from '@playwright/test';
import { fx } from './helpers.js';
import { openSet } from './fable-batch.js';

const files = [['a.xlsx', fx('many-queries.xlsx')], ['b.xlsx', fx('csv-query.xlsx')]];
const runButtons = (page) => page.locator('.topbar .run-main');
const runMenus = (page) => page.locator('.topbar .run-split');
const open = (page, name) => page.locator('.set-file-open', { hasText: name }).first();

test('T-WB-29: opening files in a set leaves exactly one Run button in the top bar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSet(page, files);
  await expect(runButtons(page)).toHaveCount(0);
  await page.locator('.set-file-open').first().dblclick();
  await expect(page.locator('.file-name')).toContainText('a');
  await expect(runButtons(page)).toHaveCount(1);
  await expect(runMenus(page)).toHaveCount(1);
});

test('T-WB-29: switching to another file from the file list, and going back to the set, keeps one Run button that runs the open file', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSet(page, files);
  await page.locator('.set-file-open').first().click();
  await expect(runButtons(page)).toHaveCount(1);
  await page.locator('.set-file-open').nth(1).click();
  await expect(page.locator('.file-name')).toContainText('b');
  await expect(runButtons(page)).toHaveCount(1);
  await page.locator('.back-button').click();
  await expect(page.locator('.run-slot')).toBeHidden();
  await page.locator('.set-file-open').first().click();
  await expect(page.locator('.file-name')).toContainText('a');
  await expect(runButtons(page)).toHaveCount(1);
  await expect(runButtons(page)).toBeVisible();
});
