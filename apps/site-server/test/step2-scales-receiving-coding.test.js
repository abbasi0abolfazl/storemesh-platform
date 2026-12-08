import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { StoreMesh } from '../src/domain.js';
import { AuthService } from '../src/auth.js';
import { createServer } from '../src/server.js';

const key = () => `step2-${Math.random().toString(36).slice(2)}-${Date.now()}`;

function setupReceivingFixture() {
  const app = new StoreMesh({ site: 'IRAN' });
  const ensureRef = (type, item) => {
    if (!app.state.masterData[type].some((x) => x.code === item.code)) app.createReference(type, item, key());
  };
  ensureRef('products', { code: 'STRAW', name: 'توت‌فرنگی' });
  ensureRef('suppliers', { code: 'SUP-1', name: 'باغدار یک' });
  ensureRef('grades', { code: 'A', name: 'گرید A', productCodes: ['STRAW'] });
  ensureRef('grades', { code: 'B', name: 'گرید B', productCodes: ['STRAW'] });
  ensureRef('sizes', { code: 'L', name: 'درشت', productCodes: ['STRAW'] });
  const labelConfig = app.createConfiguration({ scope: 'LABEL', values: { fieldsByType: { BASKET: ['BARCODE'] }, allowedReprintReasons: ['OTHER'] }, userId: 'author' }, key());
  app.transitionConfiguration(labelConfig.id, 'APPROVE', 'reviewer', key());
  app.transitionConfiguration(labelConfig.id, 'ACTIVATE', 'reviewer', key());
  app.registerDevice({ code: 'TERM-01', type: 'TERMINAL', assignedStation: 'RECEIVING' }, key());
  app.registerDevice({ code: 'TERM-02', type: 'TERMINAL', assignedStation: 'SORTING' }, key());
  app.registerDevice({ code: 'TERM-03', type: 'TERMINAL', assignedStation: 'WASHING' }, key());
  const session = app.openSession('op-1', 'TERM-01', 'RECEIVING', 'RECEIVING_OPERATOR');
  const scale1 = app.registerDevice({ code: 'SCALE-01', type: 'SCALE', assignedStation: 'RECEIVING' }, key());
  const scale2 = app.registerDevice({ code: 'SCALE-02', type: 'SCALE', assignedStation: 'RECEIVING' }, key());
  const basket1 = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'RECEIVING', designatedZones: ['RECEIVING', 'COLD_ROOM_DIRTY', 'SORTING'] }, key());
  const basket2 = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'RECEIVING', designatedZones: ['RECEIVING', 'COLD_ROOM_DIRTY', 'SORTING'] }, key());
  return { app, session, scale1, scale2, basket1, basket2 };
}

test('captureMeasurement binds containerId/containerCode and enforces basket scan when requireContainer is set', () => {
  const { app, session, scale2, basket1 } = setupReceivingFixture();
  assert.throws(
    () => app.captureMeasurement({ sessionId: session.id, scaleId: scale2.code, purpose: 'RECEIVING', rawReadingKg: 42, requireContainer: true }, key()),
    (err) => err.code === 'MEASUREMENT_CONTAINER_REQUIRED' && err.status === 400
  );
  const measured = app.captureMeasurement(
    { sessionId: session.id, scaleId: scale2.code, purpose: 'RECEIVING', rawReadingKg: 42, containerId: basket1.id, requireContainer: true },
    key()
  );
  assert.equal(measured.containerId, basket1.id);
  assert.equal(measured.containerCode, basket1.code);
  assert.equal(measured.scaleCode, 'SCALE-02');
});

