import test from 'node:test';
import assert from 'node:assert/strict';
import { AuthService, authRequiredFromEnvironment } from '../src/auth.js';
import { createServer } from '../src/server.js';

const listen=server=>new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(`http://127.0.0.1:${server.address().port}`)));
const close=server=>new Promise(resolve=>server.close(resolve));

test('missing AUTH_REQUIRED enforces authentication by default',async()=>{
  assert.equal(authRequiredFromEnvironment({}),true);
  const server=createServer(),base=await listen(server);
  try{
    const response=await fetch(`${base}/api/inventory`);
    assert.equal(response.status,401);
    assert.equal((await response.json()).errorCode,'AUTHENTICATION_REQUIRED');
  }finally{await close(server)}
});

test('explicit opt-out is limited to non-production environments',()=>{
  assert.equal(authRequiredFromEnvironment({NODE_ENV:'development',AUTH_REQUIRED:'false'}),false);
  assert.throws(()=>authRequiredFromEnvironment({NODE_ENV:'production'}),/AUTH_REQUIRED=true/);
  assert.throws(()=>authRequiredFromEnvironment({NODE_ENV:'production',AUTH_REQUIRED:'false'}),/AUTH_REQUIRED=true/);
  assert.equal(authRequiredFromEnvironment({NODE_ENV:'production',AUTH_REQUIRED:'true'}),true);
});

test('all active users, including sessions issued before a role change, have section access',()=>{
  const auth=new AuthService({secret:'all-section-access-test-secret-012345',site:'IRAN'});
  auth.addUser({id:'user-1',username:'operator1',password:'password123',roles:['RECEIVING_OPERATOR']});
  auth.addUser({id:'user-2',username:'operator2',password:'password123',roles:[]});
  const user=auth.userById('user-1');
  auth.roles.get('RECEIVING_OPERATOR').permissions=['receiving:write'];
  const token=auth.issueToken(user);
  assert.ok(auth.verify(token).permissions.includes('*'));
  assert.ok(auth.verify(auth.issueToken(auth.userById('user-2'))).permissions.includes('*'));
  auth.roles.get('RECEIVING_OPERATOR').permissions=['*'];
  assert.deepEqual(auth.verify(token).permissions,['*']);
});
