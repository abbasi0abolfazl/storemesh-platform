import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { StoreMesh } from '../src/domain.js';
import { AuthService } from '../src/auth.js';
import { createServer } from '../src/server.js';

const key = () => `step3-${Math.random().toString(36).slice(2)}-${Date.now()}`;

function setupFixture() {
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
  app.registerDevice({ code: 'TERM-04', type: 'TERMINAL', assignedStation: 'SLICING' }, key());
  app.registerDevice({ code: 'SCALE-01', type: 'SCALE', assignedStation: 'RECEIVING' }, key());
  app.registerDevice({ code: 'SCALE-WASH', type: 'SCALE', assignedStation: 'WASHING' }, key());
  app.registerDevice({ code: 'SCALE-SLICE', type: 'SCALE', assignedStation: 'SLICING' }, key());
  const session = app.openSession('op-recv', 'TERM-01', 'RECEIVING', 'RECEIVING_OPERATOR');
  const basket1 = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'RECEIVING', designatedZones: ['RECEIVING', 'COLD_ROOM_DIRTY', 'SORTING'] }, key());
  const basket2 = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'RECEIVING', designatedZones: ['RECEIVING', 'COLD_ROOM_DIRTY', 'SORTING'] }, key());
  return { app, session, basket1, basket2 };
}

function activateConfig(app, scope, values) {
  const draft = app.createConfiguration({ scope, values, userId: 'creator-1' }, key());
  app.transitionConfiguration(draft.id, 'APPROVE', 'approver-2', key());
  return app.transitionConfiguration(draft.id, 'ACTIVATE', 'approver-2', key());
}

test('completeDelivery preserves individual basket batches, grades, weights and containers under a shared rootBatchCode', () => {
  const { app, session, basket1, basket2 } = setupFixture();
  const delivery = app.startDelivery({
    supplierCode: 'SUP-1',
    sessionId: session.id,
    expectedGradeWeights: [
      { grade: 'A', weightKg: 100 },
      { grade: 'B', weightKg: 150 },
    ],
  }, key());

  const m1 = app.captureMeasurement({ sessionId: session.id, scaleId: 'SCALE-01', containerId: basket1.id, purpose: 'RECEIVING', rawReadingKg: 100 }, key());
  const b1 = app.receive({ sessionId: session.id, deliveryId: delivery.id, supplier: 'SUP-1', product: 'STRAW', grade: 'A', size: 'L', containerId: basket1.id, measurementId: m1.id }, key());

  const m2 = app.captureMeasurement({ sessionId: session.id, scaleId: 'SCALE-01', containerId: basket2.id, purpose: 'RECEIVING', rawReadingKg: 150 }, key());
  const b2 = app.receive({ sessionId: session.id, deliveryId: delivery.id, supplier: 'SUP-1', product: 'STRAW', grade: 'B', size: 'L', containerId: basket2.id, measurementId: m2.id }, key());

  const completed = app.completeDelivery(delivery.id, { sessionId: session.id }, key());
  assert.equal(completed.baskets.length, 2);
  assert.equal(b1.status, 'RECEIVED');
  assert.equal(b2.status, 'RECEIVED');
  assert.equal(b1.grade, 'A');
  assert.equal(b2.grade, 'B');
  assert.equal(b1.weightKg, 100);
  assert.equal(b2.weightKg, 150);
  assert.equal(b1.rootBatchCode, b2.rootBatchCode);
  assert.equal(basket1.batchIds[0], b1.id);
  assert.equal(basket2.batchIds[0], b2.id);

  // Quarantining basket 1 individually does not block basket 2
  const qcSession = app.openSession('qc-1', 'TERM-01', 'RECEIVING', 'QUALITY_OPERATOR');
  const checklist = app.createQcChecklist({ code: 'CHK-RC', name: 'چک دریافت', product: 'STRAW', stage: 'RECEIVING', items: [{ code: 'VISUAL', prompt: 'ظاهر', required: true }] }, key());
  app.qualityCheck({ sessionId: qcSession.id, batchId: b1.id, inspectorId: 'qc-1', actorRoles: ['QUALITY_OPERATOR'], attestation: { confirmed: true, role: 'QUALITY_OPERATOR' }, checklistId: checklist.id, responses: [{ itemCode: 'VISUAL', value: 'FAIL' }], result: 'QUARANTINED' }, key());
  assert.equal(b1.status, 'QUARANTINED');
  assert.equal(b2.status, 'RECEIVED');
});

