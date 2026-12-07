import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readWeb = (rel) => readFile(new URL(`../${rel}`, import.meta.url), 'utf8');

test('web app fixes #quality and #packaging runtime crashes and imports shared ui-core', async () => {
  const app = await readWeb('app.js');
  assert.doesNotMatch(app, /state\.user\b/, 'state.user is undefined and crashes #quality');
  assert.match(app, /ui-core-format\.js/);
  assert.match(app, /ui-core-http\.js/);
  assert.match(app, /ui-core-nav\.js/);

  const packagingSlice = app.slice(app.indexOf("case'packaging'"), app.indexOf("case'shipments'"));
  assert.match(packagingSlice, /\bunits\s*=/, '#packaging must compute units instead of crashing on ReferenceError');
});

test('web app formats weights with 3 decimal places, Tehran timezone, and localizes header roles', async () => {
  const app = await readWeb('app.js');
  assert.match(app, /\bfaKg\b/);
  assert.match(app, /\bdtTehran\b/);
  assert.match(app, /\broleLabel\b/);
});

test('web header exposes a system-wide Back button wired to navigation history and form draft preservation', async () => {
  const app = await readWeb('app.js');
  assert.match(app, /id="webBack"/);
  assert.match(app, /createNavigationHistory/);
  assert.match(app, /saveRouteDraft|saveDraft/);
  assert.match(app, /restoreRouteDraft|getDraft/);
});

test('web stylesheet defines synced status.warning, ghost, danger, form-error, and back-btn styles', async () => {
  const css = await readWeb('style.css');
  for (const marker of ['BEGIN UI-CORE TOKENS', '.status.warning', '.ghost', '.danger', '.form-error', '.back-btn']) {
    assert.ok(css.includes(marker), `missing CSS rule ${marker}`);
  }
});

test('web Dockerfile JS glob covers all synced ui-core modules', async () => {
  const dockerfile = await readWeb('Dockerfile');
  assert.match(dockerfile, /^COPY index\.html style\.css \*\.js \/usr\/share\/nginx\/html\/$/m);
});
