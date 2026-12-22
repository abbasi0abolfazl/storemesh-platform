import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { StoreMesh } from '../src/domain.js';
import { AuthService } from '../src/auth.js';
import { createServer } from '../src/server.js';

test('a different operator cannot change another operator session or capture its measurements', async () => {
  const app=new StoreMesh(),auth=new AuthService({secret:'synthetic-phase4-secret'});
  const owner=randomUUID(),other=randomUUID();
  auth.addUser({id:owner,username:'owner',password:'test-password',roles:['RECEIVING_OPERATOR']});
  auth.addUser({id:other,username:'other',password:'test-password',roles:['RECEIVING_OPERATOR']});
  const session=app.openSession(owner,'TEST-DEVICE','RECEIVING','RECEIVING_OPERATOR');
  const scale=app.registerDevice({code:'P4-SCALE',type:'SCALE',assignedStation:'RECEIVING'},randomUUID());
  const server=createServer({app,auth});server.listen(0,'127.0.0.1');await once(server,'listening');
  const base=`http://127.0.0.1:${server.address().port}`;
  try {
    const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'other',password:'test-password',deviceId:'TEST-DEVICE'})});
    const token=(await login.json()).data.token;
    const post=async(path,body)=>fetch(base+path,{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json','idempotency-key':randomUUID()},body:JSON.stringify(body)});
    const before=app.state.measurements.length;
    assert.equal((await post('/api/measurements',{sessionId:session.id,scaleId:scale.id,purpose:'RECEIVING',rawReadingKg:5})).status,403);
    assert.equal(app.state.measurements.length,before);
    assert.equal((await post(`/api/sessions/${session.id}/suspend`,{})).status,403);
    assert.equal(session.status,'ACTIVE');
  } finally {server.close();server.closeAllConnections?.();await once(server,'close')}
});

test('role removal and account disablement take effect for an existing token',async()=>{
  const auth=new AuthService({secret:'synthetic-phase4-secret'}),id=randomUUID();
  auth.addUser({id,username:'worker',password:'test-password',roles:['RECEIVING_OPERATOR']});
  const token=auth.login('worker','test-password');
  await auth.revokeRole(id,'RECEIVING_OPERATOR');
  assert.deepEqual(auth.verify(token)?.permissions,[]);
  auth.users.get('worker').status='DISABLED';
  assert.equal(auth.verify(token),null);
});

test('malformed token headers are rejected without throwing',()=>{
  const auth=new AuthService({secret:'synthetic-phase4-secret'});
  assert.equal(auth.verify('bnVsbA.abc.def'),null);
});

test('new role assignment cannot expand existing token roles and all-access permissions survive',async()=>{
  const auth=new AuthService({secret:'synthetic-phase4-secret'}),id=randomUUID();
  auth.addUser({id,username:'snapshot-worker',password:'test-password',roles:['RECEIVING_OPERATOR']});
  const old=auth.login('snapshot-worker','test-password');
  assert.deepEqual(auth.verify(old).permissions,['*']);
  await auth.assignRole(id,'QUALITY_OPERATOR');
  assert.deepEqual(auth.verify(old).permissions,['*']);
  assert.deepEqual(auth.verify(old).roles,['RECEIVING_OPERATOR']);
  const fresh=auth.verify(auth.login('snapshot-worker','test-password'));
  assert.deepEqual(fresh.permissions,['*']);assert.ok(fresh.roles.includes('QUALITY_OPERATOR'));
});


test('non-ASCII token signatures are rejected without throwing',()=>{
  const auth=new AuthService({secret:'synthetic-phase4-secret'});
  auth.addUser({id:'worker',username:'unicode-worker',password:'test-password',roles:['VIEWER']});
  const token=auth.login('unicode-worker','test-password');
  assert.equal(auth.verify(token.replace(/\.[^.]+$/,'.'+'é'.repeat(43))),null);
});

test('protected routes require a Bearer authorization scheme',async()=>{
  const auth=new AuthService({secret:'synthetic-phase4-secret'});
  auth.addUser({id:randomUUID(),username:'scheme-viewer',password:'test-password',roles:['VIEWER']});
  const token=auth.login('scheme-viewer','test-password');
  const server=createServer({app:new StoreMesh(),auth});server.listen(0,'127.0.0.1');await once(server,'listening');
  const base=`http://127.0.0.1:${server.address().port}`;
  try {
    for (const header of [token,`Basic ${token}`]) assert.equal((await fetch(base+'/api/inventory',{headers:{authorization:header}})).status,401);
    for (const scheme of ['Bearer','bearer']) assert.equal((await fetch(base+'/api/inventory',{headers:{authorization:`${scheme} ${token}`}})).status,200);
  } finally {server.close();server.closeAllConnections?.();await once(server,'close')}
});

