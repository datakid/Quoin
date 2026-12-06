import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const STATE_FIELDS = ['Updated', 'Milestone', 'Last green commit on my branch', 'Next action', 'Blocked on', 'Uncommitted work'];

export const AGENTS = {
  trunk: {
    branch: 'fable-trunk-handover',
    notes: ['docs/fable/lanes/NOTES-docs.md', 'docs/fable/lanes/NOTES-ui.md'],
    quiet: ['docs/fable/lanes/NOTES-harness.md', 'docs/fable/MESSAGES-trunk.md'],
    allow: ['tests/lint/checks.js'],
    lanes: ['ui', 'docs', 'harness']
  },
  writer: {
    branch: 'fable-writer',
    notes: ['docs/fable/lanes/NOTES-writer.md'],
    quiet: ['docs/fable/MESSAGES-writer.md', 'docs/fable/PROGRESS-writer.md'],
    allow: [],
    lanes: ['writer']
  },
  scope: {
    branch: 'fable-scope',
    notes: ['docs/fable/lanes/NOTES-scope.md'],
    quiet: ['docs/fable/MESSAGES-scope.md', 'docs/fable/PROGRESS-scope.md'],
    allow: [],
    lanes: ['scope']
  },
  review: {
    branch: 'fable-review',
    notes: ['docs/fable/lanes/NOTES-review.md'],
    quiet: ['docs/fable/MESSAGES-review.md'],
    allow: [],
    lanes: ['review']
  },
  beta: {
    branch: 'fable',
    notes: ['docs/fable/lanes/NOTES-beta.md'],
    quiet: ['docs/fable/MESSAGES-beta.md'],
    allow: [],
    lanes: ['beta'],
    sharesTrunk: true,
    staleOnlyOwn: true
  },
  integrator: {
    branch: 'fable',
    notes: ['docs/fable/lanes/NOTES-integrator.md'],
    quiet: ['docs/fable/MESSAGES-integrator.md'],
    allow: [],
    lanes: [],
    sharesTrunk: true
  }
};

const PLACEHOLDER = /^(|tbd|todo|\.\.\.|n\/a|-|none|nothing)$/i;