test('post-confirmation basket edit respects manager RECEIVING role & reason policy and locks once sorted', async () => {
  const { app, session, basket1, basket2 } = setupFixture();
  const delivery = app.startDelivery({ supplierCode: 'SUP-1', sessionId: session.id, expectedGradeWeights: [{ grade: 'A', weightKg: 80 }] }, key());
  const m1 = app.captureMeasurement({ sessionId: session.id, scaleId: 'SCALE-01', containerId: basket1.id, purpose: 'RECEIVING', rawReadingKg: 80 }, key());
  const b1 = app.receive({ sessionId: session.id, deliveryId: delivery.id, supplier: 'SUP-1', product: 'STRAW', grade: 'A', size: 'L', containerId: basket1.id, measurementId: m1.id }, key());
  app.completeDelivery(delivery.id, { sessionId: session.id }, key());

  // Default policy allows worker without mandatory reason
  const workerEdit = app.editConfirmedReceivingBasket(b1.id, {
    sessionId: session.id,
    actorRoles: ['RECEIVING_OPERATOR'],
    actorId: 'op-recv',
    grade: 'B',
    weightKg: 82.5,
  }, key());
  assert.equal(workerEdit.grade, 'B');
  assert.equal(workerEdit.weightKg, 82.5);
  assert.equal(workerEdit.postConfirmEditCount, 1);

  // Tighten policy in manager settings: MANAGER/SUPERVISOR only + reason required
  activateConfig(app, 'RECEIVING', {
    postConfirmEditAllowedRoles: ['MANAGER', 'SUPERVISOR'],
    requirePostConfirmEditReason: true,
  });

  assert.throws(
    () => app.editConfirmedReceivingBasket(b1.id, { sessionId: session.id, actorRoles: ['RECEIVING_OPERATOR'], grade: 'A', reason: 'fix' }, key()),
    (err) => err.code === 'POST_CONFIRM_EDIT_ROLE_FORBIDDEN' && err.status === 403
  );
  assert.throws(
    () => app.editConfirmedReceivingBasket(b1.id, { sessionId: session.id, actorRoles: ['MANAGER'], grade: 'A' }, key()),
    (err) => err.code === 'RECEIVING_EDIT_REASON_REQUIRED' && err.status === 400
  );

  const mgrEdit = app.editConfirmedReceivingBasket(b1.id, {
    sessionId: session.id,
    actorRoles: ['MANAGER'],
    actorId: 'mgr-1',
    grade: 'A',
    weightKg: 80,
    reason: 'تصحیح اشتباه اپراتور',
  }, key());
  assert.equal(mgrEdit.grade, 'A');
  assert.equal(mgrEdit.weightKg, 80);
  assert.equal(mgrEdit.lastEditReason, 'تصحیح اشتباه اپراتور');
  const auditEntry = app.state.audit.findLast((x) => x.type === 'POST_CONFIRM_RECEIVING_UPDATED');
  assert.ok(auditEntry);
  assert.equal(auditEntry.beforeState.grade, 'B');
  assert.equal(auditEntry.afterState.grade, 'A');

  // Once sorted, post-confirmation edit must reject
  app.moveDeliveryContainers(delivery.id, { sessionId: session.id }, key());
  app.updateSession(session.id, 'COMPLETE');
  const sortSession = app.openSession('op-sort', 'TERM-02', 'SORTING', 'SORTING_OPERATOR');
  const outSort = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'SORTING', designatedZones: ['SORTING', 'FRESH_EXPORT'] }, key());
  app.sortBatch({
    sessionId: sortSession.id,
    inputs: [{ batchId: b1.id, containerId: basket1.id }],
    outputs: [{ grade: 'A', size: 'L', weightKg: 80, containerId: outSort.id, destination: 'FRESH_EXPORT' }],
  }, key());

  assert.throws(
    () => app.editConfirmedReceivingBasket(b1.id, { sessionId: sortSession.id, actorRoles: ['MANAGER'], grade: 'B', reason: 'too late' }, key()),
    (err) => err.code === 'RECEIVING_BASKET_ALREADY_PROCESSED' && err.status === 409
  );
});

