import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join, resolve, sep, posix } from 'node:path';

const DOCS = 'docs/merge';
const TEST_FILE = /\.(spec|test)\.m?js$/;
const MARKERS = [/\.only\s*\(/, /\.skip\s*\(/, /\btest\.fixme\b/, /\bit\.todo\b/, /\{\s*skip\b/, /\{\s*todo\b/];
const ASSERT = /\b(?:expect|assert)(?:\.\w+)*\s*\(/g;
const FROZEN_DIRS = ['tests/__visual__/', 'tests/fixtures/'];

const walk = (dir, out = []) => {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    if (name === 'node_modules' || name === '.git') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
};
const rel = (root, p) => p.slice(root.length + 1).split(sep).join('/');
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const frozenPath = (r) => FROZEN_DIRS.some((d) => r.startsWith(d));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const lines = (s) => s.split('\n').filter(Boolean);

const testFiles = (root) =>
  walk(join(root, 'tests'))
    .map((p) => rel(root, p))
    .filter((r) => !frozenPath(r) && TEST_FILE.test(r));

const assertCounts = (root) => {
  const out = {};
  for (const r of testFiles(root)) {
    out[r] = (readFileSync(join(root, r), 'utf8').match(ASSERT) || []).length;
  }
  return out;
};

const markerKeys = (root) => {
  const out = [];
  for (const r of testFiles(root)) {
    for (const line of readFileSync(join(root, r), 'utf8').split('\n')) {
      if (MARKERS.some((m) => m.test(line))) out.push(`${r}\u0000${line.trim()}`);
    }
  }
  return out.sort();
};

const frozenHashes = (root) => {
  const out = {};
  for (const p of walk(join(root, 'tests'))) {
    const r = rel(root, p);
    if (frozenPath(r)) out[r] = sha(p);
  }
  return out;
};

const pwNames = (root) => {
  const res = spawnSync('npx', ['playwright', 'test', '--list'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  const out = [];
  for (const l of res.stdout.split('\n')) {
    const m = /^\s*\[(.+?)\] › (.+?):\d+:\d+ › (.*)$/.exec(l);
    if (m) out.push(`[${m[1]}] ${m[2]} › ${m[3]}`);
  }
  return out.sort();
};

const unitNames = (text) => {
  const out = [];
  for (const l of text.split(/^ℹ tests \d+/m)[0].split('\n')) {
    const m = /^\s*(?:✔|✖|﹣|\u2212)\s+(.*)$/.exec(l);
    if (!m) continue;
    const name = m[1].replace(/\s+\([\d.]+ms\)(\s+#\s*(SKIP|TODO).*)?\s*$/, '').replace(/\s+#\s*(SKIP|TODO).*$/, '');
    out.push(name);
  }
  return out.sort();
};

const unitReport = (root) => {
  const given = process.env.GUARD_UNIT_REPORT;
  if (given && existsSync(given)) return readFileSync(given, 'utf8');
  const res = spawnSync('sh', ['-c', 'node --test --test-reporter=spec tests/unit/*.test.js'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 29 });
  return res.stdout;
};

const lintCount = (root) => {
  const p = join(root, 'tests/lint/checks.js');
  if (!existsSync(p)) return 0;
  return new Set(readFileSync(p, 'utf8').match(/T-LINT-\d+/g) || []).size;
};

const CONFIG_PROBE = `
import { pathToFileURL } from 'node:url';
const cfg = (await import(pathToFileURL(process.argv[1]).href)).default;
const plain = JSON.parse(JSON.stringify(cfg, (k, v) => (v instanceof RegExp ? String(v) : v)));
process.stdout.write(JSON.stringify(plain));
`;

const configSummary = async (root) => {
  const p = ['playwright.config.js', 'playwright.config.mjs', 'playwright.config.ts'].map((f) => join(root, f)).find(existsSync);
  if (!p) return null;
  const res = spawnSync(process.execPath, ['--input-type=module', '-e', CONFIG_PROBE, p], { cwd: root, encoding: 'utf8' });
  if (res.status !== 0) return null;
  const plain = JSON.parse(res.stdout);
  return {
    timeout: plain.timeout ?? 30000,
    expectTimeout: plain.expect?.timeout ?? 5000,
    retries: plain.retries ?? 0,
    testDir: plain.testDir ?? null,
    testMatch: [].concat(plain.testMatch ?? []).sort(),
    testIgnore: [].concat(plain.testIgnore ?? []).sort(),
    projects: (plain.projects ?? []).map((q) => ({ name: q.name, testIgnore: [].concat(q.testIgnore ?? []).sort(), timeout: q.timeout ?? null })),
    lintChecks: lintCount(root)
  };
};

const IMPORT_RE = /(?:\bfrom\s*|\bimport\s*\(?\s*|new URL\(\s*)(['"])(\.{0,2}\/[^'"]+)\1/g;
const CSS_IMPORT_RE = /@import\s+(?:url\()?\s*['"]?([^'")\s;]+)/g;
const STORAGE_ALLOWED = new Set(['quoin.theme', 'quoin.recipes', 'quoin.recent']);

const reachable = (root) => {
  const seen = new Set();
  const queue = [];
  const push = (r) => {
    if (!seen.has(r) && existsSync(join(root, r))) {
      seen.add(r);
      queue.push(r);
    }
  };
  const htmlPath = join(root, 'index.html');
  const html = existsSync(htmlPath) ? readFileSync(htmlPath, 'utf8') : '';
  for (const m of html.matchAll(/(?:src|href)="([^"#?]+)"/g)) if (!/^(https?:)?\/\//.test(m[1])) push(posix.normalize(m[1].replace(/^\.?\//, '')));
  for (const f of walk(join(root, 'src', 'workers'))) push(rel(root, f));
  push('sw.js');
  while (queue.length) {
    const cur = queue.pop();
    const css = cur.endsWith('.css');
    if (!css && !/\.m?js$/.test(cur)) continue;
    const dir = cur.includes('/') ? cur.slice(0, cur.lastIndexOf('/')) : '';
    for (const m of readFileSync(join(root, cur), 'utf8').matchAll(css ? CSS_IMPORT_RE : IMPORT_RE)) {
      const spec = css ? m[1] : m[2];
      if (/^(https?:)?\/\//.test(spec) || spec.startsWith('data:')) continue;
      push(spec.startsWith('/') ? spec.slice(1) : posix.normalize(posix.join(dir, spec)));
    }
  }
  return seen;
};

const srcStyleFiles = (root) => [...walk(join(root, 'src')), ...walk(join(root, 'styles'))].map((p) => rel(root, p)).filter((r) => /\.(m?js|css)$/.test(r));

const KEYS_PROBE = `
import { pathToFileURL } from 'node:url';
const S = (await import(pathToFileURL(process.argv[1]).href)).S;
const out = [];
const walk = (o, p) => { for (const [k, v] of Object.entries(o)) { const q = p ? p + '.' + k : k; if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, q); else out.push(q); } };
walk(S, '');
process.stdout.write(JSON.stringify(out));
`;

const stringKeys = (root) => {
  const p = join(root, 'src/ui/strings.js');
  if (!existsSync(p)) return [];
  const res = spawnSync(process.execPath, ['--input-type=module', '-e', KEYS_PROBE, p], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  return res.status === 0 ? JSON.parse(res.stdout) : [];
};

const DUP_PROBE = `
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const acorn = await import(pathToFileURL(process.argv[2]).href);
const ast = acorn.parse(readFileSync(process.argv[1], 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
const found = [];
const visit = (n, path) => {
  if (!n || typeof n.type !== 'string') return;
  if (n.type === 'ObjectExpression') {
    const seen = new Set();
    for (const p of n.properties) {
      if (p.type !== 'Property') continue;
      const key = p.key.name ?? p.key.value;
      if (seen.has(key)) found.push(path + '.' + key);
      seen.add(key);
      visit(p.value, path + '.' + key);
    }
    return;
  }
  for (const k of Object.keys(n)) {
    const v = n[k];
    if (Array.isArray(v)) v.forEach((c) => visit(c, path));
    else if (v && typeof v.type === 'string') visit(v, path);
  }
};
visit(ast, 'S');
process.stdout.write(JSON.stringify(found));
`;

const duplicateStringKeys = (root) => {
  const file = join(root, 'src/ui/strings.js');
  const acorn = join(root, 'node_modules/acorn/dist/acorn.mjs');
  if (!existsSync(file) || !existsSync(acorn)) return [];
  const res = spawnSync(process.execPath, ['--input-type=module', '-e', DUP_PROBE, file, acorn], { cwd: root, encoding: 'utf8' });
  return res.status === 0 ? JSON.parse(res.stdout) : [];
};

const storageProblems = (root) => {
  const bad = [];
  const files = [...walk(join(root, 'src')).map((p) => rel(root, p)), 'index.html', 'sw.js'].filter((f) => existsSync(join(root, f)));
  for (const f of files) {
    const t = readFileSync(join(root, f), 'utf8');
    for (const m of t.matchAll(/['"`](quoin\.[A-Za-z0-9_.-]+)['"`]/g)) if (!STORAGE_ALLOWED.has(m[1])) bad.push(`${f}: storage-like key ${m[1]}`);
    if (/\bindexedDB\b|\bsessionStorage\b/.test(t)) bad.push(`${f}: indexedDB or sessionStorage`);
  }
  return bad;
};

const counts = (arr) => {
  const m = new Map();
  for (const x of arr) m.set(x, (m.get(x) || 0) + 1);
  return m;
};

const unionMax = (a, b) => {
  const out = new Map(a);
  for (const [k, v] of b) out.set(k, Math.max(out.get(k) || 0, v));
  return out;
};

const freeze = async (a) => {
  const dir = join(process.cwd(), DOCS);
  mkdirSync(dir, { recursive: true });
  const snaps = {};
  for (const label of ['main', 'fable']) {
    const root = resolve(a[label]);
    const unitText = readFileSync(resolve(a[`${label}-unit`]), 'utf8');
    snaps[label] = { root, pw: pwNames(root), unit: unitNames(unitText), asserts: assertCounts(root), markers: markerKeys(root), frozen: frozenHashes(root), config: await configSummary(root) };
    const body = [...snaps[label].pw.map((n) => `pw\t${n}`), ...snaps[label].unit.map((n) => `unit\t${n}`)].join('\n') + '\n';
    writeFileSync(join(dir, `baseline-${label}.txt`), body);
    writeFileSync(join(dir, `assert-${label}.json`), JSON.stringify(snaps[label].asserts, null, 1) + '\n');
  }
  const frozen = {};
  for (const p of new Set([...Object.keys(snaps.main.frozen), ...Object.keys(snaps.fable.frozen)])) {
    frozen[p] = { main: snaps.main.frozen[p] || null, fable: snaps.fable.frozen[p] || null };
  }
  writeFileSync(join(dir, 'frozen.json'), JSON.stringify(frozen, null, 1) + '\n');
  writeFileSync(join(dir, 'markers.json'), JSON.stringify({ main: snaps.main.markers, fable: snaps.fable.markers }, null, 1) + '\n');
  writeFileSync(join(dir, 'config.json'), JSON.stringify({ main: snaps.main.config, fable: snaps.fable.config }, null, 1) + '\n');
  const inv = {};
  const filesOf = (label) => new Set(srcStyleFiles(resolve(a[label])));
  const fm = filesOf('main');
  const ff = filesOf('fable');
  inv.mainOnly = [...fm].filter((f) => !ff.has(f)).sort();
  inv.fableOnly = [...ff].filter((f) => !fm.has(f)).sort();
  const lic = join(resolve(a.main), 'LICENSE');
  inv.licenseSha256 = existsSync(lic) ? sha(lic) : null;
  inv.stringKeys = [...new Set([...stringKeys(resolve(a.main)), ...stringKeys(resolve(a.fable))])].sort();
  writeFileSync(join(dir, 'inventory.json'), JSON.stringify(inv, null, 1) + '\n');
  const approved = join(dir, 'approved-changes.txt');
  if (!existsSync(approved)) writeFileSync(approved, '');
  console.log(`inventory: main-only=${inv.mainOnly.length} fable-only=${inv.fableOnly.length} string keys=${inv.stringKeys.length}`);
  console.log(`frozen: main pw=${snaps.main.pw.length} unit=${snaps.main.unit.length}; fable pw=${snaps.fable.pw.length} unit=${snaps.fable.unit.length}; frozen files=${Object.keys(frozen).length}`);
};

const check = async (root) => {
  const bad = [];
  const dir = join(root, DOCS);
  const need = ['baseline-main.txt', 'baseline-fable.txt', 'assert-main.json', 'assert-fable.json', 'frozen.json', 'markers.json', 'config.json'];
  for (const f of need) if (!existsSync(join(dir, f))) bad.push(`missing baseline file ${DOCS}/${f}`);
  if (bad.length) return { bad, summary: 'baselines missing' };

  const base = {};
  for (const label of ['main', 'fable']) {
    const ls = lines(readFileSync(join(dir, `baseline-${label}.txt`), 'utf8'));
    base[label] = { pw: counts(ls.filter((l) => l.startsWith('pw\t')).map((l) => l.slice(3))), unit: counts(ls.filter((l) => l.startsWith('unit\t')).map((l) => l.slice(5))) };
  }
  const approvedFile = join(dir, 'approved-changes.txt');
  const approvedLines = existsSync(approvedFile) ? lines(readFileSync(approvedFile, 'utf8')).map((l) => l.trim()).filter((l) => !l.startsWith('#')) : [];
  const approved = new Set(approvedLines.filter((l) => !/^(test|rename|keyprefix):/.test(l)));
  const okTests = new Set(approvedLines.filter((l) => l.startsWith('test:')).map((l) => l.slice(5).trim()));
  const renames = new Map(approvedLines.filter((l) => l.startsWith('rename:')).map((l) => l.slice(7).split(' => ').map((x) => x.trim())));
  const keyPrefixes = approvedLines.filter((l) => l.startsWith('keyprefix:')).map((l) => l.slice(10).split(' => ').map((x) => x.trim()));
  const wantPw = unionMax(base.main.pw, base.fable.pw);
  const wantUnit = unionMax(base.main.unit, base.fable.unit);
  const havePw = counts(pwNames(root));
  const haveUnit = counts(unitNames(unitReport(root)));
  const bare = (n) => n.replace(/^\[[^\]]+\] /, '');
  const projectOf = (n) => (/^\[([^\]]+)\] /.exec(n) || [])[1];
  for (const [n, c] of wantPw) {
    if ((havePw.get(n) || 0) >= c || okTests.has(bare(n))) continue;
    const to = renames.get(bare(n));
    if (to && (havePw.get(`[${projectOf(n)}] ${to}`) || 0) >= 1) continue;
    bad.push(`playwright test missing: ${n}`);
  }
  for (const [n, c] of wantUnit) {
    if ((haveUnit.get(n) || 0) >= c || okTests.has(n)) continue;
    const to = renames.get(n);
    if (to && (haveUnit.get(to) || 0) >= 1) continue;
    bad.push(`unit test missing: ${n}`);
  }

  const allowedMarkers = new Set(Object.values(readJson(join(dir, 'markers.json'))).flat());
  for (const k of markerKeys(root)) if (!allowedMarkers.has(k)) bad.push(`new skip/only/fixme/todo marker: ${k.replace('\u0000', ' :: ')}`);

  const am = readJson(join(dir, 'assert-main.json'));
  const af = readJson(join(dir, 'assert-fable.json'));
  const cur = assertCounts(root);
  for (const f of new Set([...Object.keys(am), ...Object.keys(af)])) {
    const want = Math.max(am[f] || 0, af[f] || 0);
    if ((cur[f] || 0) < want) bad.push(`assertions fell in ${f}: ${cur[f] || 0} < ${want}`);
  }

  const frozen = readJson(join(dir, 'frozen.json'));
  const nowFrozen = frozenHashes(root);
  for (const p of new Set([...Object.keys(frozen), ...Object.keys(nowFrozen)])) {
    if (approved.has(p)) continue;
    const e = frozen[p] || { main: null, fable: null };
    const h = nowFrozen[p] || null;
    if (e.main && e.fable && e.main !== e.fable) bad.push(`frozen file differs between the lines and is not approved: ${p}`);
    else if (!e.main && !e.fable) bad.push(`new frozen file not approved: ${p}`);
    else if (h === null) bad.push(`frozen file removed: ${p}`);
    else if (h !== (e.main || e.fable)) bad.push(`frozen file changed: ${p}`);
  }

  const cfgBase = readJson(join(dir, 'config.json'));
  const now = await configSummary(root);
  const bs = [cfgBase.main, cfgBase.fable].filter(Boolean);
  if (!now) bad.push('no playwright config');
  else {
    const maxOf = (k) => Math.max(...bs.map((b) => b[k]));
    for (const k of ['timeout', 'expectTimeout', 'retries']) if (now[k] > maxOf(k)) bad.push(`playwright ${k} raised: ${now[k]} > ${maxOf(k)}`);
    const names = new Set(now.projects.map((q) => q.name));
    for (const b of bs) for (const q of b.projects) if (!names.has(q.name)) bad.push(`playwright project removed: ${q.name}`);
    const ignores = new Set(bs.flatMap((b) => [...b.testIgnore, ...b.projects.flatMap((q) => q.testIgnore)]));
    for (const i of [...now.testIgnore, ...now.projects.flatMap((q) => q.testIgnore)]) if (!ignores.has(i)) bad.push(`playwright ignores more tests: ${i}`);
    const matches = new Set(bs.flatMap((b) => b.testMatch));
    for (const m of matches) if (!now.testMatch.includes(m)) bad.push(`playwright testMatch lost: ${m}`);
    for (const b of bs) if (b.testDir !== now.testDir) bad.push(`playwright testDir changed: ${b.testDir} -> ${now.testDir}`);
    const lintMax = Math.max(...bs.map((b) => b.lintChecks));
    if (now.lintChecks < lintMax) bad.push(`lint checks fell: ${now.lintChecks} < ${lintMax}`);
  }

  const invPath = join(dir, 'inventory.json');
  if (!existsSync(invPath)) bad.push(`missing baseline file ${DOCS}/inventory.json`);
  else {
    const inv = readJson(invPath);
    const reach = reachable(root);
    const retired = new Set(inv.retired || []);
    for (const f of [...inv.mainOnly, ...inv.fableOnly].filter((x) => !retired.has(x))) {
      if (!existsSync(join(root, f))) bad.push(`feature file missing: ${f}`);
      else if (!reach.has(f)) bad.push(`feature file not reachable from the entry points: ${f}`);
    }
    for (const k of duplicateStringKeys(root)) bad.push(`duplicate key in strings.js: ${k}`);
    const keys = new Set(stringKeys(root));
    for (const k of inv.stringKeys) {
      if (keys.has(k)) continue;
      const moved = keyPrefixes.some(([from, to]) => k.startsWith(from) && keys.has(to + k.slice(from.length)));
      if (!moved) bad.push(`string key missing: ${k}`);
    }
    const lic = join(root, 'LICENSE');
    if (!existsSync(lic)) bad.push('LICENSE missing');
    else if (inv.licenseSha256 && sha(lic) !== inv.licenseSha256) bad.push('LICENSE differs from the file on main');
    const pkgPath = join(root, 'package.json');
    if (!existsSync(pkgPath) || readJson(pkgPath).license !== 'MIT') bad.push('package.json license is not MIT');
    for (const b of storageProblems(root)) bad.push(`storage: ${b}`);
    const manPath = join(root, 'asset-manifest.json');
    if (existsSync(manPath)) {
      const listed = new Set(readJson(manPath).files);
      for (const f of reach) if (/^(src|styles)\//.test(f) && /\.(m?js|css)$/.test(f) && !listed.has(f)) bad.push(`asset-manifest.json lacks ${f}`);
    }
  }
  const summary = `playwright ${[...havePw.values()].reduce((s, v) => s + v, 0)}/${[...wantPw.values()].reduce((s, v) => s + v, 0)} unit ${[...haveUnit.values()].reduce((s, v) => s + v, 0)}/${[...wantUnit.values()].reduce((s, v) => s + v, 0)} (have/union baseline)`;
  return { bad, summary };
};

const featureReport = (a) => {
  const groups = readJson(join(DOCS, 'features.json')).groups;
  const baseUnit = lines(readFileSync(join(DOCS, 'baseline-main.txt'), 'utf8')).filter((l) => l.startsWith('unit\t')).map((l) => l.slice(5));
  const tests = new Map();
  const visit = (suite) => {
    for (const sp of suite.specs || []) {
      for (const t of sp.tests || []) {
        const last = (t.results || []).at(-1);
        const status = t.status && t.status !== 'unknown' ? t.status : last ? last.status : 'notrun';
        const key = sp.file.replace(/^.*?(e2e|a11y)\//, '$1/');
        if (!tests.has(key)) tests.set(key, []);
        tests.get(key).push({ project: t.projectName, status, file: key });
      }
    }
    for (const sub of suite.suites || []) visit(sub);
  };
  for (const s of readJson(a.pw).suites || []) visit(s);
  const unitText = readFileSync(a.unit, 'utf8').split(/^ℹ tests \d+/m)[0].split('\n');
  let failed = 0;
  let onDemandTotal = 0;
  for (const g of groups) {
    const rows = g.e2e.flatMap((f) => tests.get(f) || []);
    const onDemand = new Set(g.onDemand || []);
    const deferred = rows.filter((r) => r.status === 'skipped' && onDemand.has(r.file)).length;
    onDemandTotal += deferred;
    const bad = rows.filter((r) => r.status !== 'expected' && r.status !== 'passed' && !(r.status === 'skipped' && onDemand.has(r.file))).length;
    const missing = g.e2e.filter((f) => !tests.has(f));
    let uTotal = 0;
    let uBad = 0;
    let uMiss = 0;
    for (const id of g.unit) {
      const want = baseUnit.filter((n) => n.startsWith(id)).length;
      const got = unitText.filter((l) => new RegExp(`^\\s*(?:✔|✖|﹣)\\s+${id}`).test(l));
      uTotal += got.length;
      uBad += got.filter((l) => !/^\s*✔/.test(l)).length;
      if (got.length < want) uMiss += want - got.length;
    }
    const ok = bad === 0 && missing.length === 0 && uBad === 0 && uMiss === 0 && rows.length > 0;
    if (!ok) failed += 1;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${g.id.padEnd(3)} ${g.name} | e2e ${rows.length - bad - deferred}/${rows.length}${deferred ? ` (${deferred} skipped on demand)` : ''}${missing.length ? ` not run: ${missing.join(' ')}` : ''} | unit ${uTotal - uBad}/${uTotal}${uMiss ? ` missing ${uMiss}` : ''}`);
  }
  console.log(`${failed ? 'FEATURES FAIL' : 'FEATURES OK'} | ${groups.length - failed}/${groups.length} groups${onDemandTotal ? ` | ${onDemandTotal} skipped on demand, proved by the perf workflow and not by this report` : ''}`);
  process.exit(failed ? 1 : 0);
};

const args = process.argv.slice(2);
if (args[0] === 'features') {
  const a = {};
  for (let i = 1; i < args.length; i += 2) a[args[i].replace(/^--/, '')] = args[i + 1];
  featureReport(a);
} else if (args[0] === 'inspect') {
  const root = resolve(args[1] || '.');
  const reach = reachable(root);
  const dead = srcStyleFiles(root).filter((f) => !reach.has(f));
  console.log(`reachable=${reach.size} unreachable src/styles files=${dead.length}`);
  for (const f of dead) console.log(`  ${f}`);
  console.log(`storage problems=${storageProblems(root).length}`);
  for (const b of storageProblems(root)) console.log(`  ${b}`);
  console.log(`string keys=${stringKeys(root).length}`);
} else if (args[0] === 'freeze') {
  const a = {};
  for (let i = 1; i < args.length; i += 2) a[args[i].replace(/^--/, '')] = args[i + 1];
  await freeze(a);
} else {
  const { bad, summary } = await check(resolve(args[0] || '.'));
  for (const b of bad) console.log(`FAIL ${b}`);
  console.log(`${bad.length ? 'GUARD FAIL' : 'GUARD OK'} | ${bad.length} violations | ${summary}`);
  process.exit(bad.length ? 1 : 0);
}
