import test from 'node:test';
import assert from 'node:assert/strict';
import { StoreMesh } from '../src/domain.js';

test('terminal-only soil product (خاک) is excluded from sender portal, weighs cleanly alongside normal products, reports soilTotalKg to manager, and is blocked from sorting', () => {
  const app = new StoreMesh({ clock: () => '2026-12-29T09:00:00.000Z' });
  app.state.harvestPeriods = [];
  app.createHarvestPeriod(
    { code: '2026-W53', label: 'هفته آخر', startDate: '2026-12-28', endDate: '2027-01-03' },
    'period-soil',
  );

  const soil = app.createReference('products', { code: 'PRO-SOIL', name: 'خاک' }, 'create-soil');
  assert.equal(soil.terminalOnly, true);

  // Hidden in sender portal options and rejected by sender declaration creation
  const opts = app.senderOptions();
  assert.equal(opts.products.some((p) => p.code === 'PRO-SOIL'), false);
  assert.equal(opts.products.some((p) => p.code === 'T'), true);
  assert.throws(
    () =>
      app.createSenderDeclaration(
        {
          supplierCode: 'S',
          productCode: 'PRO-SOIL',
          expectedGradeWeights: [{ grade: 'A', weightKg: 5 }],
        },
        'sender-soil-blocked',
      ),
    (e) => e.code === 'SENDER_PRODUCT_TERMINAL_ONLY',
  );

  const session = app.openSession('receiver', 'TEST-DEVICE');
  const delivery = app.startDelivery(
    { supplierCode: 'S', sessionId: session.id, expectedGradeWeights: [{ grade: 'A', weightKg: 10 }] },
    'delivery-soil',
  );
  const c1 = app.createContainer({ capacityKg: 30 }, 'c-prod');
  const c2 = app.createContainer({ capacityKg: 30 }, 'c-soil');

  const prodBasket = app.receive(
    {
      deliveryId: delivery.id,
      sessionId: session.id,
      containerId: c1.id,
      supplier: 'S',
      product: 'T',
      grade: 'A',
      size: 'L',
      weightKg: 10,
    },
    'rcv-prod',
  );
  assert.equal(prodBasket.isTerminalOnly, false);

  // Weighing خاک works without specifying custom grades/sizes and mixes cleanly with main product
  const soilBasket = app.receive(
    {
      deliveryId: delivery.id,
      sessionId: session.id,
      containerId: c2.id,
      supplier: 'S',
      product: 'PRO-SOIL',
      grade: '',
      size: '',
      weightKg: 3.5,
    },
    'rcv-soil',
  );
  assert.equal(soilBasket.isTerminalOnly, true);

  const completed = app.completeDelivery(delivery.id, { sessionId: session.id }, 'complete-soil');
  assert.equal(completed.delivery.receivedTotalKg, 13.5);
  assert.equal(completed.delivery.soilTotalKg, 3.5);
  assert.equal(completed.soilTotalKg, 3.5);

  const managerAlert = app.state.exceptions.find(
    (x) => x.type === 'SOIL_WEIGHT_REPORTED' && x.entityId === delivery.id,
  );
  assert.ok(managerAlert);
  assert.equal(managerAlert.severity, 'INFO');
  assert.equal(managerAlert.supervisorOnly, true);
  assert.equal(managerAlert.nonBlocking, true);
  assert.equal(managerAlert.shortageDetails.soilWeightKg, 3.5);
  assert.match(managerAlert.note, /3\.5 kg خاک/);

  // Fulfillment keeps Grade A clean (10 kg, not 13.5 kg) while exposing soilTotalKg
  const scorecard = app.deliveryFulfillment(delivery.id);
  assert.equal(scorecard.soilTotalKg, 3.5);
  assert.equal(scorecard.grades.find((g) => g.grade === 'A')?.receivedPreSortKg, 10);

  // Inventory marks خاک as terminal-only and sorting rejects it
  const invSoil = app.inventory().find((x) => x.id === soilBasket.id);
  assert.equal(invSoil?.isTerminalOnly, true);
  app.moveDeliveryContainers(delivery.id, { sessionId: session.id }, 'move-soil-cold');
  assert.throws(
    () =>
      app.enterSorting(
        { sessionId: session.id, items: [{ containerId: c2.id, batchId: soilBasket.id }] },
        'sort-soil-blocked',
      ),
    (e) => e.code === 'SORT_TERMINAL_ONLY_PRODUCT_FORBIDDEN',
  );
});
