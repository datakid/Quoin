import { test, expect } from '@playwright/test';
import { openApp, fx } from './helpers.js';

test('T-WB-30: the palette input draws its focus ring inside the dialog and follows the dialog corners', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openApp(page);
  await page.setInputFiles('input[type=file]', fx('many-queries.xlsx'));
  await page.waitForSelector('.palette-trigger', { state: 'visible' });
  await page.keyboard.press('Control+k');
  await expect(page.locator('dialog.palette[open]')).toBeVisible();
  const input = page.locator('.palette-input');
  await expect(input).toBeFocused();
  const look = await page.evaluate(() => {
    const dialog = getComputedStyle(document.querySelector('dialog.palette'));
    const field = getComputedStyle(document.querySelector('.palette-input'));
    return {
      dialogTopLeft: dialog.borderTopLeftRadius,
      dialogTopRight: dialog.borderTopRightRadius,
      fieldTopLeft: field.borderTopLeftRadius,
      fieldTopRight: field.borderTopRightRadius,
      width: parseFloat(field.outlineWidth),
      style: field.outlineStyle,
      offset: parseFloat(field.outlineOffset)
    };
  });
  expect(look.fieldTopLeft).toBe(look.dialogTopLeft);
  expect(look.fieldTopRight).toBe(look.dialogTopRight);
  expect(look.style).not.toBe('none');
  expect(look.width).toBeGreaterThan(0);
  expect(look.offset).toBeLessThanOrEqual(-look.width);
});
