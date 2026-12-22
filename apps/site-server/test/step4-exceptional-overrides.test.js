import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { StoreMesh } from '../src/domain.js';
import { AuthService, BUILTIN_ROLES } from '../src/auth.js';
import { createServer } from '../src/server.js';

const key = () => randomUUID();

function setupSite() {
  const app = new StoreMesh({ site: 'IRAN', seedDemoReferences: true });
  const auth = new AuthService({ secret: 'step4-test-secret-0123456789abcdef', site: 'IRAN' });
  auth.addUser({ id: 'admin-1', username: 'admin', password: 'password123', roles: ['ADMIN'] });
  auth.addUser({ id: 'mgr-1', username: 'manager1', password: 'password123', roles: ['MANAGER'] });
  auth.addUser({ id: 'sup-1', username: 'supervisor1', password: 'password123', roles: ['SUPERVISOR'] });
  auth.addUser({ id: 'sort-1', username: 'sorter1', password: 'password123', roles: ['SORTING_OPERATOR'] });

  const deviceCode = app.state.devices[0].code;
  const session = app.openSession('sup-1', deviceCode, 'RECEIVING', 'SUPERVISOR');
  const container = app.createContainer({ capacityKg: 30, zone: 'RECEIVING' }, key());
  const supplierA = app.state.masterData.suppliers[0].code;
  const supplierB = app.createReference('suppliers', { code: 'SUP-ALT', name: 'تامین‌کننده جایگزین' }, key()).code;
  const batch = app.receive({
    sessionId: session.id,
    containerId: container.id,
    supplier: supplierA,
    product: app.state.masterData.products[0].code,
    grade: app.state.masterData.grades[0].code,
    size: app.state.masterData.sizes[0].code,
    weightKg: 14.5,
  }, key());

  return { app, auth, session, container, supplierA, supplierB, batch };
}

test('BUILTIN_ROLES gives SUPERVISOR and every built-in role all access', () => {
  assert.ok(Array.isArray(BUILTIN_ROLES.SUPERVISOR));
  assert.deepEqual(BUILTIN_ROLES.SUPERVISOR, ['*']);
  assert.ok(Object.values(BUILTIN_ROLES).every((permissions) => permissions.length === 1 && permissions[0] === '*'));
});

test('exceptional override can change origin, route/stage, and destination directly without forced reason by default', () => {
  const { app, container, supplierB, batch } = setupSite();
  const supersededTask = app.autoTask(batch, 'Old stage task', 'SORTING', 'SORTING_OPERATOR', 'BATCH_SORTED');

  const result = app.applyExceptionalBatchOverride(batch.id, {
    actorId: 'sup-1',
    actorRoles: ['SUPERVISOR'],
    origin: { supplier: supplierB, rootBatchCode: 'ROOT-EXCEPT-99', originNote: 'اصلاح مبدا تحویل' },
    route: { targetStatus: 'FROZEN', targetZone: 'FREEZING' },
    destination: 'FREEZE_DRYING',
    reason: '',
  }, key());

  assert.equal(result.mode, 'APPLIED');
  assert.equal(batch.supplier, supplierB);
  assert.equal(batch.rootBatchCode, 'ROOT-EXCEPT-99');
  assert.equal(batch.status, 'FROZEN');
  assert.equal(batch.zone, 'FREEZING');
  assert.equal(batch.stageCode, 'FR');
  assert.equal(batch.destination, 'FREEZE_DRYING');
  assert.equal(container.zone, 'FREEZING');
  assert.equal(supersededTask.status, 'CANCELLED');
  assert.equal(batch.exceptionalOverrides.length, 1);
  assert.equal(batch.originOverride.afterSupplier, supplierB);
  assert.equal(app.state.exceptions.filter(x => x.type === 'EXCEPTIONAL_BATCH_OVERRIDE').length, 0);
  assert.ok(app.state.audit.some(x => x.type === 'EXCEPTIONAL_BATCH_OVERRIDE' && x.result === 'SUCCESS'));
});

test('receiving exception routes only the selected basket to the selected section', () => {
  const { app, session, batch, container, supplierA } = setupSite();
  const secondContainer = app.createContainer({ capacityKg: 30, zone: 'RECEIVING' }, key());
  const second = app.receive({
    sessionId: session.id,
    containerId: secondContainer.id,
    supplier: supplierA,
    product: batch.product,
    grade: batch.grade,
    size: batch.size,
    weightKg: 5,
  }, key());
  const secondZone = second.zone;

  const result = app.applyExceptionalBatchOverride(batch.id, {
    actorId: 'sup-1',
    actorRoles: ['SUPERVISOR'],
    route: { targetZone: 'WASHING' },
    reason: 'سبد نیازمند بررسی',
  }, key());

  assert.equal(result.mode, 'APPLIED');
  assert.equal(batch.zone, 'WASHING');
  assert.equal(container.zone, 'WASHING');
  assert.equal(second.zone, secondZone);
  assert.equal(secondContainer.zone, secondZone);
  assert.equal(batch.exceptionalOverrides.length, 1);
  assert.equal(second.exceptionalOverrides?.length ?? 0, 0);
});

