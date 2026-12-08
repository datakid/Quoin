import { test, expect } from '@playwright/test';
import { openApp } from './helpers.js';
import { setUpSetState } from './states.js';

const contrast = (page, a, b) =>
  page.evaluate(
    ([x, y]) => {
      const parse = (css) => css.match(/[\d.]+/g).slice(0, 3).map(Number);
      const lum = (rgb) => rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      const hi = Math.max(lum(parse(x)), lum(parse(y)));
      const lo = Math.min(lum(parse(x)), lum(parse(y)));
      return (hi + 0.05) / (lo + 0.05);
    },
    [a, b]
  );

const token = (page, name) =>
  page.evaluate((n) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = `var(${n})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  }, name);

for (const scheme of ['dark', 'light']) {
  test(`fable u10: a disabled primary button is flat and plainly weaker than an enabled one in the ${scheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await openApp(page);
    await setUpSetState(page, 'ready');
    const disabled = page.locator('.btn-primary[disabled], .btn-primary[aria-disabled="true"]').first();
    await expect(disabled).toBeVisible();
    const look = await disabled.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { bg: cs.backgroundColor, ink: cs.color, opacity: cs.opacity };
    });
    expect(look.opacity).toBe('1');
    expect(look.bg).not.toBe(await token(page, '--celadon'));
    expect(await contrast(page, look.bg, await token(page, '--celadon'))).toBeGreaterThan(1.3);
    expect(await contrast(page, look.ink, look.bg)).toBeGreaterThan(4.5);
  });
}

for (const scheme of ['dark', 'light']) {
  test(`fable u10: the run bar track has an edge that reads against the page in the ${scheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await openApp(page);
    await setUpSetState(page, 'indexing');
    const bar = page.locator('.set-bar');
    await expect(bar).toBeVisible();
    const edge = await bar.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { width: cs.borderTopWidth, color: cs.borderTopColor };
    });
    expect(edge.width).toBe('1px');
    expect(await contrast(page, edge.color, await token(page, '--ground'))).toBeGreaterThanOrEqual(3);
    expect(await contrast(page, edge.color, await token(page, '--surface'))).toBeGreaterThanOrEqual(3);
  });
}

test('fable u10: the tooltip has an edge that reads against the grid in the dark theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openApp(page);
  await page.getByRole('button', { name: 'Settings' }).hover();
  const tip = page.locator('.tooltip.tip');
  await expect(tip).toBeVisible();
  const edge = await tip.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { width: cs.borderTopWidth, color: cs.borderTopColor };
  });
  expect(edge.width).toBe('1px');
  expect(await contrast(page, edge.color, await token(page, '--ground'))).toBeGreaterThanOrEqual(3);
});
