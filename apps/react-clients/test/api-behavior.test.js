import test from 'node:test';
import assert from 'node:assert/strict';
import { apiRequest, detectDeploymentPrefix, resolveApiBase, resolveCloudBase } from '../src/core/api.ts';

test('mutation carries caller idempotency key and unwraps data', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ data: { id: 'one' } }), { headers: { 'content-type': 'application/json' } });
  });
  const result = await apiRequest('', '/api/items', 'token', { method: 'POST', body: { value: 2 }, idempotencyKey: 'same-key' });
  assert.deepEqual(result, { id: 'one' });
  assert.equal(calls[0].init.headers['Idempotency-Key'], 'same-key');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer token');
});

test('rejects HTML fallback, malformed JSON and server validation errors', async (t) => {
  const replies = [
    new Response('<html>fallback</html>', { headers: { 'content-type': 'text/html' } }),
    new Response('{broken', { headers: { 'content-type': 'application/json' } }),
    new Response(JSON.stringify({ message: 'invalid', errorCode: 'INVALID' }), { status: 422, headers: { 'content-type': 'application/json' } }),
  ];
  t.mock.method(globalThis, 'fetch', async () => replies.shift());
  await assert.rejects(apiRequest('', '/api/items', ''), { code: 'INVALID_RESPONSE' });
  await assert.rejects(apiRequest('', '/api/items', ''), { code: 'INVALID_RESPONSE' });
  await assert.rejects(apiRequest('', '/api/items', ''), { code: 'INVALID', status: 422 });
});


test('direct frontend services use their declared same-origin API proxy on any port', (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {
    querySelector: selector => selector === 'meta[name="storemesh-api-proxy"]' ? { getAttribute: name => name === 'content' ? 'same-origin' : null } : null,
  } });
  t.after(() => previous ? Object.defineProperty(globalThis, 'document', previous) : delete globalThis.document);
  assert.equal(resolveApiBase({ getItem: () => null }), '');
  assert.equal(resolveApiBase({ getItem: () => 'https://configured.example/' }), 'https://configured.example');
});

test('detects /dev deployment subpath and uses same-origin HTTPS proxy without hardcoded ports', (t) => {
  assert.equal(detectDeploymentPrefix('/dev'), '/dev');
  assert.equal(detectDeploymentPrefix('/dev/terminal/'), '/dev');
  assert.equal(detectDeploymentPrefix('/development/terminal/'), '');
  assert.equal(detectDeploymentPrefix('/terminal/'), '');

  const prevLocation = Object.getOwnPropertyDescriptor(globalThis, 'location');
  t.after(() => prevLocation ? Object.defineProperty(globalThis, 'location', prevLocation) : delete globalThis.location);

  Object.defineProperty(globalThis, 'location', {
    configurable: true,
    value: { protocol: 'https:', hostname: 'storemesh.ultruffle.com', port: '', pathname: '/dev/terminal/' },
  });
  assert.equal(resolveApiBase({ getItem: () => null }), '/dev');
  assert.equal(resolveCloudBase({ getItem: () => null }), '/dev/cloud');

  Object.defineProperty(globalThis, 'location', {
    configurable: true,
    value: { protocol: 'https:', hostname: 'storemesh.ultruffle.com', port: '', pathname: '/web/' },
  });
  assert.equal(resolveApiBase({ getItem: () => null }), '');
  assert.equal(resolveCloudBase({ getItem: () => null }), '/cloud');

  Object.defineProperty(globalThis, 'location', {
    configurable: true,
    value: { protocol: 'http:', hostname: '192.168.1.20', port: '8081', pathname: '/terminal.html' },
  });
  assert.equal(resolveApiBase({ getItem: () => null }), 'http://192.168.1.20:3000');
  assert.equal(resolveCloudBase({ getItem: () => null }), 'http://192.168.1.20:4000');
});