for (const mode of ['password','badge']) {
  test(`public ${mode} login enforces credentials, account state, signed session identity and audit redaction`,async()=>{
    const app=new StoreMesh(),auth=new AuthService({secret:'synthetic-phase4-login-secret',lockThreshold:2});
    const id=randomUUID(),username=`public-${mode}`;
    auth.addUser({id,username,password:'private-password',roles:['VIEWER']});
    const badge=auth.assignBadge(id),pin=auth.assignPin(id);
    const credentials=mode==='password'?{username,password:'private-password'}:{badgeCode:badge.badgeCode,pin:pin.pin};
    const path=mode==='password'?'/api/auth/login':'/api/auth/login-badge';
    const successEvent=mode==='password'?'LOGIN_SUCCEEDED':'BADGE_LOGIN_SUCCEEDED';
    const failedEvent=mode==='password'?'LOGIN_FAILED':'BADGE_LOGIN_FAILED';
    const server=createServer({app,auth});server.listen(0,'127.0.0.1');await once(server,'listening');
    const base=`http://127.0.0.1:${server.address().port}`;
    const login=body=>fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    const deny=async body=>{
      const response=await login(body),payload=await response.json();
      assert.equal(response.status,401);assert.equal(payload.success,false);assert.equal(payload.errorCode,'INVALID_CREDENTIALS');
      assert.equal(payload.data,undefined);
    };
    try {
      const response=await login({...credentials,deviceId:'P4-LOGIN-DEVICE'}),payload=await response.json();
      assert.equal(response.status,200);assert.equal(payload.success,true);
      const identity=auth.verify(payload.data.token);
      assert.equal(identity.sub,id);assert.equal(identity.username,username);assert.equal(identity.deviceId,'P4-LOGIN-DEVICE');
      assert.deepEqual(identity.roles,['VIEWER']);assert.deepEqual(identity.permissions,['*']);
      assert.equal(auth.sessions.get(identity.jti).userId,id);
      assert.equal((await fetch(base+'/api/inventory',{headers:{authorization:`Bearer ${payload.data.token}`}})).status,200);
      await deny(mode==='password'?{username:'unknown-account',password:'private-password'}:{badgeCode:'unknown-badge',pin:pin.pin});
      await deny(mode==='password'?{...credentials,password:'wrong-password'}:{...credentials,pin:'wrong-pin'});
      await deny(mode==='password'?{...credentials,password:'wrong-password'}:{...credentials,pin:'wrong-pin'});
      assert.equal(auth.userById(id).status,'LOCKED');
      await deny(credentials);
      auth.userById(id).status='DISABLED';
      await deny(credentials);
      assert.equal(auth.verify(payload.data.token),null);
      assert.equal(auth.sessions.size,1,'failed authentication must not create sessions');
      const history=JSON.stringify(app.state.audit);
      assert.ok(history.includes(successEvent));assert.ok(history.includes(failedEvent));
      for(const secret of ['private-password','wrong-password',badge.badgeCode,pin.pin,payload.data.token])assert.ok(!history.includes(secret),'audit must not expose credentials or bearer tokens');
    } finally {server.close();server.closeAllConnections?.();await once(server,'close')}
  });
}

test('login routes reject malformed JSON and non-object bodies without internal errors or sessions',async()=>{
  const app=new StoreMesh(),auth=new AuthService({secret:'synthetic-phase4-input-secret'});
  auth.addUser({id:randomUUID(),username:'input-user',password:'test-password',roles:['VIEWER']});
  const server=createServer({app,auth});server.listen(0,'127.0.0.1');await once(server,'listening');
  try {const base=`http://127.0.0.1:${server.address().port}`;
    for(const path of ['/api/auth/login','/api/auth/login-badge'])for(const raw of ['null','[]','true','"invalid"','{"unfinished":']){
      const response=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:raw});const payload=await response.json();assert.equal(response.status,400,`${path}: ${raw}`);assert.equal(payload.errorCategory,'VALIDATION');assert.equal(auth.sessions.size,0);
    }
    for(const body of [{},{username:'input-user'},{username:'input-user',password:42}]){const response=await fetch(base+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});assert.equal(response.status,400);assert.equal((await response.json()).errorCode,'LOGIN_FIELDS_INVALID');assert.equal(auth.sessions.size,0)}
  }finally{server.close();server.closeAllConnections?.();await once(server,'close')}
});

