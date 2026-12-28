import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('sorting entry and exit contract tokens are published', async () => {
  const source = await readFile(new URL('../openapi/storemesh.yaml', import.meta.url), 'utf8');
  for (const token of [
    '/api/sorting/entries',
    'SORT_ENTRY_ALREADY_IN_SORTING',
    'SORT_ENTRY_DELIVERY_NOT_COMPLETED',
    'SORT_ENTRY_GRADE_MISMATCH',
    'SORT_ENTRY_REQUIRED',
    'SORTING_ENTRY',
    'SORTING_OUTPUT',
    'OTHER',
  ]) {
    assert.ok(source.includes(token), `missing ${token}`);
  }
});
