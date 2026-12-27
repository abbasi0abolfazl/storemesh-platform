import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { StoreMesh } from '../src/domain.js';
import { AuthService } from '../src/auth.js';
import { createServer } from '../src/server.js';

test('owning supplier can edit a PENDING sender declaration and keeps the same code, while USED or other suppliers are blocked', async () => {
  const app = new StoreMesh();
  const auth = new AuthService({ secret: 'synthetic-sender-edit-secret' });

  const suppliers = app.state.masterData.suppliers;
  const products = app.state.masterData.products;
  const grades = app.state.masterData.grades;
  const sizes = app.state.masterData.sizes;
  const primarySupplier = suppliers[0];
  const secondarySupplier = suppliers[1] || app.createReference('suppliers', { code: 'SUP-TEST-2', name: 'تأمین‌کننده دوم' }, randomUUID());
  const product = products[0];
  const gradeA = grades[0];
  const gradeB = grades[1] || app.createReference('grades', { code: 'B', name: 'درجه ۲' }, randomUUID());
  const sizeA = sizes[0];
  const sizeB = sizes[1] || app.createReference('sizes', { code: 'L', name: 'بزرگ' }, randomUUID());

  auth.addUser({
    id: randomUUID(),
    username: 'supplier1',
    password: 'supplier-password-1',
    roles: [],
    supplierCode: primarySupplier.code,
  });
  auth.addUser({
    id: randomUUID(),
    username: 'supplier2',
    password: 'supplier-password-2',
    roles: [],
    supplierCode: secondarySupplier.code,
  });
  auth.addUser({
    id: randomUUID(),
    username: 'receiver1',
    password: 'receiver-password-1',
    roles: ['RECEIVING_OPERATOR'],
  });

  const server = createServer({ app, auth });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    const loginAs = async (username, password) => {
      const res = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username, password, deviceId: 'SENDER-TEST' }),
      });
      assert.equal(res.status, 200);
      return (await res.json()).data.token;
    };

    const token1 = await loginAs('supplier1', 'supplier-password-1');
    const token2 = await loginAs('supplier2', 'supplier-password-2');
    const receiverToken = await loginAs('receiver1', 'receiver-password-1');

    const createdRes = await fetch(`${base}/api/sender-declarations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': randomUUID() },
      body: JSON.stringify({
        supplierCode: primarySupplier.code,
        productCode: product.code,
        note: 'اولیه',
        expectedGradeWeights: [{ grade: gradeA.code, weightKg: 40, size: sizeA?.code }],
      }),
    });
    assert.equal(createdRes.status, 201);
    const created = (await createdRes.json()).data;
    assert.equal(created.status, 'PENDING');
    assert.equal(created.expectedTotalKg, 40);

    // Different supplier cannot edit supplier1's declaration
    const forbiddenRes = await fetch(`${base}/api/sender-declarations/${created.id}`, {
      method: 'PATCH',
      headers: {
        authorization: `Bearer ${token2}`,
        'content-type': 'application/json',
        'idempotency-key': randomUUID(),
      },
      body: JSON.stringify({
        productCode: product.code,
        expectedGradeWeights: [{ grade: gradeA.code, weightKg: 99 }],
      }),
    });
    assert.equal(forbiddenRes.status, 403);

    // Duplicate (grade, size) pair is rejected with 400
    const dupRes = await fetch(`${base}/api/sender-declarations/${created.id}`, {
      method: 'PATCH',
      headers: {
        authorization: `Bearer ${token1}`,
        'content-type': 'application/json',
        'idempotency-key': randomUUID(),
      },
      body: JSON.stringify({
        productCode: product.code,
        expectedGradeWeights: [
          { grade: gradeA.code, weightKg: 30, size: sizeA?.code },
          { grade: gradeA.code, weightKg: 20, size: sizeA?.code },
        ],
      }),
    });
    assert.equal(dupRes.status, 400);
    assert.equal((await dupRes.json()).errorCode, 'SENDER_DECLARATION_GRADE_DUPLICATE');

    // Owning supplier edits declaration in-place with same grade across distinct sizes, preserving id and code
    const editRes = await fetch(`${base}/api/sender-declarations/${created.id}`, {
      method: 'PATCH',
      headers: {
        authorization: `Bearer ${token1}`,
        'content-type': 'application/json',
        'idempotency-key': randomUUID(),
      },
      body: JSON.stringify({
        productCode: product.code,
        note: 'ویرایش‌شده',
        expectedGradeWeights: [
          { grade: gradeA.code, weightKg: 55, size: sizeA?.code },
          { grade: gradeA.code, weightKg: 15, size: sizeB?.code },
          { grade: gradeB.code, weightKg: 25, size: sizeA?.code },
        ],
      }),
    });
    assert.equal(editRes.status, 200);
    const edited = (await editRes.json()).data;
    assert.equal(edited.id, created.id);
    assert.equal(edited.code, created.code);
    assert.equal(edited.expectedTotalKg, 95);
    assert.equal(edited.note, 'ویرایش‌شده');
    assert.equal(edited.expectedGradeWeights.length, 3);

    // Supplier can list their own declarations without warehouse inventory:read permission
    const listOwnRes = await fetch(`${base}/api/sender-declarations`, {
      headers: { authorization: `Bearer ${token1}` },
    });
    assert.equal(listOwnRes.status, 200);
    const listOwnBody = await listOwnRes.json();
    assert.equal(listOwnBody.items.some((x) => x.id === created.id), true);

    const listOtherRes = await fetch(`${base}/api/sender-declarations`, {
      headers: { authorization: `Bearer ${token2}` },
    });
    assert.equal(listOtherRes.status, 200);
    const listOtherBody = await listOtherRes.json();
    assert.equal(listOtherBody.items.some((x) => x.id === created.id), false);

    // Mark declaration USED by receiving
    const useRes = await fetch(`${base}/api/sender-declarations/${created.id}/use`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${receiverToken}`,
        'content-type': 'application/json',
        'idempotency-key': randomUUID(),
      },
      body: JSON.stringify({}),
    });
    assert.equal(useRes.status, 201);

    // Editing after USED is rejected with 409
    const afterUseRes = await fetch(`${base}/api/sender-declarations/${created.id}`, {
      method: 'PATCH',
      headers: {
        authorization: `Bearer ${token1}`,
        'content-type': 'application/json',
        'idempotency-key': randomUUID(),
      },
      body: JSON.stringify({
        productCode: product.code,
        expectedGradeWeights: [{ grade: gradeA.code, weightKg: 100 }],
      }),
    });
    assert.equal(afterUseRes.status, 409);
    assert.equal((await afterUseRes.json()).errorCode, 'SENDER_DECLARATION_ALREADY_USED');
  } finally {
    server.close();
    server.closeAllConnections?.();
    await once(server, 'close');
  }
});