test('critical weight shortage alerts non-blocking by default and blocks only when manager enables blocking', () => {
  const { app, session, basket1, basket2 } = setupFixture();
  activateConfig(app, 'YIELD_THRESHOLDS', {
    criticalShortageDropPercent: 15,
    blockOnCriticalShortage: false,
  });

  const delivery = app.startDelivery({ supplierCode: 'SUP-1', sessionId: session.id, expectedGradeWeights: [{ grade: 'A', weightKg: 200 }] }, key());
  const m1 = app.captureMeasurement({ sessionId: session.id, scaleId: 'SCALE-01', containerId: basket1.id, purpose: 'RECEIVING', rawReadingKg: 100 }, key());
  const b1 = app.receive({ sessionId: session.id, deliveryId: delivery.id, supplier: 'SUP-1', product: 'STRAW', grade: 'A', size: 'L', containerId: basket1.id, measurementId: m1.id }, key());
  app.completeDelivery(delivery.id, { sessionId: session.id }, key());
  app.moveDeliveryContainers(delivery.id, { sessionId: session.id }, key());
  app.updateSession(session.id, 'COMPLETE');

  // 50% below expectedTotalKg => non-blocking CRITICAL_WEIGHT_SHORTAGE on DELIVERY
  const recvShortage = app.state.exceptions.find((x) => x.type === 'CRITICAL_WEIGHT_SHORTAGE' && x.entityId === delivery.id);
  assert.ok(recvShortage);
  assert.equal(recvShortage.severity, 'CRITICAL');
  assert.equal(recvShortage.nonBlocking, true);
  assert.equal(recvShortage.supervisorOnly, true);

  // Sorting 30% loss on b1 => non-blocking CRITICAL_WEIGHT_SHORTAGE on sorted child/source without stopping wash
  const sortSession = app.openSession('op-sort', 'TERM-02', 'SORTING', 'SORTING_OPERATOR');
  const outDry = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'SORTING', designatedZones: ['SORTING', 'WASHING', 'DRYING'] }, key());
  const sorted = app.sortBatch({
    sessionId: sortSession.id,
    inputs: [{ batchId: b1.id, containerId: basket1.id }],
    lossReason: 'WASTE',
    outputs: [{ grade: 'A', size: 'L', weightKg: 70, containerId: outDry.id, destination: 'DRYING' }],
  }, key());
  const sortShortage = app.state.exceptions.find((x) => x.type === 'CRITICAL_WEIGHT_SHORTAGE' && x.productionArea === 'SORTING');
  assert.ok(sortShortage);
  assert.equal(sortShortage.severity, 'CRITICAL');
  assert.equal(sortShortage.nonBlocking, true);

  // Downstream wash continues because nonBlocking is true
  const washSession = app.openSession('op-wash', 'TERM-03', 'WASHING', 'WASHING_OPERATOR');
  app.moveContainer(outDry.id, 'WASHING', sortSession.id, key(), 'to wash', { scannedContainerId: outDry.id });
  const cleanBasket = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'WASHING', designatedZones: ['WASHING', 'SLICING', 'DRYING'] }, key());
  const mObs = app.captureMeasurement({ sessionId: washSession.id, scaleId: 'SCALE-WASH', containerId: outDry.id, purpose: 'WASH_OBSERVATION', rawReadingKg: 50 }, key());
  const washed = app.transform({ process: 'WASH', inputs: [{ batchId: sorted.children[0].id }], containerId: cleanBasket.id, sessionId: washSession.id, measurementId: mObs.id }, key());
  assert.equal(washed.status, 'WASHED');
  const washShortage = app.state.exceptions.find((x) => x.type === 'CRITICAL_WEIGHT_SHORTAGE' && x.productionArea === 'WASHING');
  assert.ok(washShortage);

  // Enabling blockOnCriticalShortage blocks next shortage batch
  activateConfig(app, 'YIELD_THRESHOLDS', {
    criticalShortageDropPercent: 10,
    blockOnCriticalShortage: true,
  });
  app.moveContainer(cleanBasket.id, 'SLICING', washSession.id, key(), 'to slice', { scannedContainerId: cleanBasket.id });
  app.updateSession(washSession.id, 'COMPLETE');
  const sliceSession = app.openSession('op-slice', 'TERM-04', 'SLICING', 'SLICING_OPERATOR');
  const mSliceObs = app.captureMeasurement({ sessionId: sliceSession.id, scaleId: 'SCALE-SLICE', containerId: cleanBasket.id, purpose: 'SLICE_OBSERVATION', rawReadingKg: 40 }, key());
  const sliced = app.transform({ process: 'SLICE', inputs: [{ batchId: washed.id }], containerId: cleanBasket.id, sessionId: sliceSession.id, measurementId: mSliceObs.id }, key());
  const sliceShortage = app.state.exceptions.find((x) => x.type === 'CRITICAL_WEIGHT_SHORTAGE' && x.productionArea === 'SLICING');
  assert.ok(sliceShortage);
  assert.equal(sliceShortage.nonBlocking, false);
  assert.throws(() => app.assertBatchUsable(sliced), (err) => err.code === 'BATCH_EXCEPTION_OPEN' && err.status === 409);
});

