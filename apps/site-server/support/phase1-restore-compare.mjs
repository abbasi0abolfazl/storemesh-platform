import assert from 'node:assert/strict';
import pg from 'pg';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

assert.equal(process.env.STOREMESH_DISPOSABLE_TEST_DB, 'yes');
assert.ok(process.env.DATABASE_URL && process.env.RESTORE_DATABASE_URL);
assert.notEqual(process.env.DATABASE_URL, process.env.RESTORE_DATABASE_URL);
const source=new pg.Client({connectionString:process.env.DATABASE_URL});
const restored=new pg.Client({connectionString:process.env.RESTORE_DATABASE_URL});
await Promise.all([source.connect(),restored.connect()]);
try {
  const {rows:sites}=await source.query("SELECT id,code FROM sites WHERE code LIKE 'P1-HTTP-%'");
  assert.equal(sites.length,1,'expected exactly one isolated HTTP scenario site');
  const site=sites[0].id;
  const tables=['deliveries','batches','containers','measurements','inventory_ledger','audit_events','outbox_events','idempotency_records'];
  for(const table of tables){
    const sql=`SELECT to_jsonb(t) AS row FROM public.${table} t WHERE site_id=$1 ORDER BY to_jsonb(t)::text`;
    const [a,b]=await Promise.all([source.query(sql,[site]),restored.query(sql,[site])]);
    assert.ok(a.rows.length>0,`${table} must contain operational data`);
    assert.deepEqual(b.rows,a.rows,`${table} changed after restore`);
    console.log(`${table}: ${a.rowCount} rows match`);
  }
  const joins=`SELECT to_jsonb(db) AS row FROM public.delivery_baskets db JOIN public.deliveries d ON d.id=db.delivery_id WHERE d.site_id=$1 ORDER BY to_jsonb(db)::text`;
  const [a,b]=await Promise.all([source.query(joins,[site]),restored.query(joins,[site])]);
  assert.ok(a.rowCount>0,'delivery-to-basket relationships missing');
  assert.deepEqual(b.rows,a.rows,'delivery-to-basket links changed after restore');
  const integrity=await restored.query(`SELECT count(*)::int AS n FROM public.delivery_baskets db JOIN public.deliveries d ON d.id=db.delivery_id JOIN public.batches b ON b.id=db.batch_id JOIN public.containers c ON c.id=db.container_id WHERE d.site_id=$1 AND b.site_id=d.site_id AND c.site_id=d.site_id`,[site]);
  assert.equal(integrity.rows[0].n,a.rowCount,'restored delivery links are not coherent');
  console.log(`delivery relationships: ${a.rowCount} match`);
  const env={...process.env,DATABASE_URL:process.env.RESTORE_DATABASE_URL,SITE_CODE:sites[0].code,NODE_ENV:'test',AUTH_REQUIRED:'true',AUTH_SECRET:'phase1-synthetic-secret',ALLOW_DEMO_CREDENTIALS:'true',BOOTSTRAP_ADMIN_USER:'admin',BOOTSTRAP_ADMIN_PASSWORD:'storemesh-demo'};
  delete env.CLOUD_URL;delete env.SITE_SYNC_KEY;
  const child=spawn(process.execPath,['--input-type=module','-e',"import {createRuntimeServer} from './src/server.js';const server=await createRuntimeServer();server.listen(0,'127.0.0.1',()=>console.log('READY '+server.address().port));"],{cwd:process.cwd(),env,stdio:['ignore','pipe','pipe']});
  let stderr='';child.stderr.on('data',chunk=>{stderr+=chunk});
  try{
    let output='';
    const port=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('restored Site startup timed out')),15000);
      child.once('error',error=>{clearTimeout(timer);reject(error)});
      child.once('exit',()=>{clearTimeout(timer);reject(Error(`restored Site exited: ${stderr}`))});
      child.stdout.on('data',chunk=>{output+=chunk;const match=output.match(/READY (\d+)/);if(match){clearTimeout(timer);resolve(match[1])}});
    });
    const base=`http://127.0.0.1:${port}`;
    const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'admin',password:'storemesh-demo',deviceId:'TEST-DEVICE'}),signal:AbortSignal.timeout(10000)});
    assert.equal(login.status,200);const token=(await login.json()).data.token;
    const inventory=await fetch(base+'/api/inventory',{headers:{authorization:`Bearer ${token}`},signal:AbortSignal.timeout(10000)});
    assert.equal(inventory.status,200);const body=await inventory.json();
    assert.ok(body.items.some(item=>Number(item.weightKg)>0),'restored Site did not expose receiving inventory');
    console.log('restored Site authenticated inventory read passed');
  } finally { if(child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')} }
} finally { await Promise.all([source.end(),restored.end()]); }
