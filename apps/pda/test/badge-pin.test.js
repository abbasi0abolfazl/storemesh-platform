import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('PDA badge login cannot omit the independent PIN', async () => {
  const [html, app, workflows] = await Promise.all(
    ['../index.html', '../app.js', '../ui-core-workflows.js'].map((x) =>
      readFile(new URL(x, import.meta.url), 'utf8'),
    ),
  );
  assert.match(html, /id="badgePin"/);
  assert.match(html, /pattern="\[0-9\]\{6\}"/);
  assert.match(app, /validateBadgeLoginInput/);
  assert.match(app, /deviceId/);
  assert.match(workflows, /\^\\d\{6\}\$/);
});