test('startDelivery stores multi-row expectedGradeWeights, allows updating expected rows, and edits open receiving basket', () => {
  const { app, session, scale1, scale2, basket1, basket2 } = setupReceivingFixture();
  const delivery = app.startDelivery({
    sessionId: session.id,
    supplierCode: 'SUP-1',
    expectedGradeWeights: [
      { grade: 'A', weightKg: 200 },
      { grade: 'B', weightKg: 300 },
    ],
  }, key());
  assert.equal(delivery.expectedTotalKg, 500);
  assert.equal(delivery.expectedGradeWeights.length, 2);

  const updatedDelivery = app.updateDeliveryExpected(delivery.id, {
    sessionId: session.id,
    expectedGradeWeights: [
      { grade: 'A', weightKg: 220 },
      { grade: 'B', weightKg: 280 },
    ],
  }, key());
  assert.equal(updatedDelivery.expectedTotalKg, 500);
  assert.equal(updatedDelivery.expectedGradeWeights[0].weightKg, 220);

  const m1 = app.captureMeasurement({ sessionId: session.id, scaleId: scale1.code, containerId: basket1.id, purpose: 'RECEIVING', rawReadingKg: 100 }, key());
  const batch = app.receive({
    sessionId: session.id,
    deliveryId: delivery.id,
    supplier: 'SUP-1',
    product: 'STRAW',
    grade: 'A',
    size: 'L',
    containerId: basket1.id,
    measurementId: m1.id,
  }, key());
  assert.equal(batch.rootBatchCode, batch.code);
  assert.equal(batch.originContainerCode, basket1.code);
  assert.equal(batch.stageCode, 'RC');

  const m2 = app.captureMeasurement({ sessionId: session.id, scaleId: scale2.code, containerId: basket2.id, purpose: 'RECEIVING', rawReadingKg: 120 }, key());
  const edited = app.updateReceivingBasket(batch.id, {
    sessionId: session.id,
    grade: 'B',
    measurementId: m2.id,
    containerId: basket2.id,
  }, key());
  assert.equal(edited.grade, 'B');
  assert.equal(edited.weightKg, 120);
  assert.equal(edited.containerId, basket2.id);
  assert.equal(basket1.status, 'AVAILABLE');
  assert.equal(basket2.status, 'IN_USE');
});

test('fixed rootBatchCode, stageCode, clean-basket WASH swap, and per-grade fate tracking stay intact end-to-end', () => {
  const { app, session, scale1, basket1 } = setupReceivingFixture();
  const delivery = app.startDelivery({
    sessionId: session.id,
    supplierCode: 'SUP-1',
    expectedGradeWeights: [
      { grade: 'A', weightKg: 200 },
      { grade: 'B', weightKg: 300 },
    ],
  }, key());
  const m1 = app.captureMeasurement({ sessionId: session.id, scaleId: scale1.code, containerId: basket1.id, purpose: 'RECEIVING', rawReadingKg: 250 }, key());
  app.receive({
    sessionId: session.id,
    deliveryId: delivery.id,
    supplier: 'SUP-1',
    product: 'STRAW',
    grade: 'A',
    size: 'L',
    containerId: basket1.id,
    measurementId: m1.id,
  }, key());
  const completed = app.completeDelivery(delivery.id, { sessionId: session.id }, key());
  const rootBatch = completed.receivingBatch;
  assert.equal(rootBatch.rootBatchCode, rootBatch.code);
  assert.equal(rootBatch.stageCode, 'RC');

  app.moveDeliveryContainers(delivery.id, { sessionId: session.id }, key());
  app.updateSession(session.id, 'COMPLETE');

  const sortSession = app.openSession('op-sort', 'TERM-02', 'SORTING', 'SORTING_OPERATOR');
  const outA = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'SORTING', designatedZones: ['SORTING', 'FRESH_EXPORT', 'WASHING', 'SLICING'] }, key());
  const outB = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'SORTING', designatedZones: ['SORTING', 'WASHING', 'SLICING', 'DRYING'] }, key());
  const sorted = app.sortBatch({
    sessionId: sortSession.id,
    batchId: rootBatch.id,
    containerId: basket1.id,
    lossReason: 'WASTE',
    outputs: [
      { grade: 'A', size: 'L', weightKg: 100, containerId: outA.id, destination: 'FRESH_EXPORT' },
      { grade: 'B', size: 'L', weightKg: 140, containerId: outB.id, destination: 'DRYING' },
    ],
  }, key());

  const childA = sorted.children[0];
  const childB = sorted.children[1];
  assert.equal(childA.rootBatchCode, rootBatch.code);
  assert.equal(childB.rootBatchCode, rootBatch.code);
  assert.equal(childB.stageCode, 'ST');

  const washSession = app.openSession('op-wash', 'TERM-03', 'WASHING', 'WASHING_OPERATOR');
  const cleanBasket = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'WASHING', designatedZones: ['WASHING', 'SLICING', 'DRYING'] }, key());
  app.moveContainer(outB.id, 'WASHING', sortSession.id, key(), 'to wash', { scannedContainerId: outB.id });

  const washed = app.transform({
    process: 'WASH',
    inputs: [{ batchId: childB.id }],
    containerId: cleanBasket.id,
    sessionId: washSession.id,
  }, key());

  assert.equal(washed.id, childB.id);
  assert.equal(washed.containerId, cleanBasket.id);
  assert.equal(washed.stageCode, 'WS');
  assert.equal(washed.rootBatchCode, rootBatch.code);
  assert.equal(outB.status, 'AVAILABLE');
  assert.equal(cleanBasket.status, 'WASHED');
  assert.ok(washed.containerTrail.some((t) => t.fromContainerCode === outB.code && t.toContainerCode === cleanBasket.code && t.stageCode === 'WS'));

  const forward = app.traceForward(rootBatch.id);
  assert.ok(Array.isArray(forward.gradeFate));
  const gradeA = forward.gradeFate.find((g) => g.grade === 'A');
  const gradeB = forward.gradeFate.find((g) => g.grade === 'B');
  assert.equal(gradeA.expectedKg, 200);
  assert.equal(gradeA.sortedKg, 100);
  assert.equal(gradeA.byDestination.FRESH_EXPORT, 100);
  assert.equal(gradeB.expectedKg, 300);
  assert.equal(gradeB.sortedKg, 140);
  assert.equal(gradeB.byDestination.DRYING, 140);
});

