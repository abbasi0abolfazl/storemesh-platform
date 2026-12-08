import test from 'node:test';
import assert from 'node:assert/strict';
import { StoreMesh } from '../src/domain.js';

test('resuming a timed-out suspended session refreshes lastActivityAt and keeps it active', () => {
  let nowMs = Date.parse('2026-12-08T10:00:00.000Z');
  const app = new StoreMesh({
    idleSessionMs: 1000,
    clock: () => new Date(nowMs).toISOString(),
  });

  const session = app.openSession('receiver', 'TEST-DEVICE');
  assert.equal(session.status, 'ACTIVE');

  nowMs += 2000;
  const swept = app.sweepIdleSessions();
  assert.equal(swept, 1);
  assert.equal(app.state.sessions.find((x) => x.id === session.id).status, 'SUSPENDED');

  nowMs += 500;
  const resumed = app.updateSession(session.id, 'RESUME');
  assert.equal(resumed.status, 'ACTIVE');
  assert.equal(resumed.lastActivityAt, resumed.updatedAt);

  nowMs += 100;
  const active = app.requireSession(session.id);
  assert.equal(active.id, session.id);
  assert.equal(active.status, 'ACTIVE');
});
