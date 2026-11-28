import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fx, openApp, dropTree, waitForSet } from './helpers.js';

const b64 = (path) => readFileSync(path).toString('base64');
const matrix = (page) => page.getByRole('grid', { name: 'Run results' });
const report = (name, info) => { throw new Error(`PROBE ${name} ${JSON.stringify(info)}`); };

const fakeRows = (n) =>
  Array.from({ length: n }, (_, i) => ({
    run_id: 'r1', file: `book${String(i).padStart(4, '0')}.xlsx`, folder: 'east/', unit: 'book', unit_index: 1, recipe: 'collect', action: 'collect', compute: '',
    verdict: ['unchanged', 'changed', 'skipped', 'failed', 'refused', 'cancelled', 'not-released'][i % 7],
    reason_code: i % 7 >= 2 ? 'file.encrypted' : '', reason: i % 7 >= 2 ? 'This workbook is encrypted.' : '',
    old_hash: 'a'.repeat(64), new_hash: 'b'.repeat(64), output: '', verified: true, signature_removed: false, duration_ms: 1
  }));

test('probe 3b: drag with the real grid handlers', async ({ page }) => {
  await openApp(page);
  await page.evaluate((rows) => {
    window.__quoin.set.addFiles([{ name: 'a.xlsx', relPath: 'a.xlsx', size: 1, lastModified: 1, file: new Blob([new Uint8Array(1)]) }]);
    window.__quoin.shell.showResult(rows, 'report');
    const g = window.__quoin.shell.matrix.grid;
    window.__log = [];
    const note = (what, e) => { if (window.__log.length < 70) window.__log.push(`${what}:b${e && e.buttons}:drag${g.drag}:sel${g.sel ? g.sel.r2 + '-' + g.sel.c2 : 'none'}`); };
    for (const t of ['pointerdown', 'gotpointercapture', 'lostpointercapture', 'pointermove', 'pointerup', 'pointercancel']) g.el.addEventListener(t, (e) => note(`${t}@${e.target.id || e.target.className}`, e), true);
    const orig = g.el.setPointerCapture.bind(g.el);
    g.el.setPointerCapture = (id) => { try { orig(id); window.__log.push(`setPointerCapture(${id}) ok has=${g.el.hasPointerCapture(id)}`); } catch (err) { window.__log.push(`setPointerCapture(${id}) threw ${err.name}`); throw err; } };
  }, fakeRows(20));
  const cell = (r, c) => matrix(page).locator(`#gc-${r}-${c}`);
  const from = await cell(0, 0).boundingBox();
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  const to = await cell(3, 1).boundingBox();
  await page.mouse.move(to.x + 5, to.y + 5, { steps: 5 });
  const mid = await page.evaluate(() => [window.__quoin.shell.matrix.grid.drag, JSON.stringify(window.__quoin.shell.matrix.grid.sel)]);
  await page.mouse.up();
  const log = await page.evaluate(() => window.__log);
  report('3b', { mid, log });
});

test('probe 1b: reveal on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page);
  await dropTree(page, [{ name: 'books', children: [['signed.xlsm', fx('signed.xlsm')], ['mixed.xlsm', fx('mixed.xlsm')]].map(([name, path]) => ({ name, data: b64(path) })) }]);
  await waitForSet(page);
  await page.evaluate(() => {
    window.__events = [];
    const t0 = performance.now();
    const at = () => Math.round(performance.now() - t0);
    const shell = document.querySelector('.set-shell');
    shell.addEventListener('scroll', () => window.__events.push(`scroll@${at()}:${Math.round(shell.scrollTop)}`));
    const s = window.__quoin.shell;
    const orig = s.revealResult.bind(s);
    s.revealResult = () => {
      const b = shell.getBoundingClientRect();
      const r = s.result.getBoundingClientRect();
      window.__events.push(`reveal@${at()} before top${Math.round(shell.scrollTop)} sh${shell.scrollHeight} ch${shell.clientHeight} shell[${Math.round(b.top)},${Math.round(b.bottom)}] result[${Math.round(r.top)},${Math.round(r.bottom)}]`);
      orig();
      const r2 = s.result.getBoundingClientRect();
      window.__events.push(`reveal@${at()} after top${Math.round(shell.scrollTop)} result[${Math.round(r2.top)},${Math.round(r2.bottom)}]`);
    };
    window.addEventListener('error', (e) => window.__events.push(`error:${e.message}`));
    window.addEventListener('unhandledrejection', (e) => window.__events.push(`rejection:${String(e.reason && e.reason.message || e.reason)}`));
  });
  const moduleReplace = { recipe: 'inject', v: 1, inject: { target: 'module', op: 'replace', match: 'name', name: 'Module1', source: 'inline', text: 'Sub A()\r\nEnd Sub\r\n', refreshOnLoad: false } };
  await page.locator('input[aria-label="Recipe file"]').setInputFiles({ name: 'my.quoin-recipe.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(moduleReplace)) });
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await matrix(page).waitFor();
  await page.waitForTimeout(1500);
  const events = await page.evaluate(() => window.__events);
  const end = await page.evaluate(() => { const shell = document.querySelector('.set-shell'); const r = document.querySelector('.set-result').getBoundingClientRect(); return [Math.round(shell.scrollTop), Math.round(r.top), Math.round(r.bottom)]; });
  report('1b', { events, end });
});
