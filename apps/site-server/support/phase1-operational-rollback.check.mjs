import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { StoreMesh } from '../src/domain.js';
import { PostgresRepository } from '../src/postgres-repository.js';

test('repository failure rolls back a container mutation and its audit, outbox and idempotency, then permits retry', async () => {
  assert.equal(process.env.STOREMESH_DISPOSABLE_TEST_DB, 'yes', 'Use only a dedicated disposable database');
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL is required');
  const siteCode = `P1-ROLLBACK-${randomUUID()}`;
  const repository = new PostgresRepository({ connectionString: process.env.DATABASE_URL, siteCode });
  const app = new StoreMesh({ site: siteCode, initialState: await repository.load(), seedDemoReferences: true });
  app.repository = repository;
  const key = `p1-injected-${randomUUID()}`;
  const sqlName = `p1_failure_${randomUUID().replaceAll('-', '')}`;
  const count = async table => Number((await repository.pool.query(`SELECT count(*) AS n FROM ${table} WHERE site_id=$1`, [repository.siteId])).rows[0].n);
  try {
    app.persist();
    await app.flush();
    const tables = ['containers', 'audit_events', 'outbox_events', 'idempotency_records', 'inventory_ledger'];
    const before = await Promise.all(tables.map(count));
    await repository.pool.query(`CREATE FUNCTION public.${sqlName}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.idempotency_key LIKE 'p1-injected-%' THEN RAISE EXCEPTION 'phase1 injected failure'; END IF; RETURN NEW; END $$`);
    await repository.pool.query(`CREATE TRIGGER ${sqlName} BEFORE INSERT ON public.idempotency_records FOR EACH ROW EXECUTE FUNCTION public.${sqlName}()`);
    app.createContainer({ capacityKg: 20 }, key);
    await assert.rejects(app.flush(), /phase1 injected failure/);
    assert.deepEqual(await Promise.all(tables.map(count)), before);
    await repository.pool.query(`DROP TRIGGER ${sqlName} ON public.idempotency_records`);
    const created = app.createContainer({ capacityKg: 20 }, key);
    await app.flush();
    const duplicate = app.createContainer({ capacityKg: 20 }, key);
    assert.equal(duplicate.id, created.id);
    const after = await Promise.all(tables.map(count));
    assert.deepEqual(after, before.map((value, index) => value + (index === 4 ? 0 : 1)));
    const restored = await repository.load();
    assert.equal(restored.containers.filter(item => item.id === created.id).length, 1);
    assert.ok(restored.audit.some(item => item.type === 'CONTAINER_CREATED' && item.entityId === created.id));
    assert.ok(restored.outbox.some(item => item.type === 'CONTAINER_CREATED' && item.entityId === created.id));
    assert.ok(restored.idempotency.has(key));
  } finally {
    await repository.pool.query(`DROP TRIGGER IF EXISTS ${sqlName} ON public.idempotency_records`);
    await repository.pool.query(`DROP FUNCTION IF EXISTS public.${sqlName}()`);
    await repository.close();
  }
});
