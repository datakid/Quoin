import { test, expect } from '@playwright/test';
import { openApp, item, status } from './helpers.js';

test('the sample workbook opens with its queries and modules', async ({ page }) => {
  const problems = await openApp(page);
  await page.getByRole('button', { name: /^Try a sample workbook/ }).click();
  await expect(item(page, 'FinalTable')).toBeVisible();
  await expect(status(page)).toContainText('3 queries · 3 modules');
  await expect(page.locator('.file-name')).toHaveText('sample.xlsm');
  expect(problems).toEqual([]);
});

test('the drop zone and the folder card open the matching pickers', async ({ page }) => {
  await openApp(page);
  const [files] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.start-drop').click()]);
  expect(files.isMultiple()).toBe(true);
  const [folder] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /^Open a folder/ }).click()]);
  expect(await folder.element().getAttribute('webkitdirectory')).not.toBeNull();
});

test('theme and shortcuts are one click away', async ({ page }) => {
  await openApp(page);
  const theme = page.getByRole('button', { name: /^Theme: / });
  await expect(theme).toHaveText('Theme: System');
  await theme.click();
  await expect(theme).toHaveText('Theme: Light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await theme.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Shortcut sheet' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

for (const [width, height] of [[360, 640], [1366, 768]]) {
  test(`at ${width}x${height} everything on the start screen can be reached without sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openApp(page);
    await expect(page.locator('.start-art')).toBeVisible();
    expect(await page.locator('.empty').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await page.locator('.footnote').scrollIntoViewIfNeeded();
    await expect(page.locator('.footnote')).toBeInViewport();
    await page.locator('.empty img.mark').scrollIntoViewIfNeeded();
    await expect(page.locator('.empty img.mark')).toBeInViewport();
  });
}
