#!/usr/bin/env bash
# Disposable PostgreSQL only. Run from the canonical repository root.
set -euo pipefail
repo=$(pwd)
[[ -f "$repo/apps/site-server/src/migrate.js" ]] || { echo 'Run from storemesh-main' >&2; exit 1; }
work=$(mktemp -d "${TMPDIR:-/tmp}/storemesh-pg-check.XXXXXXXX")
name="storemesh-pg-check-${work##*.}"
cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; rm -rf -- "$work"; }
trap cleanup EXIT
mkdir -p "$work/legacy/src" "$work/legacy/migrations"
cp apps/site-server/src/migrate.js "$work/legacy/src/migrate.js"
ln -s "$repo/apps/site-server/node_modules" "$work/legacy/node_modules"
printf '{"type":"module"}\n' > "$work/legacy/package.json"
for migration in apps/site-server/migrations/*.sql; do
  if [[ "${migration##*/}" < 081 ]]; then cp "$migration" "$work/legacy/migrations/"; fi
done
docker run -d --rm --name "$name" -e POSTGRES_PASSWORD=disposable-test-only -p 127.0.0.1::5432 postgres:17-alpine >/dev/null
for attempt in {1..60}; do
  if docker exec "$name" pg_isready -U postgres >/dev/null 2>&1; then break; fi
  sleep 1
done
docker exec "$name" pg_isready -U postgres >/dev/null
port=$(docker port "$name" 5432/tcp | sed 's/.*://')
for database in fresh upgrade restored cloud; do docker exec "$name" createdb -U postgres "$database"; done
base="postgresql://postgres:disposable-test-only@127.0.0.1:$port"
DATABASE_URL="$base/fresh" node apps/site-server/src/migrate.js
DATABASE_URL="$base/fresh" node apps/site-server/src/migrate.js
DATABASE_URL="$base/upgrade" node "$work/legacy/src/migrate.js"
docker exec -i "$name" psql -v ON_ERROR_STOP=1 -U postgres -d upgrade < scripts/integration/upgrade-fixture.sql
snapshot_sql="SELECT jsonb_build_object('batch',(SELECT jsonb_build_array(id,code,weight_kg,container_id,delivery_id) FROM batches WHERE code='B-UPGRADE'),'delivery',(SELECT jsonb_build_array(id,code,supplier_code,status) FROM deliveries WHERE code='D-UPGRADE'),'basket',(SELECT jsonb_build_array(batch_id,container_id,weight_kg) FROM delivery_baskets WHERE id='00000000-0000-4000-8000-000000000024'),'measurement',(SELECT jsonb_build_array(batch_id,weight_kg,raw_reading_kg) FROM measurements WHERE id='00000000-0000-4000-8000-000000000025'),'ledger',(SELECT jsonb_build_array(entity_id,delta,after_qty) FROM inventory_ledger WHERE id='00000000-0000-4000-8000-000000000026'),'audit',(SELECT jsonb_build_array(event_type,entity_id,payload) FROM audit_events WHERE id='00000000-0000-4000-8000-000000000027'))"
docker exec "$name" psql -At -v ON_ERROR_STOP=1 -U postgres -d upgrade -c "$snapshot_sql" > "$work/before.json"
DATABASE_URL="$base/upgrade" node apps/site-server/src/migrate.js
DATABASE_URL="$base/upgrade" node apps/site-server/src/migrate.js
docker exec "$name" psql -At -v ON_ERROR_STOP=1 -U postgres -d upgrade -c "$snapshot_sql" > "$work/after.json"
diff -u "$work/before.json" "$work/after.json"
docker exec "$name" psql -v ON_ERROR_STOP=1 -U postgres -d upgrade -c "DO \$\$ BEGIN IF NOT EXISTS (SELECT 1 FROM sites WHERE code='UPGRADE_FIXTURE' AND name='Upgrade fixture') THEN RAISE EXCEPTION 'fixture lost'; END IF; IF EXISTS (SELECT 1 FROM pg_constraint WHERE NOT convalidated) THEN RAISE EXCEPTION 'unvalidated constraint'; END IF; IF (SELECT count(*) FROM schema_migrations WHERE version LIKE '081_%' OR version LIKE '082_%' OR version LIKE '083_%') <> 3 THEN RAISE EXCEPTION 'migration records missing'; END IF; END \$\$;"
cp apps/site-server/migrations/08{1,2,3}_*.sql "$work/legacy/migrations/"
printf 'CREATE TABLE migration_rollback_probe(id integer); SELECT 1/0;\n' > "$work/legacy/migrations/084_failure_probe.sql"
if DATABASE_URL="$base/upgrade" node "$work/legacy/src/migrate.js"; then
  echo 'Expected injected migration to fail' >&2; exit 1
fi
docker exec "$name" psql -v ON_ERROR_STOP=1 -U postgres -d upgrade -c "DO \$\$ BEGIN IF to_regclass('public.migration_rollback_probe') IS NOT NULL OR EXISTS (SELECT 1 FROM schema_migrations WHERE version='084_failure_probe.sql') THEN RAISE EXCEPTION 'failed migration was not rolled back'; END IF; END \$\$;"
docker exec "$name" pg_dump -U postgres -d upgrade > "$work/upgrade.sql"
docker exec -i "$name" psql -v ON_ERROR_STOP=1 -U postgres -d restored < "$work/upgrade.sql" >/dev/null
docker exec "$name" psql -v ON_ERROR_STOP=1 -U postgres -d restored -c "DO \$\$ BEGIN IF NOT EXISTS (SELECT 1 FROM sites WHERE code='UPGRADE_FIXTURE') THEN RAISE EXCEPTION 'restore lost fixture'; END IF; END \$\$;"
(cd apps/site-server && DATABASE_URL="$base/fresh" npm test)
(cd apps/cloud && DATABASE_URL="$base/cloud" npm test)
echo 'Disposable fresh and upgrade checks completed.'
