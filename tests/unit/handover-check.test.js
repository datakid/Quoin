import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseState, stateCommit, evaluate, collect, STATE_FIELDS, AGENTS } from '../../scripts/handover-check.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const WRITER_NOTES = 'docs/fable/lanes/NOTES-writer.md';
const OWNERSHIP = { version: 1, lanes: { writer: { owns: ['src/core/pq/**', WRITER_NOTES, 'docs/fable/MESSAGES-writer.md', 'docs/fable/PROGRESS-writer.md'] }, ui: { owns: ['src/ui/grid.js', 'docs/fable/lanes/NOTES-ui.md'] }, beta: { owns: ['docs/fable/beta/**', 'docs/fable/lanes/NOTES-beta.md', 'docs/fable/MESSAGES-beta.md'] }, docs: { owns: ['README.md', 'docs/fable/lanes/NOTES-docs.md'] } } };

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd, encoding: 'utf8' }).trim();

function put(root, rel, text) {
  const p = join(root, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text);
}

function commit(work, files, message) {
  for (const [rel, text] of Object.entries(files)) put(work, rel, text);
  git(work, 'add', '-A');
  git(work, 'commit', '-q', '-m', message);
  return git(work, 'rev-parse', '--short', 'HEAD');
}

function stateText(over = {}) {
  const f = { Updated: '2026-12-02 at abc1234', Milestone: 'W4 review of the sheet gate (in progress)', 'Last green commit on my branch': 'abc1234 (lint 0, unit 0 failed)', 'Next action': 'review the sheet gate against S1 and write the findings', 'Blocked on': 'none', 'Uncommitted work': 'none', ...over };
  return `# Notes\n\n## State\n${STATE_FIELDS.filter((k) => f[k] !== null).map((k) => `${k}: ${f[k]}`).join('\n')}\n\nFree text after the block.\n`;
}

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'handover-'));
  const bare = join(dir, 'origin.git');
  const work = join(dir, 'work');
  git(dir, 'init', '-q', '--bare', '-b', 'fable', bare);
  mkdirSync(work);
  git(work, 'init', '-q', '-b', 'fable');
  git(work, 'remote', 'add', 'origin', bare);
  mkdirSync(join(work, 'scripts'));
  copyFileSync(join(repoRoot, 'scripts', 'check-ownership.mjs'), join(work, 'scripts', 'check-ownership.mjs'));
  put(work, 'docs/fable/ownership.json', JSON.stringify(OWNERSHIP));
  commit(work, { 'src/app/main.js': 'export const main = 1;\n' }, 'base');
  git(work, 'push', '-q', '-u', 'origin', 'fable');
  return { dir, work };
}

function branchReady(sb, branch, codeFile, notes, over = {}) {
  git(sb.work, 'checkout', '-q', '-b', branch);
  const code = commit(sb.work, { [codeFile]: 'export const x = 1;\n' }, 'code');
  commit(sb.work, { [notes]: stateText({ Updated: `2026-12-02 at ${code}`, ...over }) }, 'notes');
  git(sb.work, 'push', '-q', '-u', 'origin', branch);
  return code;
}

function check(sb, agent, opts = {}) {
  return evaluate(collect(sb.work, agent, { fetch: false, ...opts }));
}

function cleanup(sb) {
  rmSync(sb.dir, { recursive: true, force: true });
}

const facts = (over = {}) => ({
  agent: 'writer',
  expectedBranch: 'fable-writer',
  branch: 'fable-writer',
  head: 'abcdef0123456789',
  dirty: [],
  ahead: 0,
  behindFable: 0,
  notesPath: WRITER_NOTES,
  state: parseState(stateText()),
  stateKnown: 'abc1234',
  changedSinceState: [],
  wip: [],
  ownership: { ran: true, ok: true, detail: '3 changed files, all owned' },
  run: null,
  ...over
});

