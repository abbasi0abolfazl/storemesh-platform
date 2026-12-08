import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../src/core/api.ts';
import { enqueueMutation, flushQueue, loadQueue, queueIdentity } from '../src/pda/offlineQueue.ts';

// A deterministic IndexedDB and Web Locks double; real browser durability still needs separate testing.
function installStorage(t) {
  const rows = new Map();
  let next = 1;
  let created = false;
  const db = {
    createObjectStore() { return { createIndex() {} }; },
    close() {},
    transaction() {
      const tx = {};
      const invoke = fn => {
        const req = {};
        queueMicrotask(() => { req.result = fn(); tx.oncomplete(); });
        return req;
      };
      tx.objectStore = () => ({
        add(item) { return invoke(() => { const sequence = next++; rows.set(sequence, structuredClone({ ...item, sequence })); return sequence; }); },
        put(item) { return invoke(() => { rows.set(item.sequence, structuredClone(item)); return item.sequence; }); },
        delete(id) { return invoke(() => rows.delete(id)); },
        index() { return { getAll(scope) { return invoke(() => [...rows.values()].filter(item => item.scope === scope).map(item => structuredClone(item))); } }; },
      });
      return tx;
    },
  };
  const originalIndexedDB = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  t.after(() => { if (originalIndexedDB) Object.defineProperty(globalThis, 'indexedDB', originalIndexedDB); else delete globalThis.indexedDB; if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator); else delete globalThis.navigator; });
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: { open() { const req = { result: db }; queueMicrotask(() => { if (!created) { created = true; req.onupgradeneeded(); } req.onsuccess(); }); return req; } } });
  const held = new Map();
  const locks = { async request(name, fn) { const prior = held.get(name) || Promise.resolve(); let release; const done = new Promise(resolve => { release = resolve; }); held.set(name, done); await prior; try { return await fn(); } finally { release(); } } };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks } });
}

const scope = (site = 'IRAN', user = 'u1', device = 'PDA-1') => queueIdentity('https://site.test', '', site, user, device, device);

test('queue identity separates site, user and device and rejects a different token device', () => {
  assert.notEqual(scope(), scope('DUBAI'));
  assert.notEqual(scope(), scope('IRAN', 'u2'));
  assert.notEqual(scope(), scope('IRAN', 'u1', 'PDA-2'));
  assert.equal(queueIdentity('https://site.test', '', 'IRAN', 'u1', 'PDA-1', 'PDA-2'), '');
  assert.equal(queueIdentity('https://site.test', '', '', 'u1', 'PDA-1', 'PDA-1'), '');
});

test('lost response retries the original key, and concurrent flushes do not send twice', async t => {
  installStorage(t);
  await enqueueMutation(scope(), 'move', 'POST', '/api/move', { id: 1 }, 'stable-key');
  await enqueueMutation(scope('DUBAI'), 'other site', 'POST', '/api/move', {}, 'other-key');
  const calls = [];
  let lost = true;
  const api = { health: async () => ({ site: 'IRAN' }), request: async (_path, options) => { calls.push(options.idempotencyKey); if (lost) { lost = false; throw new TypeError('response lost'); } } };
  const first = await flushQueue(api, scope(), 'IRAN', () => true);
  assert.equal(first.remaining.length, 1);
  await Promise.all([flushQueue(api, scope(), 'IRAN', () => true), flushQueue(api, scope(), 'IRAN', () => true)]);
  assert.deepEqual(calls, ['stable-key', 'stable-key']);
  assert.equal((await loadQueue(scope())).length, 0);
  assert.equal((await loadQueue(scope('DUBAI'))).length, 1);
});

test('wrong site, changed user and permanent validation failures prevent unsafe replay', async t => {
  installStorage(t);
  await enqueueMutation(scope(), 'move', 'POST', '/api/move', {}, 'key');
  let calls = 0;
  const api = { health: async () => ({ site: 'DUBAI' }), request: async () => { calls++; } };
  await assert.rejects(flushQueue(api, scope(), 'IRAN', () => true));
  await assert.rejects(flushQueue(api, scope(), 'IRAN', () => false));
  assert.equal(calls, 0);
  api.health = async () => ({ site: 'IRAN' });
  api.request = async () => { calls++; throw new ApiError('invalid', { status: 422 }); };
  await flushQueue(api, scope(), 'IRAN', () => true);
  await flushQueue(api, scope(), 'IRAN', () => true);
  assert.equal(calls, 1);
  assert.equal((await loadQueue(scope()))[0].blocked, true);
});

test('an old pending mutation is blocked before the server idempotency window expires', async t => {
  installStorage(t);
  await enqueueMutation(scope(), 'move', 'POST', '/api/move', {}, 'old-key');
  const future = Date.now() + 7 * 86400000;
  t.mock.method(Date, 'now', () => future);
  let calls = 0;
  const api = { health: async () => ({ site: 'IRR' }), request: async () => { calls++; } };
  const result = await flushQueue(api, scope(), 'IRAN', () => true);
  assert.equal(calls, 0);
  assert.equal(result.remaining[0].blocked, true);
});

test('rate limits remain retryable and an expired or switched session cannot replay', async t => {
  installStorage(t);
  await enqueueMutation(scope(), 'move', 'POST', '/api/move', {}, 'key');
  let calls = 0;
  const api = { health: async () => ({ site: 'IRAN' }), request: async () => { calls++; if (calls === 1) throw new ApiError('rate limit', { status: 429 }); } };
  await flushQueue(api, scope(), 'IRAN', () => true);
  assert.notEqual((await loadQueue(scope()))[0].blocked, true);
  await assert.rejects(flushQueue(api, scope(), 'IRAN', () => false));
  assert.equal(calls, 1);
  await flushQueue(api, scope(), 'IRAN', () => true);
  assert.equal(calls, 2);
  assert.equal((await loadQueue(scope())).length, 0);
});