test('removing a permission from an assigned role revokes the existing token at the HTTP boundary',async()=>{
  const app=new StoreMesh(),auth=new AuthService({secret:'synthetic-phase4-role-permission-secret'});
  auth.addUser({id:randomUUID(),username:'role-worker',password:'test-password',roles:['RECEIVING_OPERATOR']});
  const token=auth.login('role-worker','test-password');
  await auth.updateRole('RECEIVING_OPERATOR',{permissions:['inventory:read']});
  assert.deepEqual(auth.verify(token).permissions,['inventory:read']);
  const server=createServer({app,auth});server.listen(0,'127.0.0.1');await once(server,'listening');
  try {const base=`http://127.0.0.1:${server.address().port}`,headers={authorization:`Bearer ${token}`,'content-type':'application/json','idempotency-key':randomUUID()};const response=await fetch(base+'/api/receiving',{method:'POST',headers,body:'{}'});assert.equal(response.status,403);assert.equal((await response.json()).errorCode,'FORBIDDEN');assert.equal((await fetch(base+'/api/inventory',{headers})).status,200);assert.equal(app.state.batches.length,0);}finally{server.close();server.closeAllConnections?.();await once(server,'close')}
});

test('outbox requeue HTTP requires bounded idempotency and replays without duplicate audit',async()=>{
  const app=new StoreMesh(),auth=new AuthService({secret:'phase4-outbox-test-secret'});
  auth.addUser({id:randomUUID(),username:'recovery',password:'test-password',roles:['MANAGER']});
  auth.addUser({id:randomUUID(),username:'observer',password:'test-password',roles:['VIEWER']});
  const token=auth.login('recovery','test-password'),viewer=auth.login('observer','test-password');
  const event=app.record('RECOVERY_TEST',null,{}),other=app.record('RECOVERY_TEST',null,{});
  for(const item of app.state.outbox){item.status='DEAD_LETTER';item.attempts=5;item.nextAttemptAt='2026-01-01T00:00:00Z';item.deadLetterReason='failed'}
  const server=createServer({app,auth,requireAuth:true});server.listen(0,'127.0.0.1');await once(server,'listening');
  const post=async(id,key,credential=token)=>{const headers={'content-type':'application/json'};if(credential)headers.authorization=`Bearer ${credential}`;if(key!==null)headers['idempotency-key']=key;const response=await fetch(`http://127.0.0.1:${server.address().port}/api/outbox/${id}/requeue`,{method:'POST',headers,body:'{}'});return{status:response.status,body:await response.json()}};
  try{
    assert.equal((await post(event.id,randomUUID(),null)).status,401);const viewerRequeue=await post(other.id,randomUUID(),viewer);assert.equal(viewerRequeue.status,200);assert.equal(viewerRequeue.body.data.status,'PENDING');
    assert.equal((await post(event.id,null)).status,400);assert.equal((await post(event.id,'x'.repeat(129))).status,400);
    assert.equal((await post(randomUUID(),randomUUID())).status,404);
    const key='x'.repeat(128),first=await post(event.id,key);assert.equal(first.status,200);assert.equal(first.body.data.status,'PENDING');assert.equal(first.body.data.attempts,0);assert.equal(first.body.data.nextAttemptAt,null);assert.equal(first.body.data.deadLetterReason,undefined);
    const count=app.state.audit.filter(x=>x.type==='OUTBOX_EVENT_REQUEUED'&&x.result==='SUCCESS').length;
    assert.deepEqual(await post(event.id,key),first);assert.equal(app.state.audit.filter(x=>x.type==='OUTBOX_EVENT_REQUEUED'&&x.result==='SUCCESS').length,count);
    assert.equal((await post(other.id,key)).status,409);assert.equal((await post(event.id,randomUUID())).status,409);
  }finally{server.close();server.closeAllConnections?.();await once(server,'close')}
});
