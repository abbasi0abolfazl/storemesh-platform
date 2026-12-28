import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { StoreMesh } from '../src/domain.js';
import { PostgresRepository } from '../src/postgres-repository.js';
import { AuthService } from '../src/auth.js';
import { createServer } from '../src/server.js';

const key = () => randomUUID();

function fixture(repository = null) {
  const site = repository?.siteCode ?? 'IRAN';
  const app = new StoreMesh({ site, seedDemoReferences: true });
  if (repository) app.repository = repository;
  const session = app.openSession('sorter-user', 'TEST-DEVICE', 'SORTING', 'SORTING_OPERATOR');
  const scale = app.registerDevice({ code: `SORT-SCALE-${key().slice(0, 6)}`, type: 'SCALE', assignedStation: 'SORTING' }, key());
  const receiveCold = ({ product = 'T', grade = 'A', size = 'L', weightKg = 10, zone = 'COLD_ROOM_CLEAN', tareWeightKg = 1.5, deliveryId = null } = {}) => {
    const container = app.createContainer({ capacityKg: 30, tareWeightKg }, key());
    const batch = app.receive({ sessionId: session.id, containerId: container.id, supplier: 'S', product, grade, size, weightKg, deliveryId }, key());
    if (zone !== 'RECEIVING') app.moveContainer(container.id, zone, session.id, key());
    return { container, batch };
  };
  const outputBasket = (tareWeightKg = 1.2) => {
    const container = app.createContainer({ capacityKg: 30, tareWeightKg }, key());
    app.moveContainer(container.id, 'SORTING', session.id, key());
    return container;
  };
  return { app, session, scale, receiveCold, outputBasket };
}

test('enterSorting enforces duplicate protection, completed receiving zone gate, product lock, and grade mix toggle', () => {
  const { app, session, receiveCold } = fixture();
  const inReceiving = receiveCold({ zone: 'RECEIVING' });
  assert.throws(
    () => app.enterSorting({ sessionId: session.id, items: [{ containerId: inReceiving.container.id }] }, key()),
    (e) => e.code === 'CONTAINER_STAGE_INVALID' && e.status === 409,
  );

  const openDelivery = app.startDelivery({ supplierCode: 'S', sessionId: session.id, expectedGradeWeights: [{ grade: 'A', weightKg: 10 }] }, key());
  const inOpenDelivery = receiveCold({ zone: 'COLD_ROOM_DIRTY', deliveryId: openDelivery.id });
  assert.throws(
    () => app.enterSorting({ sessionId: session.id, items: [{ containerId: inOpenDelivery.container.id }] }, key()),
    (e) => e.code === 'SORT_ENTRY_DELIVERY_NOT_COMPLETED' && e.status === 409,
  );

  const truffleA = receiveCold({ product: 'T', grade: 'A', weightKg: 8 });
  const truffleB = receiveCold({ product: 'T', grade: 'B', weightKg: 7 });
  const fruitA = receiveCold({ product: 'Fruit', grade: 'A', weightKg: 5 });

  assert.throws(
    () => app.enterSorting({ sessionId: session.id, items: [{ containerId: truffleA.container.id }, { containerId: fruitA.container.id }] }, key()),
    (e) => e.code === 'SORT_INPUT_PRODUCT_MISMATCH' && e.status === 409,
  );

  assert.throws(
    () => app.enterSorting({ sessionId: session.id, items: [{ containerId: truffleA.container.id }, { containerId: truffleB.container.id }] }, key()),
    (e) => e.code === 'SORT_ENTRY_GRADE_MISMATCH' && e.status === 409,
  );

  const entered = app.enterSorting({ sessionId: session.id, allowMixedGrades: true, items: [{ containerId: truffleA.container.id }, { containerId: truffleB.container.id }] }, key());
  assert.equal(entered.enteredCount, 2);
  assert.equal(entered.totalWeightKg, 15);
  assert.equal(truffleA.container.zone, 'SORTING');
  assert.equal(truffleB.batch.zone, 'SORTING');

  assert.throws(
    () => app.enterSorting({ sessionId: session.id, items: [{ containerId: truffleA.container.id }] }, key()),
    (e) => e.code === 'SORT_ENTRY_ALREADY_IN_SORTING' && e.status === 409,
  );
});