test('T-HO-1 parseState reads the six fields, joins wrapped lines, stops at the blank line and skips a template inside a code fence', () => {
  const fenced = `# Guide\n\n\`\`\`\n## State\nUpdated: <date> at <commit>\n\`\`\`\n\n${stateText({ 'Next action': 'first part' })}`;
  const parsed = parseState(fenced);
  assert.equal(parsed.found, true);
  assert.deepEqual(parsed.missing, []);
  assert.equal(parsed.fields['Next action'], 'first part');
  assert.equal(parsed.fields['Uncommitted work'], 'none');
  const wrapped = parseState('## State\nUpdated: 2026-12-02 at abc1234\nMilestone: one\n  and two\nNext action: x\n\nFree text: not a field\n');
  assert.equal(wrapped.fields.Milestone, 'one and two');
  assert.deepEqual(wrapped.missing, ['Last green commit on my branch', 'Blocked on', 'Uncommitted work']);
  const bulleted = parseState('## State\n\n- Updated: 2026-12-02 at abc1234\n- Milestone: R2 done\n* Next action: read CI\n\nMore text\n');
  assert.deepEqual(Object.keys(bulleted.fields), ['Updated', 'Milestone', 'Next action']);
  assert.equal(bulleted.fields.Milestone, 'R2 done');
  assert.equal(parseState('# Notes\n\n## Milestones\n').found, false);
  assert.equal(parseState('```\n## State\nUpdated: x\n```\n').found, false);
});

test('T-HO-2 stateCommit takes the first hash with a digit and ignores dates and plain words', () => {
  assert.equal(stateCommit({ Updated: '2026-11-30 at 5eee963' }), '5eee963');
  assert.equal(stateCommit({ Updated: '2026-12-02 after merging origin/fable 2e565ce' }), '2e565ce');
  assert.equal(stateCommit({ Updated: '2026-12-02 decade' }), null);
  assert.equal(stateCommit({}), null);
});

test('T-HO-2 stateCommit takes the hash after "at" even when it has no digit, and still ignores a plain word before it', () => {
  assert.equal(stateCommit({ Updated: '2026-12-02 at deadbee' }), 'deadbee');
  assert.equal(stateCommit({ Updated: '2026-12-02 at defaced0' }), 'defaced0');
  assert.equal(stateCommit({ Updated: 'defaced on 2026-12-02 at 1a2b3c4' }), '1a2b3c4');
  assert.equal(stateCommit({ Updated: '2026-12-02 defaced' }), null);
});

test('T-HO-3 a clean set of facts is READY and the line carries branch, commit, milestone, next action and notes file', () => {
  const r = evaluate(facts());
  assert.equal(r.ready, true);
  assert.deepEqual(r.problems, []);
  assert.match(r.line, /^HANDOVER READY \| writer \| fable-writer @ abcdef0 \| W4 review/);
  assert.match(r.line, /next: review the sheet gate against S1/);
  assert.match(r.line, /state: docs\/fable\/lanes\/NOTES-writer\.md$/);
});

test('T-HO-4 each fault alone makes the agent NOT READY and names the fault', () => {
  const cases = [
    ['wrong branch', { branch: 'fable' }, /on branch fable, writer works on fable-writer/],
    ['dirty tree', { dirty: ['?? a.js', ' M b.js'] }, /working tree not clean: 2 paths/],
    ['unpushed commits', { ahead: 2 }, /2 commits not pushed to origin\/fable-writer/],
    ['branch not on origin', { ahead: null }, /does not exist or was not fetched/],
    ['no notes file', { notesPath: null }, /notes file not found/],
    ['no State block', { state: parseState('# Notes\n') }, /has no "## State" block/],
    ['missing field', { state: parseState(stateText({ 'Blocked on': null })) }, /State block lacks: Blocked on/],
    ['placeholder next action', { state: parseState(stateText({ 'Next action': 'TBD' })) }, /"Next action" is empty or a placeholder/],
    ['short next action', { state: parseState(stateText({ 'Next action': 'go on' })) }, /"Next action" is empty or a placeholder/],
    ['uncommitted work', { state: parseState(stateText({ 'Uncommitted work': 'a patch in docs/fable/handover/x.patch' })) }, /"Uncommitted work" is not none/],
    ['state commit unknown', { stateKnown: null }, /names no commit that exists/],
    ['stale state', { changedSinceState: ['src/core/pq/x.js'] }, /State is stale: 1 file outside the notes changed after abc1234/],
    ['ownership', { ownership: { ran: true, ok: false, detail: '1 changed file not in writer: src/app/main.js: integrator' } }, /ownership: 1 changed file not in writer/],
    ['lint', { run: { lint: false, unit: true } }, /lint has findings/],
    ['unit', { run: { lint: true, unit: false } }, /unit tests fail/]
  ];
  for (const [name, over, pattern] of cases) {
    const r = evaluate(facts(over));
    assert.equal(r.ready, false, name);
    assert.equal(r.problems.length, 1, `${name}: ${r.problems.join(' / ')}`);
    assert.match(r.problems[0], pattern, name);
    assert.match(r.line, /^HANDOVER NOT READY \| writer \| fable-writer @ abcdef0 \| 1 problem$/, name);
  }
});

