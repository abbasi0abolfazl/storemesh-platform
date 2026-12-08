import test from 'node:test';
import assert from 'node:assert/strict';
import { StoreMesh } from '../src/domain.js';

test('lost quarantine acknowledgement can be replayed with the same key without another decision', () => {
  const app = new StoreMesh();
  const session = app.openSession('quality-user', 'TEST-DEVICE', 'QC', 'QUALITY_OPERATOR');
  const container = app.createContainer({ capacityKg: 20 }, 'container');
  const batch = app.receive({ sessionId: session.id, containerId: container.id, supplier: 'S', product: 'T', grade: 'A', size: 'L', weightKg: 5 }, 'receive');
  const checklist = app.createQcChecklist({ code: 'QC-REPLAY', product: 'T', stage: 'RECEIVING', name: 'Receiving QC', items: [{ code: 'SAFE', prompt: 'Safe' }] }, 'checklist');
  const input = { sessionId: session.id, batchId: batch.id, stage: 'RECEIVING', checklistId: checklist.id, responses: [{ itemCode: 'SAFE', value: false }], result: 'QUARANTINED', inspectorId: 'inspector', actorRoles: ['QUALITY_OPERATOR'], attestation: { confirmed: true, role: 'QUALITY_OPERATOR' } };
  const first = app.qualityCheck(input, 'qc-replay');
  const auditCount = app.state.audit.length;
  const second = app.qualityCheck(input, 'qc-replay');
  assert.deepEqual(second, first);
  assert.equal(app.state.qualityChecks.length, 1);
  assert.equal(app.state.audit.length, auditCount);
  assert.throws(() => app.qualityCheck(input, 'new-key'), error => error.code === 'BATCH_ALREADY_QUARANTINED');
  assert.throws(() => app.qualityCheck({ ...input, inspectorId: 'other' }, 'qc-replay'), error => error.code === 'IDEMPOTENCY_PAYLOAD_MISMATCH');
});