test('enterSorting allows mixed grades automatically when UNSORTED grade is present and supports optional SORTING_ENTRY measurement', () => {
  const { app, session, scale, receiveCold } = fixture();
  const unsorted = receiveCold({ product: 'T', grade: 'UNSORTED', weightKg: 10, tareWeightKg: 1.5 });
  const gradeA = receiveCold({ product: 'T', grade: 'A', weightKg: 6, tareWeightKg: 1.0 });
  const m = app.captureMeasurement({ sessionId: session.id, scaleId: scale.id, containerId: unsorted.container.id, batchId: unsorted.batch.id, purpose: 'SORTING_ENTRY', rawReadingKg: 11.25 }, key());
  const entered = app.enterSorting({
    sessionId: session.id,
    items: [
      { containerId: unsorted.container.id, measurementId: m.id },
      { containerId: gradeA.container.id },
    ],
  }, key());
  assert.equal(entered.enteredCount, 2);
  assert.equal(unsorted.batch.weightKg, 9.75);
  assert.equal(unsorted.batch.lastObservedWeightKg, 9.75);
  assert.equal(gradeA.batch.weightKg, 6);
  assert.equal(entered.totalWeightKg, 15.75);
});

test('sortBatch with requireSortingEntry enforces SORTING zone, supports SORTING_OUTPUT measurement with tare, QC destination, OTHER loss reason, and notes', () => {
  const { app, session, scale, receiveCold, outputBasket } = fixture();
  const unentered = receiveCold({ product: 'T', grade: 'UNSORTED', weightKg: 10 });
  const out1 = outputBasket(1.2);
  const out2 = outputBasket(0.8);

  assert.throws(
    () => app.sortBatch({
      sessionId: session.id,
      requireSortingEntry: true,
      inputs: [{ batchId: unentered.batch.id, containerId: unentered.container.id }],
      outputs: [{ grade: 'A', size: 'L', weightKg: 10, containerId: out1.id, destination: 'FRESH_EXPORT' }],
    }, key()),
    (e) => e.code === 'SORT_ENTRY_REQUIRED' && e.status === 409,
  );

  app.enterSorting({ sessionId: session.id, items: [{ containerId: unentered.container.id }] }, key());

  const m1 = app.captureMeasurement({ sessionId: session.id, scaleId: scale.id, containerId: out1.id, purpose: 'SORTING_OUTPUT', rawReadingKg: 6.2 }, key());
  const m2 = app.captureMeasurement({ sessionId: session.id, scaleId: scale.id, containerId: out2.id, purpose: 'SORTING_OUTPUT', rawReadingKg: 4.3 }, key());

  const result = app.sortBatch({
    sessionId: session.id,
    requireSortingEntry: true,
    inputs: [{ batchId: unentered.batch.id, containerId: unentered.container.id }],
    outputs: [
      { grade: 'A', size: 'L', containerId: out1.id, destination: 'QC', measurementId: m1.id, note: 'نیاز به بررسی بصری' },
      { grade: 'B', size: 'S', containerId: out2.id, destination: 'DRYING', measurementId: m2.id },
    ],
    lossReason: 'OTHER',
  }, key());

  assert.deepEqual(result.children.map((c) => c.weightKg), [5, 3.5]);
  assert.deepEqual(result.children.map((c) => c.destination), ['QC', 'DRYING']);
  assert.equal(result.lossKg, 1.5);
  assert.equal(result.lossReason, 'OTHER');
  assert.equal(result.children[0].containerTrail.at(-1).note, 'نیاز به بررسی بصری');
  assert.equal(m1.batchId, result.children[0].id);
  assert.equal(m1.netWeightKg, 5);
});

