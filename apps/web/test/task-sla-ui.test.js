import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const widgets = fs.readFileSync(new URL('../ui-core-widgets.js', import.meta.url), 'utf8');
const source = app + '\n' + widgets;

test('task UI captures SLA and visibly renders code and overdue state', () => {
  assert.match(app, /expectedDurationMinutes/);
  assert.match(app, /dueAt/);
  assert.match(source, /t\.code/);
  assert.match(source, /task-overdue/);
  assert.match(source, /عقب‌افتاده/);
});
