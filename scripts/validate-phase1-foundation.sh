#!/usr/bin/env bash
# Disposable single-site foundation checks. Run on the Docker host from this checkout.
set -Eeuo pipefail
if (false | true); then
  echo 'pipefail is not active; refusing to run validation' >&2
  exit 1
fi
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
branch="$(git branch --show-current)"; [[ "$branch" = feat/infrastructure-foundation || "$branch" = team/development ]]
node -e 'if (+process.versions.node.split(".")[0] < 22) process.exit(1)'
command -v docker >/dev/null
command -v pnpm >/dev/null
image="${STOREMESH_PG_IMAGE:-postgres:17}"
docker image inspect "$image" >/dev/null
run_id="$(date -u +%Y%m%d%H%M%S)-$$"
container="storemesh-foundation-$run_id"
volume="storemesh-foundation-$run_id"
evidence="${STOREMESH_EVIDENCE_DIR:-/tmp/storemesh-foundation-$run_id}"
if ! mkdir "$evidence"; then
  echo "Evidence directory already exists or cannot be created: $evidence" >&2
  exit 1
fi
echo "Evidence: $evidence"
echo "Owned container: $container; owned volume: $volume"
echo 'Resources are retained for inspection; no existing container or volume is removed.'
git rev-parse HEAD | tee "$evidence/head.txt"
git status --short --branch | tee "$evidence/status.txt"
git diff --binary > "$evidence/tracked.patch"
sha256sum scripts/validate-phase1-foundation.sh apps/site-server/test/fix-request-118-label-configuration-postgres.test.js > "$evidence/files.sha256"
cp scripts/validate-phase1-foundation.sh "$evidence/validation-script.sh"
docker image inspect "$image" --format '{{.Id}}' | tee "$evidence/image.txt"
docker volume create --label "storemesh.validation=$run_id" "$volume" >/dev/null
docker run -d --name "$container" --label "storemesh.validation=$run_id" \
  -e POSTGRES_DB=storemesh -e POSTGRES_USER=storemesh -e POSTGRES_PASSWORD=ci-postgres-password \
  -v "$volume:/var/lib/postgresql/data" -p 127.0.0.1::5432 "$image" >/dev/null