export function parseState(text) {
  const lines = text.split('\n');
  let fenced = false;
  let start = -1;
  for (let i = 0; i < lines.length && start < 0; i += 1) {
    if (/^```/.test(lines[i])) fenced = !fenced;
    else if (!fenced && /^##\s+State\s*$/.test(lines[i])) start = i;
  }
  if (start < 0) return { found: false, fields: {}, missing: [...STATE_FIELDS] };
  const fields = {};
  let current = null;
  for (let i = start + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^#{1,6}\s/.test(line)) break;
    const m = /^(?:[-*]\s+)?([A-Za-z][A-Za-z ]*):\s*(.*)$/.exec(line);
    if (m && STATE_FIELDS.includes(m[1])) {
      current = m[1];
      fields[current] = m[2].trim();
    } else if (line.trim() === '') {
      if (current) break;
    } else if (current && /^\s/.test(line)) {
      fields[current] = `${fields[current]} ${line.trim()}`;
    } else if (current) {
      break;
    }
  }
  const missing = STATE_FIELDS.filter((f) => fields[f] === undefined);
  return { found: true, fields, missing };
}

export function stateCommit(fields) {
  const updated = fields.Updated || '';
  const named = /\bat\s+([0-9a-f]{7,40})\b/.exec(updated);
  if (named) return named[1];
  const m = /\b(?=[0-9a-f]*\d)([0-9a-f]{7,40})\b/.exec(updated);
  return m ? m[1] : null;
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function evaluate(facts) {
  const problems = [];
  const info = [];
  const { agent, expectedBranch, branch, head, dirty, ahead, behindFable, notesPath, state, stateKnown, changedSinceState, wip, ownership, run } = facts;

  if (branch !== expectedBranch) problems.push(`on branch ${branch}, ${agent} works on ${expectedBranch}`);
  if (dirty.length) problems.push(`working tree not clean: ${dirty.length} path${dirty.length === 1 ? '' : 's'} (${clip(dirty.slice(0, 3).join(', '), 120)})`);
  if (ahead === null) problems.push(`origin/${expectedBranch} does not exist or was not fetched`);
  else if (ahead > 0) problems.push(`${ahead} commit${ahead === 1 ? '' : 's'} not pushed to origin/${expectedBranch}`);

  if (!notesPath) {
    problems.push('notes file not found');
  } else if (!state.found) {
    problems.push(`${notesPath} has no "## State" block`);
  } else {
    if (state.missing.length) problems.push(`State block lacks: ${state.missing.join(', ')}`);
    const next = state.fields['Next action'];
    if (next !== undefined && (PLACEHOLDER.test(next.trim()) || next.trim().length < 12)) problems.push('State "Next action" is empty or a placeholder');
    const uncommitted = state.fields['Uncommitted work'];
    if (uncommitted !== undefined && !/^none\b/i.test(uncommitted.trim())) problems.push(`State "Uncommitted work" is not none: ${clip(uncommitted, 100)}`);
    if (state.fields.Updated !== undefined) {
      if (!stateKnown) problems.push('State "Updated" names no commit that exists in this clone');
      else if (changedSinceState.length) problems.push(`State is stale: ${changedSinceState.length} file${changedSinceState.length === 1 ? '' : 's'} outside the notes changed after ${stateKnown} (${clip(changedSinceState.slice(0, 3).join(', '), 120)})`);
    }
  }

  if (wip.length) info.push(`${wip.length} WIP commit${wip.length === 1 ? '' : 's'} pushed: ${clip(wip.slice(0, 2).join('; '), 120)}`);
  if (behindFable > 0 && expectedBranch !== 'fable') info.push(`${behindFable} commit${behindFable === 1 ? '' : 's'} on origin/fable not merged yet (merge before the next milestone, not needed to hand over)`);
  if (ownership && ownership.ran && !ownership.ok) problems.push(`ownership: ${clip(ownership.detail, 200)}`);
  if (ownership && !ownership.ran) info.push(`ownership not checked: ${ownership.detail}`);
  if (run) {
    if (!run.lint) problems.push('lint has findings');
    if (!run.unit) problems.push('unit tests fail');
  }

  const ready = problems.length === 0;
  const fields = state.fields || {};
  const where = `${expectedBranch} @ ${head.slice(0, 7)}`;
  const line = ready
    ? `HANDOVER READY | ${agent} | ${where} | ${clip(fields.Milestone || '', 140)} | next: ${clip(fields['Next action'] || '', 160)} | blocked: ${clip(fields['Blocked on'] || 'none', 80)} | state: ${notesPath}`
    : `HANDOVER NOT READY | ${agent} | ${where} | ${problems.length} problem${problems.length === 1 ? '' : 's'}`;
  return { ready, problems, info, line };
}

function git(cwd, args, { allowFail = false } = {}) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (e) {
    if (allowFail) return null;
    throw e;
  }
}

function lines(text) {
  return text ? text.split('\n').filter(Boolean) : [];
}

function commitOf(cwd, hash) {
  return hash ? git(cwd, ['rev-parse', '--verify', `${hash}^{commit}`], { allowFail: true }) : null;
}

function pickNotes(cwd, candidates) {
  const present = candidates.filter((p) => existsSync(join(cwd, p)));
  const found = present
    .map((p) => ({ p, commit: null, state: parseState(readFileSync(join(cwd, p), 'utf8')) }))
    .filter((c) => c.state.found);
  if (!found.length) return present[0] || null;
  for (const c of found) c.commit = commitOf(cwd, stateCommit(c.state.fields));
  let best = found[0];
  for (const c of found.slice(1)) {
    const newer = c.commit && (!best.commit || (c.commit !== best.commit && git(cwd, ['merge-base', '--is-ancestor', best.commit, c.commit], { allowFail: true }) !== null));
    if (newer) best = c;
  }
  return best.p;
}

function ownersOf(cwd, files) {
  const script = join(cwd, 'scripts', 'check-ownership.mjs');
  if (!existsSync(script)) return null;
  const rows = [];
  for (let i = 0; i < files.length; i += 150) {
    const res = spawnSync('node', [script, 'who', ...files.slice(i, i + 150)], { cwd, encoding: 'utf8' });
    for (const row of lines(res.stdout)) {
      const at = row.lastIndexOf(': ');
      rows.push({ row, file: row.slice(0, at), owners: row.slice(at + 2).split(', ') });
    }
  }
  return rows;
}

function checkOwnership(cwd, agent, def) {
  if (def.sharesTrunk) return { ran: false, detail: `${agent} commits to fable; run check-ownership who on your files` };
  if (!existsSync(join(cwd, 'scripts', 'check-ownership.mjs'))) return { ran: false, detail: 'scripts/check-ownership.mjs is not in this clone' };
  const base = git(cwd, ['rev-parse', '--verify', 'origin/fable'], { allowFail: true });
  if (!base) return { ran: false, detail: 'origin/fable is not fetched' };
  const changed = lines(git(cwd, ['diff', '--name-only', 'origin/fable...HEAD']));
  const foreign = ownersOf(cwd, changed).filter((r) => !def.allow.includes(r.file) && !r.owners.some((o) => def.lanes.includes(o))).map((r) => r.row);
  if (foreign.length) return { ran: true, ok: false, detail: `${foreign.length} changed file${foreign.length === 1 ? '' : 's'} not in ${def.lanes.join('/')}: ${foreign.slice(0, 3).join('; ')}` };
  return { ran: true, ok: true, detail: `${changed.length} changed files, all owned` };
}

function runSuites(cwd) {
  const lint = spawnSync('node', ['tests/lint/run.js'], { cwd, encoding: 'utf8' });
  const files = readdirSync(join(cwd, 'tests', 'unit')).filter((f) => f.endsWith('.test.js')).map((f) => join('tests', 'unit', f));
  const unit = spawnSync('node', ['--test', ...files], { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  return { lint: lint.status === 0, unit: unit.status === 0 };
}

export function collect(cwd, agent, { fetch = true, notes = null, run = false } = {}) {
  const def = AGENTS[agent];
  if (!def) throw new Error(`unknown agent ${agent}; one of ${Object.keys(AGENTS).join(', ')}`);
  if (fetch) git(cwd, ['fetch', '--quiet', 'origin'], { allowFail: true });
  const branch = git(cwd, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const head = git(cwd, ['rev-parse', 'HEAD']);
  const dirty = lines(git(cwd, ['status', '--porcelain']));
  const remote = git(cwd, ['rev-parse', '--verify', `origin/${def.branch}`], { allowFail: true });
  const ahead = remote ? Number(git(cwd, ['rev-list', '--count', `origin/${def.branch}..HEAD`])) : null;
  const hasFable = git(cwd, ['rev-parse', '--verify', 'origin/fable'], { allowFail: true });
  const behindFable = hasFable ? Number(git(cwd, ['rev-list', '--count', 'HEAD..origin/fable'])) : 0;
  const notesPath = notes || pickNotes(cwd, def.notes);
  const state = notesPath && existsSync(join(cwd, notesPath)) ? parseState(readFileSync(join(cwd, notesPath), 'utf8')) : { found: false, fields: {}, missing: [...STATE_FIELDS] };
  const hash = stateCommit(state.fields);
  let stateKnown = null;
  let changedSinceState = [];
  if (hash) {
    const full = git(cwd, ['rev-parse', '--verify', `${hash}^{commit}`], { allowFail: true });
    const ancestor = full && git(cwd, ['merge-base', '--is-ancestor', full, 'HEAD'], { allowFail: true }) !== null;
    if (ancestor) {
      stateKnown = hash;
      const own = new Set([...def.notes, ...def.quiet]);
      changedSinceState = lines(git(cwd, ['diff', '--name-only', `${full}..HEAD`])).filter((f) => !own.has(f));
      if (def.staleOnlyOwn) {
        const rows = ownersOf(cwd, changedSinceState);
        if (rows) changedSinceState = rows.filter((r) => r.owners.some((o) => def.lanes.includes(o))).map((r) => r.file);
      }
    }
  }
  const base = hasFable && def.branch !== 'fable' ? 'origin/fable' : remote ? `origin/${def.branch}` : null;
  const wip = base ? lines(git(cwd, ['log', '--format=%h %s', `${base}..HEAD`], { allowFail: true })).filter((l) => /^\S+ WIP:/.test(l)) : [];
  const ownership = checkOwnership(cwd, agent, def);
  return {
    agent,
    expectedBranch: def.branch,
    branch,
    head,
    dirty,
    ahead,
    behindFable,
    notesPath,
    state,
    stateKnown,
    changedSinceState,
    wip,
    ownership,
    run: run ? runSuites(cwd) : null
  };
}

function main(argv) {
  const args = argv.filter((a) => !a.startsWith('--'));
  const flag = (name) => argv.includes(`--${name}`);
  const at = argv.indexOf('--notes');
  const notes = at >= 0 ? argv[at + 1] : null;
  const agent = args.find((a) => a !== notes);
  if (!agent || !AGENTS[agent]) {
    console.log('usage: handover-check.mjs <trunk|writer|scope|review|beta|integrator> [--notes <file>] [--no-fetch] [--run]');
    return 2;
  }
  const cwd = git(process.cwd(), ['rev-parse', '--show-toplevel']);
  const result = evaluate(collect(cwd, agent, { fetch: !flag('no-fetch'), notes, run: flag('run') }));
  console.log(result.line);
  for (const p of result.problems) console.log(`  problem: ${p}`);
  for (const i of result.info) console.log(`  note: ${i}`);
  return result.ready ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(main(process.argv.slice(2)));
