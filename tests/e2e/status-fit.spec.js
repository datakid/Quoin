import { test, expect } from '@playwright/test';
import { openApp } from './helpers.js';
import { STATES, settle } from './states.js';

const state = (id) => STATES.find((s) => s.id === id);

async function reach(browser, id, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: 'dark', reducedMotion: 'reduce', acceptDownloads: true });
  const page = await ctx.newPage();
  await openApp(page);
  await state(id).run(page);
  await settle(page);
  return { ctx, page };
}

const measure = (page) => page.evaluate(() => {
  const status = document.querySelector('#status');
  const bar = document.querySelector('.statusbar');
  const chip = status.querySelector('.chip');
  const dot = status.querySelector('.status-dot');
  const box = status.getBoundingClientRect();
  const c = chip ? chip.getBoundingClientRect() : null;
  return {
    scrollW: status.scrollWidth,
    clientW: status.clientWidth,
    barH: bar.getBoundingClientRect().height,
    barMin: parseFloat(getComputedStyle(bar).minHeight),
    chipW: c ? c.width : null,
    chipInside: c ? c.right <= box.right + 0.5 && c.left >= box.left - 0.5 : null,
    dotW: dot ? dot.getBoundingClientRect().width : null,
    text: status.textContent
  };
});

for (const id of ['05-result-10000-rows', '06-result-differs', '16-queue-run-all']) {
  test(`T-I-04b: the status line of ${id} fits its box at 390 px and the bar does not grow`, async ({ browser }) => {
    const { ctx, page } = await reach(browser, id, 390, 844);
    const m = await measure(page);
    expect(m.scrollW).toBeLessThanOrEqual(m.clientW);
    expect(m.barH).toBeLessThanOrEqual(m.barMin + 0.5);
    expect(m.text.length).toBeGreaterThan(20);
    await ctx.close();
  });
}

test('T-I-04b: the compare verdict is a small pill with an 8 px dot inside the status line at 390 px and at 1280 px', async ({ browser }) => {
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const { ctx, page } = await reach(browser, '06-result-differs', w, h);
    const m = await measure(page);
    expect(m.chipW).not.toBeNull();
    expect(m.chipW).toBeLessThan(260);
    expect(m.dotW).toBe(8);
    expect(m.chipInside).toBe(true);
    expect(m.text).toContain('Row count differs');
    await ctx.close();
  }
});

test('T-I-04b: the full status text stays in the page for a screen reader even where the line is clamped', async ({ browser }) => {
  const { ctx, page } = await reach(browser, '05-result-10000-rows', 390, 844);
  await expect(page.locator('#status')).toContainText('Columns differ from the last Excel refresh');
  const m = await measure(page);
  expect(m.text).toContain('Columns differ from the last Excel refresh');
  expect(m.text).toContain('item');
  expect(await page.locator('#status').getAttribute('role')).toBe('status');
  await ctx.close();
});