test('supplier fulfillment scorecard endpoint and domain calculation compare pre-wash and post-sorting grades', async () => {
  const auth = new AuthService({ secret: 'step3-secret', site: 'IRAN' });
  const manager = auth.addUser({ id: 'mgr-1', username: 'manager', password: 'pw', roles: ['MANAGER', 'RECEIVING_OPERATOR', 'SORTING_OPERATOR', 'ADMIN'] });
  const app = new StoreMesh({ site: 'IRAN' });
  const ensureRef = (type, item) => {
    if (!app.state.masterData[type].some((x) => x.code === item.code)) app.createReference(type, item, key());
  };
  ensureRef('products', { code: 'STRAW', name: 'توت‌فرنگی' });
  ensureRef('suppliers', { code: 'SUP-1', name: 'باغدار نمونه' });
  ensureRef('grades', { code: 'A', name: 'گرید A', productCodes: ['STRAW'] });
  ensureRef('grades', { code: 'B', name: 'گرید B', productCodes: ['STRAW'] });
  ensureRef('sizes', { code: 'L', name: 'درشت', productCodes: ['STRAW'] });
  app.registerDevice({ code: 'TERM-01', type: 'TERMINAL', assignedStation: 'RECEIVING' }, key());
  app.registerDevice({ code: 'TERM-02', type: 'TERMINAL', assignedStation: 'SORTING' }, key());
  app.registerDevice({ code: 'SCALE-01', type: 'SCALE', assignedStation: 'RECEIVING' }, key());
  app.registerDevice({ code: 'SCALE-WASH', type: 'SCALE', assignedStation: 'WASHING' }, key());

  const server = createServer({ app, auth });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const loginRes = await (await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'manager', password: 'pw', deviceId: 'TERM-01' }) })).json();
    const token = loginRes.data.token;
    const session = app.openSession('mgr-1', 'TERM-01', 'RECEIVING', 'RECEIVING_OPERATOR');
    const sortSession = app.openSession('mgr-1', 'TERM-02', 'SORTING', 'SORTING_OPERATOR');
    const c1 = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'RECEIVING', designatedZones: ['RECEIVING', 'SORTING'] }, key());
    const c2 = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'RECEIVING', designatedZones: ['RECEIVING', 'SORTING'] }, key());
    const outA = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'SORTING', designatedZones: ['SORTING', 'FRESH_EXPORT'] }, key());
    const outB = app.createContainer({ type: 'BASKET', capacityKg: 300, zone: 'SORTING', designatedZones: ['SORTING', 'DRYING'] }, key());

    const delivery = app.startDelivery({
      supplierCode: 'SUP-1',
      sessionId: session.id,
      expectedGradeWeights: [{ grade: 'A', weightKg: 100 }, { grade: 'B', weightKg: 100 }],
    }, key());
    const m1 = app.captureMeasurement({ sessionId: session.id, scaleId: 'SCALE-01', containerId: c1.id, purpose: 'RECEIVING', rawReadingKg: 120 }, key());
    const b1 = app.receive({ sessionId: session.id, deliveryId: delivery.id, supplier: 'SUP-1', product: 'STRAW', grade: 'A', size: 'L', containerId: c1.id, measurementId: m1.id }, key());
    const m2 = app.captureMeasurement({ sessionId: session.id, scaleId: 'SCALE-01', containerId: c2.id, purpose: 'RECEIVING', rawReadingKg: 80 }, key());
    const b2 = app.receive({ sessionId: session.id, deliveryId: delivery.id, supplier: 'SUP-1', product: 'STRAW', grade: 'B', size: 'L', containerId: c2.id, measurementId: m2.id }, key());
    app.completeDelivery(delivery.id, { sessionId: session.id }, key());

    // HTTP post-confirm edit works seamlessly
    const editRes = await fetch(`${base}/api/receiving/baskets/${b2.id}/post-confirm-edit`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'idempotency-key': key() },
      body: JSON.stringify({ sessionId: session.id, weightKg: 70, grade: 'B', reason: 'اصلاح وزن سبد دوم' }),
    });
    assert.equal(editRes.status, 201);

    app.moveDeliveryContainers(delivery.id, { sessionId: session.id }, key());
    app.updateSession(session.id, 'COMPLETE');
    app.sortBatch({
      sessionId: sortSession.id,
      inputs: [{ batchId: b1.id, containerId: c1.id }, { batchId: b2.id, containerId: c2.id }],
      lossReason: 'WASTE',
      outputs: [
        { grade: 'A', size: 'L', weightKg: 90, containerId: outA.id, destination: 'FRESH_EXPORT', parentContributions: [{ batchId: b1.id, inputWeightKg: 90 }] },
        { grade: 'B', size: 'L', weightKg: 90, containerId: outB.id, destination: 'DRYING', parentContributions: [{ batchId: b1.id, inputWeightKg: 20 }, { batchId: b2.id, inputWeightKg: 70 }] },
      ],
    }, key());

    const resOne = await fetch(`${base}/api/deliveries/${delivery.id}/fulfillment`, { headers: { authorization: `Bearer ${token}` } });
    assert.equal(resOne.status, 200);
    const bodyOne = await resOne.json();
    assert.equal(bodyOne.data.expectedTotalKg, 200);
    assert.equal(bodyOne.data.receivedTotalKg, 190);
    assert.equal(bodyOne.data.sortedTotalKg, 180);
    const gradeA = bodyOne.data.grades.find((g) => g.grade === 'A');
    assert.equal(gradeA.expectedKg, 100);
    assert.equal(gradeA.sortedActualKg, 90);
    assert.equal(gradeA.varianceKg, -10);

    const resReport = await fetch(`${base}/api/reports/supplier-fulfillment`, { headers: { authorization: `Bearer ${token}` } });
    assert.equal(resReport.status, 200);
    const report = await resReport.json();
    assert.equal(report.data.suppliers.length, 1);
    assert.equal(report.data.suppliers[0].supplierCode, 'SUP-1');
    assert.equal(report.data.suppliers[0].totalReceivedKg, 190);
    assert.equal(report.data.suppliers[0].totalSortedKg, 180);
  } finally {
    server.close();
    await once(server, 'close');
  }
});
