import { test } from '@playwright/test';

const SIZES = [24, 28, 32, 36, 40, 60, 200, 5000];

test('probe: how each engine runs a nested repetition on a long line, in a worker and on the page', async ({ page, browserName }) => {
  test.skip(browserName === 'chromium');
  await page.goto('about:blank');
  const result = await page.evaluate(async (sizes) => {
    const body = `
      self.onmessage = (e) => {
        const out = [];
        for (const n of e.data) {
          const text = 'a'.repeat(n) + '!';
          const started = performance.now();
          let verdict;
          try {
            const found = [...text.matchAll(new RegExp('(a+)+$', 'g'))].length;
            verdict = 'ok ' + found;
          } catch (err) {
            verdict = 'threw ' + (err && err.name) + ': ' + String(err && err.message).slice(0, 80) + ' ctor=' + (err && err.constructor && err.constructor.name) + ' code=' + (err && err.code);
          }
          out.push(n + ' ' + Math.round(performance.now() - started) + 'ms ' + verdict);
          if (performance.now() - started > 4000) break;
        }
        self.postMessage(out);
      };`;
    const url = URL.createObjectURL(new Blob([body], { type: 'text/javascript' }));
    const worker = new Worker(url);
    return await new Promise((resolve) => {
      worker.onmessage = (e) => resolve(e.data);
      worker.onerror = (e) => resolve(['worker error ' + e.message]);
      worker.postMessage(sizes);
    });
  }, SIZES);
  throw new Error('PROBE ' + browserName + ' :: ' + result.join(' || '));
});
