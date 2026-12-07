import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const widgets = fs.readFileSync(new URL('../ui-core-widgets.js', import.meta.url), 'utf8');
const source = app + '\n' + widgets;

test('blocked task cards identify the blocking exception and expose no action', () => {
  assert.match(app, /taskCardListHtml/);
  assert.match(source, /task-blocked/);
  assert.match(source, /blockingException\.type/);
  assert.match(source, /blockingException\.severity/);
  assert.match(source, /t\.status !== 'BLOCKED'/);
  const css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.task-blocked/);
});
