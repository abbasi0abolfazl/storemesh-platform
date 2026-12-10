import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { StoreMesh } from '../src/domain.js';
import { PostgresRepository } from '../src/postgres-repository.js';

assert.equal(process.env.STOREMESH_DISPOSABLE_TEST_DB,'yes');
assert.ok(process.env.DATABASE_URL && process.env.PHASE1_UPGRADE_FILE);
const mode=process.argv[2];
assert.ok(['seed','verify'].includes(mode));
const saved=mode==='verify'?JSON.parse(await readFile(process.env.PHASE1_UPGRADE_FILE,'utf8')):null;
const site=saved?.site??`P1-UPGRADE-${randomUUID()}`;
const repo=new PostgresRepository({siteCode:site});
try {
  const rows=await repo.pool.query("SELECT version FROM schema_migrations WHERE version LIKE '079_%' OR version LIKE '080_%' ORDER BY version");
  assert.ok(rows.rows.some(row=>row.version.startsWith('079_')));
  assert.equal(rows.rows.some(row=>row.version.startsWith('080_')),mode==='verify');
  if(mode==='seed'){
    const app=new StoreMesh({site,initialState:await repo.load(),seedDemoReferences:true});app.repository=repo;
    const session=app.openSession('receiver','TEST-DEVICE','RECEIVING','RECEIVING_OPERATOR');
    const container=app.createContainer({capacityKg:20},randomUUID());
    const delivery=app.startDelivery({sessionId:session.id,supplierCode:'S'},randomUUID());
    const receiveKey=randomUUID();
    const batch=app.receive({sessionId:session.id,containerId:container.id,deliveryId:delivery.id,supplier:'S',product:'T',grade:'A',size:'L',weightKg:5},receiveKey);
    await app.flush();
    await writeFile(process.env.PHASE1_UPGRADE_FILE,JSON.stringify({site,sessionId:session.id,containerId:container.id,deliveryId:delivery.id,batchId:batch.id,receiveKey}));
    console.log('schema 079 synthetic receiving fixture committed');
  } else {
    const state=await repo.load();
    const batch=state.batches.find(item=>item.id===saved.batchId);
    assert.ok(batch);assert.equal(Number(batch.weightKg),5);assert.equal(batch.containerId,saved.containerId);assert.equal(batch.deliveryId,saved.deliveryId);
    assert.ok(state.sessions.some(item=>item.id===saved.sessionId));
    assert.ok(state.deliveries.some(item=>item.id===saved.deliveryId));
    assert.ok(state.containers.some(item=>item.id===saved.containerId && item.batchIds.includes(saved.batchId)));
    assert.ok(state.inventoryLedger.some(item=>item.entityId===saved.batchId));
    assert.ok(state.audit.some(item=>item.type==='BATCH_RECEIVED'&&item.entityId===saved.batchId));
    assert.ok(state.outbox.some(item=>item.type==='BATCH_RECEIVED'&&item.entityId===saved.batchId));
    assert.ok(state.idempotency.has(saved.receiveKey));
    console.log('schema 080 development upgrade preserves receiving relationships, ledger, audit, outbox and idempotency');
  }
} finally { await repo.close(); }
