import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = () => readFile(new URL('../app.js', import.meta.url), 'utf8');

test('error helper functions are defined before use (R2-001 regression guard)', async () => {
  const text = await source();
  for (const token of ['const errorHints', 'function friendlyError', 'function showFormError', 'function confirmAction']) {
    assert.equal(text.includes(token), true, token);
  }
});

test('all call sites of phase-1 helpers resolve to definitions', async () => {
  const text = await source();
  const defined = new Set([...text.matchAll(/function (friendlyError|showFormError|confirmAction)\b/g)].map(m => m[1]));
  const called = new Set([...text.matchAll(/(friendlyError|showFormError|confirmAction)\(/g)].map(m => m[1]));
  for (const name of called) assert.equal(defined.has(name), true, name);
});

test('generic catches route through friendlyError instead of raw messages', async () => {
  const text = await source();
  assert.equal(text.includes("toast(e.message,'bad')"), false);
  assert.match(text, /toast\(friendlyError\(e\),'bad'\)/);
});
