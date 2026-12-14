import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { StoreMesh } from '../src/domain.js';
import { PostgresRepository } from '../src/postgres-repository.js';

test('receiving failure rolls back persisted state and same key can safely retry', {timeout:30000}, async () => {
  assert.equal(process.env.STOREMESH_DISPOSABLE_TEST_DB, 'yes');
  assert.ok(process.env.DATABASE_URL);
  const site=`P1-RECEIVE-${randomUUID()}`, repository=new PostgresRepository({siteCode:site});
  const app=new StoreMesh({site,initialState:await repository.load(),seedDemoReferences:true});
  app.repository=repository;
  const id=()=>randomUUID(), sqlName=`p1_rx_${id().replaceAll('-','')}`, requestKey=`p1-receive-${id()}`;
  const snapshot=async()=>{
    const state=await repository.load();
    const measurements=(await repository.pool.query('SELECT id,batch_id,consumed_at,consumed_by FROM measurements WHERE site_id=$1 ORDER BY id',[repository.siteId])).rows;
    return {deliveries:state.deliveries, batches:state.batches, containers:state.containers, measurements,
      inventoryLedger:state.inventoryLedger, audit:state.audit, outbox:state.outbox,
      idempotency:[...state.idempotency.entries()]};
  };
  try {
    const session=app.openSession('receiver','TEST-DEVICE','RECEIVING','RECEIVING_OPERATOR');
    const scale=app.registerDevice({code:`SCALE-${id()}`,type:'SCALE',assignedStation:'RECEIVING'},id());
    const container=app.createContainer({capacityKg:20},id());
    const delivery=app.startDelivery({supplierCode:'S',sessionId:session.id},id());
    const measurement=app.captureMeasurement({sessionId:session.id,scaleId:scale.id,purpose:'RECEIVING',rawReadingKg:5},id());
    await app.flush();
    const before=await snapshot();
    await repository.pool.query(`CREATE FUNCTION public.${sqlName}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.idempotency_key LIKE 'p1-receive-%' THEN RAISE EXCEPTION 'phase1 receiving injected failure'; END IF; RETURN NEW; END $$`);
    await repository.pool.query(`CREATE TRIGGER ${sqlName} BEFORE INSERT ON public.idempotency_records FOR EACH ROW EXECUTE FUNCTION public.${sqlName}()`);
    const input={deliveryId:delivery.id,sessionId:session.id,containerId:container.id,supplier:'S',product:'T',grade:'A',size:'L',measurementId:measurement.id,requireMeasurement:true};
    app.receive(input,requestKey);
    await assert.rejects(app.flush(), /phase1 receiving injected failure/);
    assert.deepEqual(await snapshot(),before);
    await repository.pool.query(`DROP TRIGGER ${sqlName} ON public.idempotency_records`);
    const batch=app.receive(input,requestKey); await app.flush();
    assert.equal(app.receive(input,requestKey).id,batch.id);
    assert.throws(()=>app.receive({...input,product:'Fruit'},requestKey), error=>error.code==='IDEMPOTENCY_PAYLOAD_MISMATCH');
    const persisted=await snapshot();
    assert.equal(persisted.batches.filter(item=>item.id===batch.id).length,1);
    assert.equal(persisted.measurements.find(item=>item.id===measurement.id).consumed_by,'RECEIVING');
    assert.equal(persisted.inventoryLedger.filter(item=>item.entityId===batch.id).length,1);
    assert.equal(persisted.audit.filter(item=>item.type==='BATCH_RECEIVED'&&item.entityId===batch.id).length,1);
    assert.equal(persisted.outbox.filter(item=>item.type==='BATCH_RECEIVED'&&item.entityId===batch.id).length,1);
    assert.equal(persisted.idempotency.filter(([key])=>key===requestKey).length,1);
  } finally {
    await repository.pool.query(`DROP TRIGGER IF EXISTS ${sqlName} ON public.idempotency_records`);
    await repository.pool.query(`DROP FUNCTION IF EXISTS public.${sqlName}()`);
    await repository.close();
  }
});