test('T-HO-5 WIP commits and an unmerged origin/fable are notes, not faults', () => {
  const r = evaluate(facts({ wip: ['abc1234 WIP: half of W4'], behindFable: 7 }));
  assert.equal(r.ready, true);
  assert.equal(r.info.length, 2);
  assert.match(r.info[0], /1 WIP commit pushed/);
  assert.match(r.info[1], /7 commits on origin\/fable not merged yet/);
  const onFable = evaluate(facts({ agent: 'beta', expectedBranch: 'fable', branch: 'fable', behindFable: 7, ownership: { ran: false, detail: 'x' } }));
  assert.equal(onFable.info.some((i) => /not merged yet/.test(i)), false);
});

test('T-HO-6 in a real clone a pushed, clean branch with a current State block is READY', () => {
  const sb = sandbox();
  try {
    branchReady(sb, 'fable-writer', 'src/core/pq/x.js', WRITER_NOTES);
    const r = check(sb, 'writer');
    assert.deepEqual(r.problems, []);
    assert.equal(r.ready, true);
    assert.equal(r.info.some((i) => /ownership not checked/.test(i)), false);
  } finally {
    cleanup(sb);
  }
});

test('T-HO-7 in a real clone a dirty tree, an unpushed commit, a stale State and a missing State each make it NOT READY', () => {
  const sb = sandbox();
  try {
    branchReady(sb, 'fable-writer', 'src/core/pq/x.js', WRITER_NOTES);

    put(sb.work, 'src/core/pq/y.js', 'export const y = 1;\n');
    let r = check(sb, 'writer');
    assert.equal(r.ready, false);
    assert.match(r.problems.join('\n'), /working tree not clean/);

    git(sb.work, 'add', '-A');
    git(sb.work, 'commit', '-q', '-m', 'more code');
    r = check(sb, 'writer');
    assert.match(r.problems.join('\n'), /1 commit not pushed/);
    assert.match(r.problems.join('\n'), /State is stale: 1 file outside the notes changed after/);

    git(sb.work, 'push', '-q', 'origin', 'fable-writer');
    r = check(sb, 'writer');
    assert.deepEqual(r.problems.filter((p) => !/State is stale/.test(p)), []);
    assert.equal(r.ready, false);

    const code = git(sb.work, 'rev-parse', '--short', 'HEAD');
    commit(sb.work, { [WRITER_NOTES]: stateText({ Updated: `2026-12-02 at ${code}` }) }, 'state');
    git(sb.work, 'push', '-q', 'origin', 'fable-writer');
    assert.equal(check(sb, 'writer').ready, true);

    commit(sb.work, { [WRITER_NOTES]: '# Notes\n\n## Milestones\n' }, 'state removed');
    git(sb.work, 'push', '-q', 'origin', 'fable-writer');
    r = check(sb, 'writer');
    assert.equal(r.ready, false);
    assert.match(r.problems.join('\n'), /no "## State" block/);
  } finally {
    cleanup(sb);
  }
});