test('HTTP POST /api/sorting/entries enforces auth and duplicate/entry validation', async () => {
  const { app, session, scale, receiveCold, outputBasket } = fixture();
  const auth = new AuthService({ secret: 'sorting-entry-http-secret' });
  auth.addUser({ id: session.operatorId, username: 'sorter', password: 'right', roles: ['SORTING_OPERATOR'] });
  const server = createServer({ app, auth });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const login = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'sorter', password: 'right' }),
    });
    const token = (await login.json()).data.token;
    const post = (path, payload) => fetch(`${base}${path}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'idempotency-key': key() },
      body: JSON.stringify(payload),
    });

    const a = receiveCold({ product: 'T', grade: 'UNSORTED', weightKg: 10 });
    const entryRes = await post('/api/sorting/entries', { sessionId: session.id, items: [{ containerId: a.container.id }] });
    assert.equal(entryRes.status, 201);

    const dupRes = await post('/api/sorting/entries', { sessionId: session.id, items: [{ containerId: a.container.id }] });
    assert.equal(dupRes.status, 409);
    assert.equal((await dupRes.json()).errorCode, 'SORT_ENTRY_ALREADY_IN_SORTING');

    const out = outputBasket(1);
    const m = app.captureMeasurement({ sessionId: session.id, scaleId: scale.id, containerId: out.id, purpose: 'SORTING_OUTPUT', rawReadingKg: 10 }, key());
    const sortRes = await post('/api/sorting', {
      sessionId: session.id,
      requireSortingEntry: true,
      inputs: [{ batchId: a.batch.id, containerId: a.container.id }],
      outputs: [{ grade: 'A', size: 'L', containerId: out.id, destination: 'QC', measurementId: m.id, note: 'تست HTTP' }],
      lossReason: 'OTHER',
    });
    assert.equal(sortRes.status, 201);
    const sortPayload = await sortRes.json();
    assert.equal(sortPayload.data.lossReason, 'OTHER');
    assert.equal(sortPayload.data.lossKg, 1);
  } finally {
    server.close();
    await once(server, 'close');
  }
});

test('real PostgreSQL reload preserves sorting entry, SORTING_OUTPUT measurement, OTHER lossReason, and note', { skip: !process.env.DATABASE_URL }, async () => {
  const site = `SORT-FLOW-${Date.now()}`;
  const repository = new PostgresRepository({ connectionString: process.env.DATABASE_URL, siteCode: site });
  try {
    const { app, session, scale, receiveCold, outputBasket } = fixture(repository);
    const input = receiveCold({ product: 'T', grade: 'UNSORTED', weightKg: 10, tareWeightKg: 1.5 });
    const entryM = app.captureMeasurement({ sessionId: session.id, scaleId: scale.id, containerId: input.container.id, batchId: input.batch.id, purpose: 'SORTING_ENTRY', rawReadingKg: 11.5 }, key());
    app.enterSorting({ sessionId: session.id, items: [{ containerId: input.container.id, measurementId: entryM.id }] }, key());
    const out = outputBasket(1.2);
    const outM = app.captureMeasurement({ sessionId: session.id, scaleId: scale.id, containerId: out.id, purpose: 'SORTING_OUTPUT', rawReadingKg: 9.7 }, key());
    const result = app.sortBatch({
      sessionId: session.id,
      requireSortingEntry: true,
      inputs: [{ batchId: input.batch.id, containerId: input.container.id }],
      outputs: [{ grade: 'A', size: 'L', containerId: out.id, destination: 'QC', measurementId: outM.id, note: 'یادداشت تستی' }],
      lossReason: 'OTHER',
    }, key());
    await app.flush();

    const restored = await repository.load();
    const parent = restored.batches.find((b) => b.id === input.batch.id);
    const child = restored.batches.find((b) => b.id === result.children[0].id);
    const storedEntryM = restored.measurements.find((m) => m.id === entryM.id);
    const storedOutM = restored.measurements.find((m) => m.id === outM.id);
    assert.equal(parent.lossReason, 'OTHER');
    assert.equal(parent.sortingLossKg, 1.5);
    assert.equal(child.destination, 'QC');
    assert.equal(child.weightKg, 8.5);
    assert.equal(child.containerTrail.at(-1).note, 'یادداشت تستی');
    assert.equal(storedEntryM.purpose, 'SORTING_ENTRY');
    assert.equal(storedOutM.purpose, 'SORTING_OUTPUT');
  } finally {
    await repository.close();
  }
});

test('moveDeliveryContainers releases receiving lock while enterSorting and sortBatch enforce active session concurrency lock', () => {
  const app = new StoreMesh({ site: 'IRAN', seedDemoReferences: true });
  app.registerDevice({ code: 'REC-DEVICE', type: 'TERMINAL', assignedStation: 'RECEIVING' }, key());
  app.registerDevice({ code: 'SORT-DEVICE', type: 'TERMINAL', assignedStation: 'SORTING' }, key());
  const receivingSession = app.openSession('receiver-user', 'REC-DEVICE', 'RECEIVING', 'RECEIVING_OPERATOR');
  const delivery = app.startDelivery({ supplierCode: 'S', sessionId: receivingSession.id, expectedGradeWeights: [{ grade: 'A', weightKg: 20 }] }, key());
  const c1 = app.createContainer({ capacityKg: 30, tareWeightKg: 1.5 }, key());
  const c2 = app.createContainer({ capacityKg: 30, tareWeightKg: 1.5 }, key());
  const b1 = app.receive({ sessionId: receivingSession.id, containerId: c1.id, supplier: 'S', product: 'T', grade: 'A', size: 'L', weightKg: 10, deliveryId: delivery.id }, key());
  const b2 = app.receive({ sessionId: receivingSession.id, containerId: c2.id, supplier: 'S', product: 'T', grade: 'A', size: 'L', weightKg: 10, deliveryId: delivery.id }, key());
  app.completeDelivery(delivery.id, { sessionId: receivingSession.id }, key());
  app.moveDeliveryContainers(delivery.id, { sessionId: receivingSession.id, zone: 'COLD_ROOM_DIRTY' }, key());

  // 1. Completed delivery handoff releases receiving lock even while receiving session remains ACTIVE.
  assert.equal(receivingSession.status, 'ACTIVE');
  assert.equal(c1.activeSessionId, null);
  assert.equal(c2.activeSessionId, null);

  // 2. enterSorting rejects a basket held by another ACTIVE session.
  c2.activeSessionId = receivingSession.id;
  const sortingEntrySession = app.openSession('sorter-entry', 'SORT-DEVICE', 'SORTING', 'SORTING_OPERATOR');
  assert.throws(
    () => app.enterSorting({
      sessionId: sortingEntrySession.id,
      items: [{ containerId: c1.id, batchId: b1.id }, { containerId: c2.id, batchId: b2.id }],
    }, key()),
    (err) => err.code === 'CONTAINER_ASSIGNED_TO_ACTIVE_SESSION' && err.status === 409,
  );
  c2.activeSessionId = null;

  // Successful enterSorting assigns ownership to the active sorting session.
  const entered = app.enterSorting({
    sessionId: sortingEntrySession.id,
    items: [{ containerId: c1.id, batchId: b1.id }, { containerId: c2.id, batchId: b2.id }],
  }, key());
  assert.equal(entered.enteredCount, 2);
  assert.equal(c1.zone, 'SORTING');
  assert.equal(c2.zone, 'SORTING');
  assert.equal(c1.activeSessionId, sortingEntrySession.id);
  assert.equal(c2.activeSessionId, sortingEntrySession.id);

  // Re-invoking moveDeliveryContainers after cold-storage move must fail closed (DELIVERY_ALREADY_MOVED)
  // and must not pull baskets out of SORTING or clear their active sorting session lock.
  assert.throws(
    () => app.moveDeliveryContainers(delivery.id, { sessionId: receivingSession.id, zone: 'COLD_ROOM_DIRTY' }, key()),
    (err) => err.code === 'DELIVERY_ALREADY_MOVED' && err.status === 409,
  );
  assert.equal(c1.zone, 'SORTING');
  assert.equal(c2.zone, 'SORTING');
  assert.equal(c1.activeSessionId, sortingEntrySession.id);
  assert.equal(c2.activeSessionId, sortingEntrySession.id);

  // 3. A second concurrent ACTIVE session cannot sort locked baskets while sortingEntrySession is ACTIVE.
  const concurrentSession = app.openSession('sorter-other', 'SORT-DEVICE', 'SORTING', 'SORTING_OPERATOR');
  const outContainer = app.createContainer({ capacityKg: 30, tareWeightKg: 1.2 }, key());
  app.moveContainer(outContainer.id, 'SORTING', sortingEntrySession.id, key());
  assert.throws(
    () => app.sortBatch({
      sessionId: concurrentSession.id,
      requireSortingEntry: true,
      inputs: [{ batchId: b1.id, containerId: c1.id }, { batchId: b2.id, containerId: c2.id }],
      outputs: [{
        grade: 'A',
        size: 'L',
        weightKg: 18,
        containerId: outContainer.id,
        destination: 'FRESH_EXPORT',
        parentContributions: [
          { batchId: b1.id, inputWeightKg: 10 },
          { batchId: b2.id, inputWeightKg: 8 },
        ],
      }],
      lossReason: 'OTHER',
    }, key()),
    (err) => err.code === 'CONTAINER_ASSIGNED_TO_ACTIVE_SESSION' && err.status === 409,
  );

  // 4. Same ACTIVE session can sort c1 directly.
  const out1 = app.createContainer({ capacityKg: 30, tareWeightKg: 1.2 }, key());
  app.moveContainer(out1.id, 'SORTING', sortingEntrySession.id, key());
  const sortedSame = app.sortBatch({
    sessionId: sortingEntrySession.id,
    requireSortingEntry: true,
    inputs: [{ batchId: b1.id, containerId: c1.id }],
    outputs: [{
      grade: 'A',
      size: 'L',
      weightKg: 9,
      containerId: out1.id,
      destination: 'FRESH_EXPORT',
    }],
    lossReason: 'OTHER',
  }, key());
  assert.equal(sortedSame.children.length, 1);
  assert.equal(sortedSame.lossKg, 1);

  // 5. After completing sortingEntrySession, another ACTIVE session can sort c2 cleanly.
  app.updateSession(sortingEntrySession.id, 'COMPLETE');
  assert.equal(c2.activeSessionId, null);
  const out2 = app.createContainer({ capacityKg: 30, tareWeightKg: 1.2 }, key());
  app.moveContainer(out2.id, 'SORTING', concurrentSession.id, key());
  const sortedAfterClose = app.sortBatch({
    sessionId: concurrentSession.id,
    requireSortingEntry: true,
    inputs: [{ batchId: b2.id, containerId: c2.id }],
    outputs: [{
      grade: 'A',
      size: 'L',
      weightKg: 9,
      containerId: out2.id,
      destination: 'FRESH_EXPORT',
    }],
    lossReason: 'OTHER',
  }, key());
  assert.equal(sortedAfterClose.children.length, 1);
  assert.equal(sortedAfterClose.lossKg, 1);
});
