import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { StoreMesh } from '../src/domain.js';
import { PostgresRepository } from '../src/postgres-repository.js';

test('unconsumed receiving measurement survives a repository reconnect', {timeout:30000}, async()=>{
  assert.equal(process.env.STOREMESH_DISPOSABLE_TEST_DB,'yes');assert.ok(process.env.DATABASE_URL);
  const site=`P1-MEASURE-${randomUUID()}`,first=new PostgresRepository({siteCode:site});
  let measurement;
  try{
    const app=new StoreMesh({site,initialState:await first.load(),seedDemoReferences:true});app.repository=first;
    const session=app.openSession('receiver','TEST-DEVICE','RECEIVING','RECEIVING_OPERATOR');
    const scale=app.registerDevice({code:`SCALE-${randomUUID()}`,type:'SCALE',assignedStation:'RECEIVING'},randomUUID());
    measurement=app.captureMeasurement({sessionId:session.id,scaleId:scale.id,purpose:'RECEIVING',rawReadingKg:5},randomUUID());
    await app.flush();
    const persisted=await first.pool.query('SELECT id,batch_id,consumed_at FROM measurements WHERE site_id=$1 AND id=$2',[first.siteId,measurement.id]);
    assert.equal(persisted.rowCount,1);assert.equal(persisted.rows[0].batch_id,null);assert.equal(persisted.rows[0].consumed_at,null);
  } finally {await first.close()}
  const second=new PostgresRepository({siteCode:site});
  try{
    const state=await second.load();
    const restored=state.measurements.find(item=>item.id===measurement.id);
    assert.ok(restored,'unconsumed measurement was persisted but missing after repository reload');
    assert.equal(restored.purpose,'RECEIVING');assert.equal(Number(restored.weightKg),5);
  } finally {await second.close()}
});