test('T-HO-8 a branch that was never pushed is NOT READY', () => {
  const sb = sandbox();
  try {
    git(sb.work, 'checkout', '-q', '-b', 'fable-writer');
    const code = commit(sb.work, { 'src/core/pq/x.js': 'export const x = 1;\n' }, 'code');
    commit(sb.work, { [WRITER_NOTES]: stateText({ Updated: `2026-12-02 at ${code}` }) }, 'notes');
    const r = check(sb, 'writer');
    assert.equal(r.ready, false);
    assert.match(r.problems.join('\n'), /origin\/fable-writer does not exist/);
  } finally {
    cleanup(sb);
  }
});

test('T-HO-9 the ownership check reads the changed files of the branch against origin/fable and accepts any lane the agent holds', () => {
  const sb = sandbox();
  try {
    git(sb.work, 'checkout', '-q', '-b', 'fable-writer');
    const code = commit(sb.work, { 'src/core/pq/x.js': 'export const x = 1;\n', 'src/app/main.js': 'export const main = 2;\n' }, 'code');
    commit(sb.work, { [WRITER_NOTES]: stateText({ Updated: `2026-12-02 at ${code}` }) }, 'notes');
    git(sb.work, 'push', '-q', '-u', 'origin', 'fable-writer');
    let r = check(sb, 'writer');
    assert.equal(r.ready, false);
    assert.match(r.problems.join('\n'), /ownership: 1 changed file not in writer: src\/app\/main\.js: integrator/);

    git(sb.work, 'checkout', '-q', 'fable');
    git(sb.work, 'checkout', '-q', '-b', 'fable-trunk-handover');
    const ui = commit(sb.work, { 'src/ui/grid.js': 'export const g = 1;\n', 'README.md': 'x\n' }, 'ui and docs');
    commit(sb.work, { 'docs/fable/lanes/NOTES-docs.md': stateText({ Updated: `2026-12-02 at ${ui}` }) }, 'docs notes');
    git(sb.work, 'push', '-q', '-u', 'origin', 'fable-trunk-handover');
    r = check(sb, 'trunk');
    assert.deepEqual(r.problems, []);
    assert.equal(AGENTS.trunk.lanes.includes('docs') && AGENTS.trunk.lanes.includes('ui'), true);

    const core = commit(sb.work, { 'src/core/pq/z.js': 'export const z = 1;\n' }, 'wrong lane');
    commit(sb.work, { 'docs/fable/lanes/NOTES-docs.md': stateText({ Updated: `2026-12-02 at ${core}` }) }, 'docs notes again');
    git(sb.work, 'push', '-q', 'origin', 'fable-trunk-handover');
    r = check(sb, 'trunk');
    assert.match(r.problems.join('\n'), /ownership: 1 changed file not in ui\/docs\/harness: src\/core\/pq\/z\.js: writer/);
  } finally {
    cleanup(sb);
  }
});

test('T-HO-10 trunk reads the notes file whose State names the newer commit (the first listed on a tie), and the ui notes when only they exist; beta and the integrator on fable skip the ownership check with a note', () => {
  const sb = sandbox();
  try {
    git(sb.work, 'checkout', '-q', '-b', 'fable-trunk-handover');
    const code = commit(sb.work, { 'src/ui/grid.js': 'export const g = 1;\n' }, 'ui');
    commit(sb.work, { 'docs/fable/lanes/NOTES-ui.md': stateText({ Updated: `2026-12-02 at ${code}`, Milestone: 'U7 in progress' }) }, 'ui notes');
    git(sb.work, 'push', '-q', '-u', 'origin', 'fable-trunk-handover');
    assert.equal(collect(sb.work, 'trunk', { fetch: false }).notesPath, 'docs/fable/lanes/NOTES-ui.md');
    commit(sb.work, { 'docs/fable/lanes/NOTES-docs.md': stateText({ Updated: `2026-12-02 at ${code}`, Milestone: 'D1 done' }) }, 'docs notes');
    assert.equal(collect(sb.work, 'trunk', { fetch: false }).notesPath, 'docs/fable/lanes/NOTES-docs.md');
    const later = commit(sb.work, { 'src/ui/grid.js': 'export const g = 2;\n' }, 'more ui');
    commit(sb.work, { 'docs/fable/lanes/NOTES-ui.md': stateText({ Updated: `2026-12-02 at ${later}`, Milestone: 'U7 later' }) }, 'ui notes later');
    assert.equal(collect(sb.work, 'trunk', { fetch: false }).notesPath, 'docs/fable/lanes/NOTES-ui.md');

    git(sb.work, 'checkout', '-q', 'fable');
    const beta = commit(sb.work, { 'docs/fable/BETA-DELTA.md': 'x\n' }, 'beta ledger');
    commit(sb.work, { 'docs/fable/lanes/NOTES-beta.md': stateText({ Updated: `2026-12-02 at ${beta}`, Milestone: 'B2 in progress' }) }, 'beta notes');
    git(sb.work, 'push', '-q', 'origin', 'fable');
    const r = check(sb, 'beta');
    assert.deepEqual(r.problems, []);
    assert.equal(r.ready, true);
    assert.match(r.info.join('\n'), /ownership not checked: beta commits to fable/);
    assert.match(r.line, /^HANDOVER READY \| beta \| fable @ /);
  } finally {
    cleanup(sb);
  }
});

