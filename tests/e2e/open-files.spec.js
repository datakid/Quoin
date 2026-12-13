import { test, expect } from '@playwright/test';
import { openApp, loadFile, fx, item } from './helpers.js';

const broken = { name: 'broken.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from('not a workbook') };
const picker = 'input[type=file]:not([webkitdirectory])';

test('a file that cannot be opened leaves the open workbook in place and says why', async ({ page }) => {
  await openApp(page);
  await loadFile(page, fx('mixed.xlsm'));
  await expect(item(page, 'FinalTable')).toBeVisible();
  await page.setInputFiles(picker, broken);
  await expect(page.getByRole('alert').filter({ hasText: 'This is not an Excel workbook.' })).toBeVisible();
  await expect(item(page, 'FinalTable')).toBeVisible();
  await expect(page.locator('.dropzone')).toHaveCount(0);
});

test('a file that cannot be opened on the start screen shows the message there', async ({ page }) => {
  await openApp(page);
  await page.setInputFiles(picker, broken);
  await expect(page.locator('.empty .message')).toContainText('This is not an Excel workbook.');
});

test('several files chosen on the start screen open as a set', async ({ page }) => {
  await openApp(page);
  await page.setInputFiles(picker, [fx('mixed.xlsm'), fx('csv-query.xlsx')]);
  await expect(page.getByText('mixed.xlsm').first()).toBeVisible();
  await expect(page.getByText('csv-query.xlsx').first()).toBeVisible();
  await expect(page.locator('.dropzone')).toHaveCount(0);
});

test('several files chosen with a workbook open are refused and the workbook stays', async ({ page }) => {
  await openApp(page);
  await loadFile(page, fx('mixed.xlsm'));
  await page.setInputFiles(picker, [fx('mixed.xlsm'), fx('csv-query.xlsx')]);
  await expect(page.getByRole('alert').filter({ hasText: 'Choose one workbook' })).toBeVisible();
  await expect(item(page, 'FinalTable')).toBeVisible();
});
