import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { PostgresRepository } from '../src/postgres-repository.js';

const key = () => randomUUID();
const childSource = `import {createRuntimeServer,installRuntimeShutdown} from './src/server.js';
const server=await createRuntimeServer();
installRuntimeShutdown(server);
server.listen(0,'127.0.0.1',()=>console.log('READY '+server.address().port));`;

test('authenticated receiving and inventory run against PostgreSQL without Cloud and survive a Site restart', {timeout: 60000}, async () => {
  assert.equal(process.env.STOREMESH_DISPOSABLE_TEST_DB, 'yes');
  assert.ok(process.env.DATABASE_URL);
  const site = `P1-HTTP-${randomUUID()}`, repository = new PostgresRepository({siteCode:site});
  let child, base, stderr = '';
  const start = async () => {
    const env = {...process.env, SITE_CODE:site, PGAPPNAME:site, NODE_ENV:'test', AUTH_REQUIRED:'true', AUTH_SECRET:'phase1-synthetic-secret', ALLOW_DEMO_CREDENTIALS:'true', BOOTSTRAP_ADMIN_USER:'admin', BOOTSTRAP_ADMIN_PASSWORD:'storemesh-demo'};
    delete env.CLOUD_URL; delete env.SITE_SYNC_KEY;
    child = spawn(process.execPath, ['--input-type=module', '-e', childSource], {cwd:process.cwd(), env, stdio:['ignore','pipe','pipe']});
    child.stderr.on('data', data => { stderr += data; });
    let output = '';
    const port = await new Promise((resolve,reject) => {
      const timer=setTimeout(()=>reject(Error('Site startup timed out')),15000);
      child.once('error',error=>{clearTimeout(timer);reject(error)});
      child.once('exit',()=>{clearTimeout(timer);reject(Error(`Site exited before readiness: ${stderr}`))});
      child.stdout.on('data',chunk=>{output+=chunk;const found=output.match(/READY (\d+)/);if(found){clearTimeout(timer);resolve(found[1])}});
    });
    base = `http://127.0.0.1:${port}`;
  };
  const stop = async () => { if (child && child.exitCode === null && child.signalCode === null) { child.kill('SIGTERM'); await once(child, 'exit'); } child = null; };
  let token;
  const request = async (path, {method='GET', body, idempotency=key(), auth=token}={}) => {
    const response = await fetch(base+path, {method, headers:{...(auth ? {authorization:`Bearer ${auth}`} : {}), ...(body ? {'content-type':'application/json'} : {}), ...(method==='POST' ? {'idempotency-key':idempotency} : {})}, ...(body ? {body:JSON.stringify(body)} : {}), signal:AbortSignal.timeout(10000)});
    return {status:response.status, body:await response.json()};
  };
  const post = (path, body, options={}) => request(path,{method:'POST',body,...options});
  const ok = result => { assert.equal(result.status,201,JSON.stringify(result.body)); return result.body.data; };
  try {
    await start();
    assert.equal((await request('/health',{auth:null})).status,200);
    assert.equal((await request('/ready',{auth:null})).status,200);
    assert.equal((await request('/api/inventory',{auth:null})).status,401);
    const operatorLogin = await post('/api/auth/login',{username:'operator',password:'operator-demo',deviceId:'TEST-DEVICE'},{auth:null});
    assert.equal(operatorLogin.status,200);
    assert.equal((await post('/api/devices',{code:'FORBIDDEN',type:'SCALE'},{auth:operatorLogin.body.data.token})).status,403);
    assert.equal((await post('/api/quality-checks',{},{auth:operatorLogin.body.data.token})).status,403);
    const login = await post('/api/auth/login',{username:'admin',password:'storemesh-demo',deviceId:'TEST-DEVICE'},{auth:null});
    assert.equal(login.status,200); token=login.body.data.token;
    const scale=ok(await post('/api/devices',{code:`SCALE-${key()}`,type:'SCALE',assignedStation:'RECEIVING'}));
    const session=ok(await post('/api/sessions',{deviceId:'TEST-DEVICE',station:'RECEIVING'}));
    const container=ok(await post('/api/containers',{capacityKg:20}));
    const delivery=ok(await post('/api/deliveries',{supplierCode:'S',sessionId:session.id}));
    const badWeight=await post('/api/measurements',{sessionId:session.id,scaleId:scale.id,purpose:'RECEIVING',rawReadingKg:0});
    assert.equal(badWeight.status,400);
    const measurement=ok(await post('/api/measurements',{sessionId:session.id,scaleId:scale.id,purpose:'RECEIVING',rawReadingKg:5}));
    const payload={deliveryId:delivery.id,sessionId:session.id,containerId:container.id,supplier:'S',product:'T',grade:'A',size:'L',measurementId:measurement.id};
    const invalid=await post('/api/receiving',{...payload,containerId:randomUUID()});
    assert.ok(invalid.status >= 400 && invalid.status < 500);
    const receiveKey=key(), received=ok(await post('/api/receiving',payload,{idempotency:receiveKey}));
    assert.equal(ok(await post('/api/receiving',payload,{idempotency:receiveKey})).id,received.id);
    assert.equal((await post('/api/receiving',{...payload,product:'Fruit'},{idempotency:receiveKey})).status,409);
    const inventory=await request('/api/inventory'); assert.equal(inventory.status,200);
    assert.ok(inventory.body.items.some(item=>item.id===received.id && Number(item.weightKg)===5));
    const completed=ok(await post(`/api/deliveries/${delivery.id}/complete`,{sessionId:session.id}));
    const after=await repository.load();
    assert.equal(after.deliveries.find(item=>item.id===delivery.id).status,'COMPLETED');
    assert.ok(after.batches.some(item=>item.id===completed.receivingBatch.id));
    assert.ok(after.inventoryLedger.some(item=>item.entityId===received.id));
    const receivedAudit=after.audit.find(item=>item.type==='BATCH_RECEIVED' && item.entityId===received.id);
    assert.ok(receivedAudit && receivedAudit.userId && receivedAudit.deviceId==='TEST-DEVICE');
    assert.ok(after.outbox.some(item=>item.type==='BATCH_RECEIVED' && item.entityId===received.id && item.status==='PENDING'));
    assert.ok(after.idempotency.has(receiveKey));
    await stop(); await start();
    const loginAgain=await post('/api/auth/login',{username:'admin',password:'storemesh-demo',deviceId:'TEST-DEVICE'},{auth:null});
    assert.equal(loginAgain.status,200); token=loginAgain.body.data.token;
    const reloaded=await request('/api/inventory'); assert.equal(reloaded.status,200);
    assert.ok(reloaded.body.items.some(item=>item.id===completed.receivingBatch.id));
    assert.equal(ok(await post('/api/receiving',payload,{idempotency:receiveKey})).id,received.id);
    // Hold a real PostgreSQL transaction at the batch insert, then signal its actual Site process.
    const secondContainer=ok(await post('/api/containers',{capacityKg:20}));
    const secondDelivery=ok(await post('/api/deliveries',{supplierCode:'S',sessionId:session.id}));
    const secondMeasurement=ok(await post('/api/measurements',{sessionId:session.id,scaleId:scale.id,purpose:'RECEIVING',rawReadingKg:4}));
    // The pending measurement must remain usable after an actual Site restart.
    await stop();await start();
    const restartedLogin=await post('/api/auth/login',{username:'admin',password:'storemesh-demo',deviceId:'TEST-DEVICE'},{auth:null});
    assert.equal(restartedLogin.status,200);token=restartedLogin.body.data.token;
    const secondPayload={...payload,containerId:secondContainer.id,deliveryId:secondDelivery.id,measurementId:secondMeasurement.id};
    const secondKey=key(), trigger=`p1_pause_${key().replaceAll('-','')}`, lockA=129843, lockB=Math.floor(Math.random()*1000000000);
    const locker=await repository.pool.connect();
    let exitedEarly=false, inFlight;
    try {
      await locker.query('SELECT pg_advisory_lock($1,$2)',[lockA,lockB]);
      await repository.pool.query(`CREATE FUNCTION public.${trigger}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.site_id = '${repository.siteId}'::uuid THEN PERFORM pg_advisory_xact_lock(${lockA},${lockB}); END IF; RETURN NEW; END $$`);
      await repository.pool.query(`CREATE TRIGGER ${trigger} BEFORE INSERT ON public.batches FOR EACH ROW EXECUTE FUNCTION public.${trigger}()`);
      inFlight=post('/api/receiving',secondPayload,{idempotency:secondKey}).catch(error=>({networkError:error.message}));
      let blocked=false;
      for(let attempt=0;attempt<100;attempt++){
        const result=await repository.pool.query("SELECT 1 FROM pg_stat_activity WHERE application_name=$1 AND wait_event_type='Lock' AND wait_event='advisory'",[site]);
        if(result.rowCount){blocked=true;break}
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      assert.equal(blocked,true,'Site transaction never reached the controlled database lock');
      const exit=once(child,'exit');
      child.kill('SIGTERM');
      exitedEarly=await Promise.race([exit.then(()=>true),new Promise(resolve=>setTimeout(()=>resolve(false),500))]);
      await locker.query('SELECT pg_advisory_unlock($1,$2)',[lockA,lockB]);
      const outcome=await Promise.race([inFlight,new Promise((_,reject)=>setTimeout(()=>reject(Error('in-flight request did not settle')),10000))]);
      const [exitCode,exitSignal]=await Promise.race([exit,new Promise((_,reject)=>setTimeout(()=>reject(Error('Site did not terminate after draining')),10000))]);
      child=null;
      await repository.pool.query(`DROP TRIGGER ${trigger} ON public.batches`);
      await start();
      const nextLogin=await post('/api/auth/login',{username:'admin',password:'storemesh-demo',deviceId:'TEST-DEVICE'},{auth:null});
      assert.equal(nextLogin.status,200);token=nextLogin.body.data.token;
      const retry=await post('/api/receiving',secondPayload,{idempotency:secondKey});
      const batch=ok(retry);
      const persisted=await repository.load();
      assert.equal(persisted.batches.filter(item=>item.id===batch.id).length,1);
      assert.equal(persisted.audit.filter(item=>item.type==='BATCH_RECEIVED'&&item.entityId===batch.id).length,1);
      assert.equal(persisted.outbox.filter(item=>item.type==='BATCH_RECEIVED'&&item.entityId===batch.id).length,1);
      assert.equal(exitedEarly,false,'Site exited on SIGTERM while a database transaction was still blocked');
      assert.equal(outcome.status,201,`in-flight request did not complete successfully: ${JSON.stringify(outcome)}`);
      assert.equal(exitCode,0,`Site exited abnormally after SIGTERM: signal=${exitSignal}`);
      assert.equal(exitSignal,null);
    } finally {
      await locker.query('SELECT pg_advisory_unlock($1,$2)',[lockA,lockB]).catch(()=>{});
      locker.release();
      await repository.pool.query(`DROP TRIGGER IF EXISTS ${trigger} ON public.batches`);
      await repository.pool.query(`DROP FUNCTION IF EXISTS public.${trigger}()`);
    }
  } finally { await stop(); await repository.close(); }
});