test('T-HO-11 the command line prints the line, lists problems and exits 0 when ready and 1 when not', () => {
  const sb = sandbox();
  try {
    branchReady(sb, 'fable-writer', 'src/core/pq/x.js', WRITER_NOTES);
    const script = join(repoRoot, 'scripts', 'handover-check.mjs');
    let res = spawnSync('node', [script, 'writer', '--no-fetch'], { cwd: sb.work, encoding: 'utf8' });
    assert.equal(res.status, 0, res.stderr);
    assert.match(res.stdout, /^HANDOVER READY \| writer \| fable-writer @ [0-9a-f]{7} \|/);
    put(sb.work, 'src/core/pq/dirty.js', 'x\n');
    res = spawnSync('node', [script, 'writer', '--no-fetch'], { cwd: sb.work, encoding: 'utf8' });
    assert.equal(res.status, 1);
    assert.match(res.stdout, /^HANDOVER NOT READY \| writer \| fable-writer @ [0-9a-f]{7} \| 1 problem\n {2}problem: working tree not clean/);
    res = spawnSync('node', [script, 'nobody'], { cwd: sb.work, encoding: 'utf8' });
    assert.equal(res.status, 2);
    assert.match(res.stdout, /usage: handover-check\.mjs/);
  } finally {
    cleanup(sb);
  }
});

test('T-HO-12 a change to the agent\'s own messages file does not make the State stale, and a change to its own notes file does not either', () => {
  const sb = sandbox();
  try {
    branchReady(sb, 'fable-writer', 'src/core/pq/x.js', WRITER_NOTES);
    commit(sb.work, { 'docs/fable/MESSAGES-writer.md': 'a message\n' }, 'message');
    git(sb.work, 'push', '-q', 'origin', 'fable-writer');
    assert.deepEqual(check(sb, 'writer').problems, []);
    commit(sb.work, { 'docs/fable/PROGRESS-writer.md': 'a line\n' }, 'progress');
    git(sb.work, 'push', '-q', 'origin', 'fable-writer');
    assert.equal(check(sb, 'writer').ready, true);
    commit(sb.work, { 'docs/fable/HANDOVER-writer.md': 'old\n' }, 'other doc');
    git(sb.work, 'push', '-q', 'origin', 'fable-writer');
    const r = check(sb, 'writer');
    assert.equal(r.ready, false);
    assert.match(r.problems.join('\n'), /State is stale: 1 file/);
  } finally {
    cleanup(sb);
  }
});

