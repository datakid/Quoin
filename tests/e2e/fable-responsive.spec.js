import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ext, fx, openApp, waitForSet, dropTree } from './helpers.js';

const COUNT = 200;

async function startLongTaskLog(page) {
  await page.evaluate(() => {
    window.__longTasks = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__longTasks.push([e.startTime, Math.round(e.duration)]);
    }).observe({ type: 'longtask', buffered: true });
  });
}

const markNow = (page) => page.evaluate(() => (window.__mark = performance.now()));

const longest = (page) => page.evaluate(() => Math.max(0, ...window.__longTasks.filter(([at]) => at >= window.__mark).map(([, d]) => d)));

async function dropGenerated(page, count) {
  const data = readFileSync(ext('pq_simple.xlsx')).toString('base64');
  await page.evaluate(({ data, count }) => {
    const bin = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const kids = Array.from({ length: count }, (_, i) => {
      const name = `book${String(i).padStart(3, '0')}.xlsx`;
      return { isFile: true, isDirectory: false, name, fullPath: `/many/${name}`, file: (ok) => ok(new File([bin], name)) };
    });
    const dir = {
      isFile: false,
      isDirectory: true,
      name: 'many',
      fullPath: '/many',
      createReader() {
        let done = false;
        return { readEntries: (ok) => (done ? ok([]) : ((done = true), ok(kids))) };
      }
    };
    window.__mark = performance.now();
    const dt = new DataTransfer();
    dt.items.add(new File([], 'many'));
    const carrier = { files: dt.files, items: [{ kind: 'file', webkitGetAsEntry: () => dir }], types: ['Files'] };
    const ev = new DragEvent('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'dataTransfer', { value: carrier });
    window.dispatchEvent(ev);
  }, { data, count });
}

test('fable responsive: indexing 200 generated files leaves no main-thread task over 100 ms', async ({ page }) => {
  await openApp(page);
  await startLongTaskLog(page);
  const started = Date.now();
  await dropGenerated(page, COUNT);
  await waitForSet(page);
  expect(Date.now() - started).toBeLessThan(60000);
  await expect(page.locator('.set-file')).toHaveCount(COUNT);
  await expect(page.locator('.set-run-text')).toHaveText(`${COUNT} ready`);
  expect(await longest(page)).toBeLessThan(100);
});

test('fable responsive: the filter keeps up with typing in a set of 200 files', async ({ page }) => {
  await openApp(page);
  await dropGenerated(page, COUNT);
  await waitForSet(page);
  await startLongTaskLog(page);
  await markNow(page);
  const filter = page.getByRole('searchbox', { name: 'Filter files' });
  await filter.click();
  await page.keyboard.type('book15', { delay: 20 });
  await expect(page.locator('.set-file')).toHaveCount(10);
  await expect(page.locator('.set-count')).toHaveText(`10 of ${COUNT}`);
  const typed = await page.evaluate(async () => {
    const input = document.querySelector('.set-filter');
    const times = [];
    for (const q of ['b', 'bo', 'boo', 'book', 'book0', 'book00', 'book001']) {
      const t0 = performance.now();
      input.value = q;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      times.push(Math.round(performance.now() - t0));
    }
    return times;
  });
  expect(Math.max(...typed)).toBeLessThan(100);
  expect(await longest(page)).toBeLessThan(100);
  await expect(page.locator('.set-file')).toHaveCount(1);
});

const b64 = (path) => readFileSync(path).toString('base64');

const layoutModuleReplace = { recipe: 'inject', v: 1, inject: { target: 'module', op: 'replace', match: 'name', name: 'Module1', source: 'inline', text: 'Sub A()\r\nEnd Sub\r\n', refreshOnLoad: false } };

const layoutIssues = (page) =>
  page.evaluate(() => {
    const issues = [];
    const doc = document.documentElement;
    if (doc.scrollWidth > innerWidth) issues.push(`the page scrolls sideways: ${doc.scrollWidth} wide in ${innerWidth}`);
    const shell = document.querySelector('.set-shell');
    if (shell.scrollWidth > shell.clientWidth + 1) issues.push(`the shell scrolls sideways: ${shell.scrollWidth} wide in ${shell.clientWidth}`);
    const bounds = shell.getBoundingClientRect();
    const name = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''}${el.getAttribute('aria-label') ? `[${el.getAttribute('aria-label')}]` : ''}${el.textContent && el.children.length === 0 ? ` "${el.textContent.trim().slice(0, 24)}"` : ''}`;
    for (const sel of ['.set-files', '.set-recipe', '.set-result', '.set-detail', '.set-runbar']) {
      const el = document.querySelector(sel);
      if (!el || el.hidden || !el.getClientRects().length) continue;
      const b = el.getBoundingClientRect();
      if (b.left < bounds.left - 1 || b.right > bounds.right + 1) issues.push(`${sel} leaves the shell: ${Math.round(b.left)} to ${Math.round(b.right)} in ${Math.round(bounds.left)} to ${Math.round(bounds.right)}`);
    }
    const controls = shell.querySelectorAll('button, input, select, textarea, a[href], [role=button], [tabindex]:not([tabindex="-1"])');
    for (const el of controls) {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height || el.closest('[hidden]') || getComputedStyle(el).visibility === 'hidden') continue;
      let left = Math.max(b.left, 0);
      let right = Math.min(b.right, innerWidth);
      let top = b.top;
      let bottom = b.bottom;
      let scrolls = false;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflowY === 'auto' || cs.overflowY === 'scroll') && p !== shell) {
          scrolls = true;
          break;
        }
        const pb = p.getBoundingClientRect();
        if (cs.overflowX === 'hidden' || cs.overflowX === 'clip') {
          left = Math.max(left, pb.left);
          right = Math.min(right, pb.right);
        }
        if (cs.overflowY === 'hidden' || cs.overflowY === 'clip') {
          top = Math.max(top, pb.top);
          bottom = Math.min(bottom, pb.bottom);
        }
      }
      if (scrolls) continue;
      const shownWidth = Math.max(0, right - left);
      const shownHeight = Math.max(0, bottom - top);
      if (b.width - shownWidth > 1 || b.height - shownHeight > 1) issues.push(`${name(el)} is clipped: shows ${Math.round(shownWidth)} by ${Math.round(shownHeight)} of ${Math.round(b.width)} by ${Math.round(b.height)}`);
    }
    return issues;
  });

for (const width of [320, 375, 768]) {
  test(`fable responsive: the Set screen at ${width} px has no sideways scroll, no clipped control and no pane outside the shell`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 768 ? 1024 : 800 });
    await openApp(page);
    await dropTree(page, [{ name: 'books', children: [['signed.xlsm', fx('signed.xlsm')], ['mixed.xlsm', fx('mixed.xlsm')]].map(([name, path]) => ({ name, data: b64(path) })) }]);
    await waitForSet(page);
    expect(await layoutIssues(page), 'files loaded').toEqual([]);
    await page.locator('input[aria-label="Recipe file"]').setInputFiles({ name: 'my.quoin-recipe.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(layoutModuleReplace)) });
    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    const grid = page.getByRole('grid', { name: 'Run results' });
    await grid.waitFor();
    expect(await layoutIssues(page), 'previewed').toEqual([]);
    await grid.locator('.grid-row').filter({ hasText: 'Yes' }).first().locator('.grid-cell:not(.grid-index)').first().click();
    await page.locator('.set-detail').getByRole('region').waitFor();
    expect(await layoutIssues(page), 'row detail open').toEqual([]);
  });
}
