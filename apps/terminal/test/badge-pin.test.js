import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('badge login transmits both a scanner credential and six-digit PIN', async () => {
  const [html, runtime, ui, workflows] = await Promise.all(
    ['../index.html', '../src/browser-runtime.js', '../terminal-ui.js', '../src/ui-core-workflows.js'].map((x) =>
      readFile(new URL(x, import.meta.url), 'utf8'),
    ),
  );
  assert.match(html, /name="pin"/);
  assert.match(html, /pattern="\[0-9\]\{6\}"/);
  assert.match(runtime, /body:\{badgeCode,pin,deviceId/);
  assert.match(ui, /validateBadgeLoginInput/);
  assert.match(workflows, /\^\\d\{6\}\$/);
});
