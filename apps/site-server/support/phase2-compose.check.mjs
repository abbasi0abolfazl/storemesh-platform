import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync,writeFileSync } from 'node:fs';
const config=Object.fromEntries(readFileSync(process.env.STOREMESH_ENV_FILE,'utf8').trim().split(/\r?\n/).map(x=>x.split('=')));
const base=process.env.STOREMESH_BASE_URL, file=process.env.STOREMESH_FIXTURE;
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
let token;
async function request(path,{method='GET',body,key,auth=token}={}){const res=await fetch(base+path,{method,headers:{...(auth?{authorization:`Bearer ${auth}`} : {}),...(body?{'content-type':'application/json'}:{}),...(key?{'idempotency-key':key}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(10000)});return {status:res.status,body:await res.json()};}
const post=(path,body,key=randomUUID())=>request(path,{method:'POST',body,key});
const ok=r=>{assert.equal(r.status,201,JSON.stringify(r.body));return r.body.data};
assert.equal((await request('/ready',{auth:null})).status,200);
assert.equal((await request('/api/inventory',{auth:null})).status,401);
const login=await post('/api/auth/login',{username:config.STOREMESH_ADMIN_USER,password:config.STOREMESH_ADMIN_PASSWORD,deviceId:'TEST-DEVICE'});assert.equal(login.status,200);token=login.body.data.token;
if(process.argv[2]==='rbac'){
  const viewer=await post('/api/auth/login',{username:'phase2-viewer',password:'synthetic-viewer-password',deviceId:'TEST-DEVICE'});assert.equal(viewer.status,200);
  assert.equal((await request('/api/inventory',{auth:viewer.body.data.token})).status,200);
  assert.equal((await request('/api/devices',{method:'POST',body:{code:'DENIED',type:'SCALE'},key:randomUUID(),auth:viewer.body.data.token})).status,403);
  console.log('Authenticated viewer RBAC verified');process.exit(0);
}
if(process.argv[2]==='create'){
  const devices=(await request('/api/devices')).body.items;
  const scale=devices.find(x=>x.code==='LOCAL-RECEIVING-SCALE');assert.ok(scale);
  const session=ok(await post('/api/sessions',{deviceId:'TEST-DEVICE',station:'RECEIVING'}));
  const container=ok(await post('/api/containers',{capacityKg:20}));
  const delivery=ok(await post('/api/deliveries',{supplierCode:'S',sessionId:session.id}));
  assert.equal((await post('/api/measurements',{sessionId:session.id,scaleId:scale.id,purpose:'RECEIVING',rawReadingKg:0})).status,400);
  const measurement=ok(await post('/api/measurements',{sessionId:session.id,scaleId:scale.id,purpose:'RECEIVING',rawReadingKg:5}));
  const payload={deliveryId:delivery.id,sessionId:session.id,containerId:container.id,supplier:'S',product:'T',grade:'A',size:'L',measurementId:measurement.id};
  const key=randomUUID(),received=ok(await post('/api/receiving',payload,key));
  assert.equal(ok(await post('/api/receiving',payload,key)).id,received.id);
  assert.equal((await post('/api/receiving',{...payload,product:'Fruit'},key)).status,409);
  const completed=ok(await post(`/api/deliveries/${delivery.id}/complete`,{sessionId:session.id}));
  writeFileSync(file,JSON.stringify({deliveryId:delivery.id,batchId:completed.receivingBatch.id,receivedId:received.id}));
}
const fixture=JSON.parse(readFileSync(file,'utf8'));
const inventory=await request('/api/inventory');assert.equal(inventory.status,200);assert.ok(inventory.body.items.some(x=>x.id===fixture.batchId||x.id===fixture.receivedId));
console.log(`Receiving and inventory ${process.argv[2]} verified`);
