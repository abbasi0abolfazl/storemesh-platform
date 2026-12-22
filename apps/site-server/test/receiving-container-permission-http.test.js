import test from'node:test';
import assert from'node:assert/strict';
import{once}from'node:events';
import{randomUUID}from'node:crypto';
import{StoreMesh}from'../src/domain.js';
import{AuthService}from'../src/auth.js';
import{createServer}from'../src/server.js';

test('RECEIVING_OPERATOR can create and print a basic basket and elevated container types under all-access',async()=>{
  const app=new StoreMesh(),auth=new AuthService({secret:'receiving-container-permission',site:app.site}),userId=randomUUID();
  auth.addUser({id:userId,username:'receiver',password:'right',roles:['RECEIVING_OPERATOR']});
  const server=createServer({app,auth});server.listen(0);await once(server,'listening');
  const base=`http://127.0.0.1:${server.address().port}`;
  try{
    const login=await fetch(`${base}/api/auth/login`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'receiver',password:'right',deviceId:'RECEIVING-TERMINAL-01'})}),token=(await login.json()).data.token,headers={authorization:`Bearer ${token}`,'content-type':'application/json'};
    const create=await fetch(`${base}/api/containers`,{method:'POST',headers:{...headers,'idempotency-key':randomUUID()},body:JSON.stringify({type:'BASKET',capacityKg:20,tareWeightKg:1,zone:'RECEIVING',designatedZones:['RECEIVING','COLD_ROOM_DIRTY']})}),created=await create.json();
    assert.equal(create.status,201);assert.equal(created.data.type,'BASKET');assert.equal(created.data.singleUse,false);
    const print=await fetch(`${base}/api/containers/${created.data.id}/label`,{method:'POST',headers:{...headers,'idempotency-key':randomUUID()}});assert.equal(print.status,201);
    const tray=await fetch(`${base}/api/containers`,{method:'POST',headers:{...headers,'idempotency-key':randomUUID()},body:JSON.stringify({type:'TRAY',capacityKg:20,zone:'RECEIVING'})}),trayCreated=await tray.json();
    assert.equal(tray.status,201);assert.equal(trayCreated.data.type,'TRAY');
    const elevated=await fetch(`${base}/api/containers`,{method:'POST',headers:{...headers,'idempotency-key':randomUUID()},body:JSON.stringify({type:'BASKET',capacityKg:20,zone:'RECEIVING',stage:'EXPORT'})}),elevatedCreated=await elevated.json();
    assert.equal(elevated.status,201);assert.equal(elevatedCreated.data.type,'BASKET');assert.equal(elevatedCreated.data.stage,'EXPORT');
  }finally{server.close();server.closeAllConnections?.();await once(server,'close')}
});
