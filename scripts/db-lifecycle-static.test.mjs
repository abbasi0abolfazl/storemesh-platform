import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyMigrations } from './db-lifecycle.mjs';
const expected=['053_a.sql','053_b.sql','054_a.sql','080_last.sql'];
test('full migration filenames remain distinct and pending suffix is reported',()=>{
  const state=classifyMigrations(expected,expected.slice(0,2));
  assert.equal(state.compatible,true);assert.deepEqual(state.pending,expected.slice(2));
});
test('unknown and non-prefix migration histories fail closed',()=>{
  assert.equal(classifyMigrations(expected,['053_a.sql','054_a.sql']).compatible,false);
  assert.deepEqual(classifyMigrations(expected,['999_unknown.sql']).unknown,['999_unknown.sql']);
});
