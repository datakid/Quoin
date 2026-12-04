import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (name) => readFileSync(new URL(name, root), 'utf8');

test('T-LIC-1 LICENSE is the MIT text with the holder and year beta carries', () => {
  const text = read('LICENSE');
  assert.match(text, /^MIT License\n/);
  assert.match(text, /\nCopyright \(c\) 2026 datakid\n/);
  assert.match(text, /Permission is hereby granted, free of charge, to any person obtaining a copy/);
  assert.match(text, /THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND/);
});

test('T-LIC-2 package.json names the same licence', () => {
  assert.equal(JSON.parse(read('package.json')).license, 'MIT');
});

test('T-LIC-3 the font licence texts stay beside the fonts', () => {
  assert.match(read('public/fonts/LICENSE-atkinson-hyperlegible-next.txt'), /SIL OPEN FONT LICENSE/);
  assert.match(read('public/fonts/LICENSE-commit-mono.txt'), /SIL Open Font License/);
});

test('T-LIC-4 the README ends with a License section that names LICENSE and the third-party licences', () => {
  const text = read('README.md');
  const at = text.lastIndexOf('\n## License\n');
  assert.ok(at > 0, 'README has no License section');
  const section = text.slice(at + '\n## License\n'.length).trim();
  assert.equal(section, 'MIT. See `LICENSE`. Bundled third-party components keep their own licences.');
});