test('Admin EXCEPTIONAL_OVERRIDES policy controls reason requirement, roles, two-step approval, exception alert, and report visibility', async () => {
  const { app, auth, batch } = setupSite();

  // Default blocks SORTING_OPERATOR
  assert.throws(() => app.applyExceptionalBatchOverride(batch.id, {
    actorId: 'sort-1',
    actorRoles: ['SORTING_OPERATOR'],
    destination: 'DRYING',
  }, key()), (e) => e.code === 'EXCEPTIONAL_OVERRIDE_ROLE_FORBIDDEN');

  // Manager/Admin activates configurable EXCEPTIONAL_OVERRIDES policy
  const draft = app.createConfiguration({
    scope: 'EXCEPTIONAL_OVERRIDES',
    userId: 'admin-1',
    values: {
      allowedRoles: ['ADMIN', 'MANAGER', 'SUPERVISOR', 'SORTING_OPERATOR'],
      requireTwoStepApproval: true,
      approvalRoles: ['ADMIN', 'MANAGER'],
      requireReason: true,
      raiseExceptionAlert: true,
      includeInAlertReport: false,
    },
  }, key());
  app.transitionConfiguration(draft.id, 'APPROVE', 'mgr-1', key());
  app.transitionConfiguration(draft.id, 'ACTIVATE', 'mgr-1', key());

  // Now reason is enforced
  assert.throws(() => app.applyExceptionalBatchOverride(batch.id, {
    actorId: 'sort-1',
    actorRoles: ['SORTING_OPERATOR'],
    route: { targetStatus: 'WASHED', targetZone: 'WASHING' },
    reason: '',
  }, key()), (e) => e.code === 'EXCEPTIONAL_OVERRIDE_REASON_REQUIRED');

  // Pending request is queued cleanly without mutating batch
  const queued = app.applyExceptionalBatchOverride(batch.id, {
    actorId: 'sort-1',
    actorRoles: ['SORTING_OPERATOR'],
    route: { targetStatus: 'WASHED', targetZone: 'WASHING' },
    destination: 'DRYING',
    reason: 'نیاز به شست‌وشوی فوری بدون سورت',
  }, key());
  assert.equal(queued.mode, 'PENDING_APPROVAL');
  assert.equal(queued.override.status, 'PENDING');
  assert.equal(batch.status, 'RECEIVED');

  // Self approval rejected; Supervisor not in configured approvalRoles rejected; Manager approves cleanly
  assert.throws(() => app.resolveOverride(queued.override.id, {
    decision: 'APPROVED',
    resolvedBy: 'sort-1',
    actorRoles: ['SORTING_OPERATOR'],
  }, key()), (e) => e.code === 'SELF_APPROVAL_FORBIDDEN');

  assert.throws(() => app.resolveOverride(queued.override.id, {
    decision: 'APPROVED',
    resolvedBy: 'sup-1',
    actorRoles: ['SUPERVISOR'],
  }, key()), (e) => e.code === 'EXCEPTIONAL_OVERRIDE_APPROVAL_FORBIDDEN');

  const resolved = app.resolveOverride(queued.override.id, {
    decision: 'APPROVED',
    resolvedBy: 'mgr-1',
    actorRoles: ['MANAGER'],
    note: 'تایید مدیر شیفت',
  }, key());
  assert.equal(resolved.status, 'APPROVED');
  assert.equal(batch.status, 'WASHED');
  assert.equal(batch.zone, 'WASHING');
  assert.equal(batch.destination, 'DRYING');
  assert.equal(app.state.exceptions.filter(x => x.type === 'EXCEPTIONAL_BATCH_OVERRIDE').length, 1);

  // includeInAlertReport = false omits it from alert-only report while still queryable unfiltered
  assert.equal(app.listExceptionalOverrides({ onlyReportAlerts: true }).items.length, 0);
  assert.equal(app.listExceptionalOverrides({}).items.length, 1);

  // HTTP server endpoint check (including dynamic operator access granted by policy)
  const server = createServer({ app, auth, allowUnauthenticated: false });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const port = server.address().port;
    const sorterToken = auth.login('sorter1', 'password123', 'TERM-01');
    const resp = await fetch(`http://127.0.0.1:${port}/api/batches/${batch.id}/exceptional-override`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${sorterToken}`,
        'content-type': 'application/json',
        'idempotency-key': key(),
      },
      body: JSON.stringify({
        route: { targetStatus: 'SLICED', targetZone: 'SLICING' },
        reason: 'انتقال دستی از طریق API',
      }),
    });
    assert.equal(resp.status, 201);
    const json = await resp.json();
    assert.equal(json.data.mode, 'PENDING_APPROVAL');

    const reportResp = await fetch(`http://127.0.0.1:${port}/api/reports/exceptional-overrides`, {
      headers: { authorization: `Bearer ${sorterToken}` },
    });
    assert.equal(reportResp.status, 200);
    const reportJson = await reportResp.json();
    assert.equal(reportJson.items.length, 2);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('exceptional override rejects packaged or consumed batches', () => {
  const { app, batch } = setupSite();
  batch.status = 'PACKAGED';
  assert.throws(() => app.applyExceptionalBatchOverride(batch.id, {
    actorId: 'admin-1',
    actorRoles: ['ADMIN'],
    destination: 'DRYING',
  }, key()), (e) => e.code === 'BATCH_EXCEPTIONAL_OVERRIDE_INVALID');
});