test('T-HO-13 trunk may change tests/lint/checks.js (the debt table its brief lets it edit) and no other file of the integrator', () => {
  const sb = sandbox();
  try {
    git(sb.work, 'checkout', '-q', '-b', 'fable-trunk-handover');
    put(sb.work, 'tests/lint/checks.js', 'export const x = 1;\n');
    put(sb.work, 'docs/fable/ownership.json', JSON.stringify({ ...OWNERSHIP, lanes: { ...OWNERSHIP.lanes } }));
    git(sb.work, 'add', '-A');
    git(sb.work, 'commit', '-q', '-m', 'ownership fixture');
    git(sb.work, 'checkout', '-q', 'fable');
    git(sb.work, 'merge', '-q', '--ff-only', 'fable-trunk-handover');
    git(sb.work, 'push', '-q', 'origin', 'fable');
    git(sb.work, 'checkout', '-q', 'fable-trunk-handover');
    const code = commit(sb.work, { 'tests/lint/checks.js': 'export const x = 2;\n', 'src/ui/grid.js': 'export const g = 1;\n' }, 'debt table and ui');
    commit(sb.work, { 'docs/fable/lanes/NOTES-ui.md': stateText({ Updated: `2026-12-02 at ${code}` }) }, 'ui notes');
    git(sb.work, 'push', '-q', '-u', 'origin', 'fable-trunk-handover');
    assert.deepEqual(check(sb, 'trunk').problems, []);
    const wrong = commit(sb.work, { 'src/app/main.js': 'export const main = 3;\n' }, 'integrator file');
    commit(sb.work, { 'docs/fable/lanes/NOTES-ui.md': stateText({ Updated: `2026-12-02 at ${wrong}` }) }, 'ui notes again');
    git(sb.work, 'push', '-q', 'origin', 'fable-trunk-handover');
    assert.match(check(sb, 'trunk').problems.join('\n'), /ownership: 1 changed file not in ui\/docs\/harness: src\/app\/main\.js: integrator/);
  } finally {
    cleanup(sb);
  }
});

test('T-HO-14 agent beta shares fable: a push of another lane after its State does not make it stale, a change to its own files does', () => {
  const sb = sandbox();
  try {
    const mine = commit(sb.work, { 'docs/fable/beta/DELTA.md': 'one\n' }, 'beta ledger');
    commit(sb.work, { 'docs/fable/lanes/NOTES-beta.md': stateText({ Updated: `2026-12-02 at ${mine}`, Milestone: 'B2 in progress' }) }, 'beta notes');
    git(sb.work, 'push', '-q', 'origin', 'fable');
    assert.equal(check(sb, 'beta').ready, true);
    commit(sb.work, { 'src/core/pq/merged.js': 'export const w = 1;\n', 'src/app/main.js': 'export const main = 2;\n', 'docs/fable/MESSAGES-beta.md': 'to beta\n' }, 'other lanes pushed to fable');
    git(sb.work, 'push', '-q', 'origin', 'fable');
    const after = check(sb, 'beta');
    assert.deepEqual(after.problems, []);
    commit(sb.work, { 'docs/fable/beta/DELTA.md': 'two\n' }, 'beta ledger again');
    git(sb.work, 'push', '-q', 'origin', 'fable');
    const stale = check(sb, 'beta');
    assert.equal(stale.ready, false);
    assert.match(stale.problems.join('\n'), /State is stale: 1 file outside the notes changed after .* \(docs\/fable\/beta\/DELTA\.md\)/);
  } finally {
    cleanup(sb);
  }
});

test('T-HO-15 the integrator\'s message board does not make the integrator\'s State stale', () => {
  assert.deepEqual(AGENTS.integrator.quiet, ['docs/fable/MESSAGES-integrator.md']);
  const sb = sandbox();
  try {
    const code = commit(sb.work, { 'src/app/main.js': 'export const main = 5;\n' }, 'integrator work');
    commit(sb.work, { 'docs/fable/lanes/NOTES-integrator.md': stateText({ Updated: `2026-12-03 at ${code}` }) }, 'integrator notes');
    commit(sb.work, { 'docs/fable/MESSAGES-integrator.md': 'to everyone\n' }, 'board');
    git(sb.work, 'push', '-q', 'origin', 'fable');
    assert.deepEqual(check(sb, 'integrator').problems, []);
    commit(sb.work, { 'docs/fable/ROADMAP.md': 'a row\n' }, 'roadmap');
    git(sb.work, 'push', '-q', 'origin', 'fable');
    assert.match(check(sb, 'integrator').problems.join('\n'), /State is stale: 1 file/);
  } finally {
    cleanup(sb);
  }
});