export NODE_ENV=test
connect_postgres() {
  local stage="$1" require_marker="$2" port max_attempts=1
  if [[ "$stage" == initial || "$stage" == after-restart ]]; then max_attempts=60; fi
  for ((attempt=1; attempt<=max_attempts; attempt++)); do
    port="$(docker port "$container" 5432/tcp | awk -F: '$1 == "127.0.0.1" {print $NF; exit}')"
    if [[ "$port" =~ ^[0-9]+$ ]]; then
      export DATABASE_URL="postgresql://storemesh:ci-postgres-password@127.0.0.1:$port/storemesh"
      if (cd apps/site-server && PHASE1_RUN_ID="$run_id" PHASE1_REQUIRE_MARKER="$require_marker" node --input-type=module <<'NODE'
import pg from 'pg';
const client = new pg.Client({connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 1500});
try {
  await client.connect();
  const {rows:[db]} = await client.query('SELECT current_database() AS name, current_user AS username, current_setting(\'server_version_num\')::integer AS version');
  if (db.name !== 'storemesh' || db.username !== 'storemesh' || db.version < 170000 || db.version >= 180000) throw Error('Unexpected database identity or PostgreSQL version');
  if (process.env.PHASE1_REQUIRE_MARKER === 'yes') {
    const {rows:[marker]} = await client.query('SELECT value FROM public.phase1_validation_marker WHERE id=1');
    if (marker?.value !== process.env.PHASE1_RUN_ID) throw Error('Expected persistent run marker not found');
  }
  console.log(`Host pg connection OK: ${db.name}, PostgreSQL ${db.version}, marker=${process.env.PHASE1_REQUIRE_MARKER}`);
} catch (error) { console.error(error.message); process.exitCode = 1; }
finally { await client.end().catch(() => {}); }
NODE
      ) > "$evidence/connect-$stage.log" 2>&1; then
        printf '%s 127.0.0.1:%s\n' "$stage" "$port" | tee -a "$evidence/ports.log"
        cat "$evidence/connect-$stage.log"
        return 0
      fi
    fi
    if (( attempt < max_attempts )); then sleep 1; fi
  done
  echo "Host PostgreSQL connectivity/identity check failed at $stage" >&2
  cat "$evidence/connect-$stage.log" >&2 2>/dev/null || true
  docker logs --tail 100 "$container" > "$evidence/docker-$stage.log" 2>&1 || true
  return 1
}
connect_postgres initial no
docker exec "$container" psql -X -v ON_ERROR_STOP=1 -U storemesh -d storemesh -c 'SELECT version()' | tee "$evidence/version.txt"
docker exec "$container" psql -X -v ON_ERROR_STOP=1 -At -U storemesh -d storemesh -c 'SHOW server_version_num' | awk '{if ($1 < 170000 || $1 >= 180000) exit 1}'
(cd apps/site-server && pnpm run migrate) 2>&1 | tee "$evidence/migrate-fresh.log"
docker exec "$container" psql -X -v ON_ERROR_STOP=1 -U storemesh -d storemesh -c 'CREATE TABLE public.phase1_validation_marker (id integer PRIMARY KEY, value text NOT NULL)' > "$evidence/rollback.log"
docker exec "$container" psql -X -v ON_ERROR_STOP=1 -U storemesh -d storemesh -c "INSERT INTO public.phase1_validation_marker VALUES (1, '$run_id')" >> "$evidence/rollback.log"
docker exec "$container" psql -X -v ON_ERROR_STOP=1 -U storemesh -d storemesh -c "BEGIN; INSERT INTO public.phase1_validation_marker VALUES (2,'rollback'); ROLLBACK;" >> "$evidence/rollback.log"
test "$(docker exec "$container" psql -X -v ON_ERROR_STOP=1 -At -U storemesh -d storemesh -c "SELECT count(*) FROM public.phase1_validation_marker WHERE id=1 AND value='$run_id'")" = 1
test "$(docker exec "$container" psql -X -v ON_ERROR_STOP=1 -At -U storemesh -d storemesh -c 'SELECT count(*) FROM public.phase1_validation_marker WHERE id=2')" = 0
# Reapplying at 080 proves migration tracking is idempotent, not an upgrade from an earlier schema.
(cd apps/site-server && pnpm run migrate) 2>&1 | tee "$evidence/migrate-rerun.log"
docker inspect --format '{{json .NetworkSettings.Ports}}' "$container" > "$evidence/ports-before-restart.json"
docker restart "$container" >/dev/null
connect_postgres after-restart yes
docker inspect --format '{{json .NetworkSettings.Ports}}' "$container" > "$evidence/ports-after-restart.json"
test "$(docker exec "$container" psql -X -v ON_ERROR_STOP=1 -At -U storemesh -d storemesh -c 'SELECT value FROM public.phase1_validation_marker WHERE id=1')" = "$run_id"
docker exec "$container" pg_dump -U storemesh -Fc -d storemesh > "$evidence/storemesh.dump"
docker exec "$container" createdb -U storemesh storemesh_restore
docker exec -i "$container" pg_restore -U storemesh --exit-on-error --no-owner -d storemesh_restore < "$evidence/storemesh.dump"
test "$(docker exec "$container" psql -X -v ON_ERROR_STOP=1 -At -U storemesh -d storemesh_restore -c 'SELECT value FROM public.phase1_validation_marker WHERE id=1')" = "$run_id"
connect_postgres before-regressions yes
run_suite() {
  local name="$1" directory="$2" tests passed failed skipped
  local -a pipeline_status
  connect_postgres "before-$name" yes
  set +e
  (cd "$directory" && pnpm test) 2>&1 | tee "$evidence/$name.log"
  pipeline_status=("${PIPESTATUS[@]}")
  set -e
  printf 'suite_exit=%s tee_exit=%s\n' "${pipeline_status[0]}" "${pipeline_status[1]}" | tee "$evidence/$name-summary.txt"
  tests="$(awk '/^(#|ℹ) tests [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  passed="$(awk '/^(#|ℹ) pass [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  failed="$(awk '/^(#|ℹ) fail [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  skipped="$(awk '/^(#|ℹ) skipped [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  printf 'tests=%s passed=%s failed=%s skipped=%s\n' "$tests" "$passed" "$failed" "$skipped" | tee -a "$evidence/$name-summary.txt"
  [[ "${pipeline_status[0]}" = 0 && "${pipeline_status[1]}" = 0 && "$tests" =~ ^[0-9]+$ && "$tests" -gt 0 && "$passed" = "$tests" && "$failed" = 0 && "$skipped" = 0 ]] || return 1
}
run_suite contracts packages/contracts
run_suite site apps/site-server
run_suite cloud apps/cloud
git diff --check
echo 'Executed checks completed. Review logs; no Phase 1 acceptance is implied.'
echo 'Marker checks prove basic database behavior only; application-level rollback is PENDING.'
echo 'PENDING: real Site process restart and graceful in-flight shutdown, supported older-schema upgrade, API receiving/inventory without Cloud, and verification of restored operational/audit/outbox records.'