test('HTTP routes support /api/deliveries/{id}/expected and /api/receiving/baskets/{id}/update', async () => {
  const { app, session, scale1, basket1 } = setupReceivingFixture();
  const auth = new AuthService({ secret: 'step2-http-secret' });
  auth.addUser({ id: 'op-1', username: 'op1', password: 'pw1', roles: ['RECEIVING_OPERATOR'] });
  const server = createServer({ app, auth });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const login = await (await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'op1', password: 'pw1' }) })).json();
    const token = login.data.token;
    const post = (p, b) => fetch(`${base}${p}`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'idempotency-key': key() }, body: JSON.stringify(b) });

    const badMeas = await post('/api/measurements', { sessionId: session.id, scaleId: scale1.code, purpose: 'RECEIVING', rawReadingKg: 10, requireContainer: true });
    assert.equal(badMeas.status, 400);

    const deliv = (await (await post('/api/deliveries', { sessionId: session.id, supplierCode: 'SUP-1', expectedGradeWeights: [{ grade: 'A', weightKg: 50 }] })).json()).data;
    const upd = await post(`/api/deliveries/${deliv.id}/expected`, { sessionId: session.id, expectedGradeWeights: [{ grade: 'B', weightKg: 75 }] });
    assert.equal(upd.status, 201);
    assert.equal((await upd.json()).data.expectedTotalKg, 75);

    const meas = (await (await post('/api/measurements', { sessionId: session.id, scaleId: scale1.code, containerId: basket1.id, purpose: 'RECEIVING', rawReadingKg: 55, requireContainer: true })).json()).data;
    const rec = (await (await post('/api/receiving', { sessionId: session.id, deliveryId: deliv.id, supplier: 'SUP-1', product: 'STRAW', grade: 'A', size: 'L', containerId: basket1.id, measurementId: meas.id })).json()).data;
    const editRes = await post(`/api/receiving/baskets/${rec.id}/update`, { sessionId: session.id, grade: 'B' });
    assert.equal(editRes.status, 201);
    assert.equal((await editRes.json()).data.grade, 'B');
  } finally {
    server.close();
    await once(server, 'close');
  }
});
