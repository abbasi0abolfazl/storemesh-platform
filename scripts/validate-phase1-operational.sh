#!/usr/bin/env bash
# Operational validation: only use dedicated resources created below.
set -Eeuo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
branch="$(git branch --show-current)"; [[ "$branch" = feat/infrastructure-foundation || "$branch" = team/development ]]
node -e 'if (+process.versions.node.split(".")[0] < 22) process.exit(1)'
image="${STOREMESH_PG_IMAGE:-postgres:17}"
docker image inspect "$image" >/dev/null
run_id="$(date -u +%Y%m%d%H%M%S)-$$"
container="storemesh-operational-$run_id"
volume="storemesh-operational-$run_id"
evidence="${STOREMESH_EVIDENCE_DIR:-/tmp/storemesh-operational-$run_id}"
mkdir "$evidence"
evidence="$(cd "$evidence" && pwd)"
echo "Evidence: $evidence; container: $container; persistent volume: $volume"
echo 'All resources are retained for review; existing resources are not removed.'
git rev-parse HEAD > "$evidence/head.txt"
git status --short --branch > "$evidence/status.txt"
git diff --binary > "$evidence/tracked.patch"
sha256sum scripts/validate-phase1-operational.sh apps/site-server/support/phase1-operational-rollback.check.mjs apps/site-server/support/phase1-receiving-rollback.check.mjs apps/site-server/support/phase1-receiving-http.check.mjs apps/site-server/support/phase1-measurement-recovery.check.mjs apps/site-server/support/phase1-restore-compare.mjs apps/site-server/support/phase1-upgrade-fixture.mjs > "$evidence/files.sha256"
docker volume create --label "storemesh.operational=$run_id" "$volume" >/dev/null
docker run -d --name "$container" --label "storemesh.operational=$run_id" \
  -e POSTGRES_DB=storemesh -e POSTGRES_USER=storemesh -e POSTGRES_PASSWORD=ci-postgres-password \
  -v "$volume:/var/lib/postgresql/data" -p 127.0.0.1::5432 "$image" >/dev/null
test "$(docker inspect --format '{{index .Config.Labels "storemesh.operational"}}' "$container")" = "$run_id"
test "$(docker volume inspect --format '{{index .Labels "storemesh.operational"}}' "$volume")" = "$run_id"
docker inspect --format '{{json .Mounts}}' "$container" > "$evidence/mounts.json"
node --version > "$evidence/node-version.txt"
docker version --format '{{.Server.Version}}' > "$evidence/docker-version.txt"
docker image inspect "$image" --format '{{.Id}}' > "$evidence/image.txt"
connect_postgres() {
for attempt in {1..60}; do
  port="$(docker port "$container" 5432/tcp | awk -F: '$1 == "127.0.0.1" {print $NF; exit}')"
  if [[ "$port" =~ ^[0-9]+$ ]]; then
    export DATABASE_URL="postgresql://storemesh:ci-postgres-password@127.0.0.1:$port/storemesh" NODE_ENV=test
    if (cd apps/site-server && node --input-type=module -e "import pg from 'pg';const c=new pg.Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:1000});try{await c.connect();const {rows:[r]}=await c.query(\"SELECT current_database() AS name, current_user AS username, current_setting('server_version_num')::int AS version\");if(r.name!=='storemesh'||r.username!=='storemesh'||r.version<170000||r.version>=180000)throw Error('wrong database or version');console.log('Connected to isolated PostgreSQL '+r.version)}finally{await c.end()}") > "$evidence/connect-$1.log" 2>&1; then printf '%s 127.0.0.1:%s\n' "$1" "$port" | tee -a "$evidence/ports.log"; return 0; fi
  fi
  if (( attempt == 60 )); then cat "$evidence/connect-$1.log" >&2; return 1; fi
  sleep 1
done
}
connect_postgres initial
(cd apps/site-server && pnpm run migrate) 2>&1 | tee "$evidence/migrate.log"
docker exec "$container" psql -X -v ON_ERROR_STOP=1 -U storemesh -d storemesh -c 'CREATE TABLE public.phase1_run_identity (run_id text PRIMARY KEY)' > "$evidence/identity.log"
docker exec "$container" psql -X -v ON_ERROR_STOP=1 -U storemesh -d storemesh -c "INSERT INTO public.phase1_run_identity VALUES ('$run_id')" >> "$evidence/identity.log"
run_case() {
  local name="$1" testfile="$2" tests passed failed skipped cancelled
  echo "START operational test: $name"
  local -a codes
  set +e
  (cd apps/site-server && STOREMESH_DISPOSABLE_TEST_DB=yes timeout 180 node --test "$testfile") 2>&1 | tee "$evidence/$name.log"
  codes=("${PIPESTATUS[@]}")
  set -e
  tests="$(awk '/^(#|ℹ) tests [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  passed="$(awk '/^(#|ℹ) pass [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  failed="$(awk '/^(#|ℹ) fail [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  skipped="$(awk '/^(#|ℹ) skipped [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  cancelled="$(awk '/^(#|ℹ) cancelled [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  printf '%s exit=%s tee=%s tests=%s pass=%s fail=%s skipped=%s cancelled=%s\n' "$name" "${codes[0]}" "${codes[1]}" "$tests" "$passed" "$failed" "$skipped" "$cancelled" | tee -a "$evidence/scenarios.txt"
  [[ "${codes[0]}" = 0 && "${codes[1]}" = 0 && "$tests" =~ ^[0-9]+$ && "$tests" -gt 0 && "$passed" = "$tests" && "$failed" = 0 && "$skipped" = 0 && "$cancelled" = 0 ]]
}
overall=0
run_case container-rollback support/phase1-operational-rollback.check.mjs || overall=1
run_case receiving-rollback support/phase1-receiving-rollback.check.mjs || overall=1
run_case measurement-recovery support/phase1-measurement-recovery.check.mjs || overall=1
run_case receiving-http support/phase1-receiving-http.check.mjs || overall=1
run_case qc-existing test/qc-enforcement-postgres.test.js || overall=1
if docker restart "$container" > "$evidence/db-restart.log" && connect_postgres after-restart && \
   [[ "$(cd apps/site-server && node --input-type=module -e "import pg from 'pg';const c=new pg.Client({connectionString:process.env.DATABASE_URL});try{await c.connect();const {rows}=await c.query('SELECT run_id FROM public.phase1_run_identity');console.log(rows[0]?.run_id??'')}finally{await c.end()}")" == "$run_id" ]]; then
  echo 'postgres-restart-persistence PASS' | tee -a "$evidence/scenarios.txt"
else
  echo 'postgres-restart-persistence FAIL' | tee -a "$evidence/scenarios.txt"
  echo 'Dependent database scenarios BLOCKED: cannot verify owned database identity.' | tee -a "$evidence/scenarios.txt"
  exit 1
fi
if [[ "$(docker exec "$container" psql -X -v ON_ERROR_STOP=1 -At -U storemesh -d storemesh -c "SELECT count(*) FROM public.deliveries d JOIN public.sites s ON s.id=d.site_id WHERE s.code LIKE 'P1-HTTP-%' AND d.status='COMPLETED'")" -gt 0 ]]; then
  if timeout 120 docker exec "$container" pg_dump -U storemesh -Fc -d storemesh > "$evidence/operational.dump" && \
     timeout 30 docker exec "$container" createdb -U storemesh storemesh_restore && \
     timeout 120 docker exec -i "$container" pg_restore -U storemesh --exit-on-error --no-owner -d storemesh_restore < "$evidence/operational.dump" && \
     (cd apps/site-server && STOREMESH_DISPOSABLE_TEST_DB=yes RESTORE_DATABASE_URL="postgresql://storemesh:ci-postgres-password@127.0.0.1:$port/storemesh_restore" timeout 90 node support/phase1-restore-compare.mjs) > "$evidence/restore.log" 2>&1; then
    echo 'operational-record-restore PASS' | tee -a "$evidence/scenarios.txt"
  else
    echo 'operational-record-restore FAIL' | tee -a "$evidence/scenarios.txt"
    overall=1
  fi
else
  echo 'operational-record-restore BLOCKED: no completed receiving fixture' | tee -a "$evidence/scenarios.txt"
  overall=1
fi
run_upgrade() {
  local historical="$evidence/historical-079" file base
  git diff --quiet 4aae56991168a2739a75da7ea1c2dacf058b162b HEAD -- apps/site-server/migrations ':(exclude)apps/site-server/migrations/081_step2_delivery_expected_and_batch_trail.sql' ':(exclude)apps/site-server/migrations/082_step3_post_confirm_edit_and_critical_shortage.sql' ':(exclude)apps/site-server/migrations/083_step4_exceptional_overrides_and_supervisor.sql' || { echo 'Historical migrations before 081 differ from recorded reference' >&2; return 1; }
  for required in 081_step2_delivery_expected_and_batch_trail.sql 082_step3_post_confirm_edit_and_critical_shortage.sql 083_step4_exceptional_overrides_and_supervisor.sql; do test -f "apps/site-server/migrations/$required" || { echo "Required pilot migration missing: $required" >&2; return 1; }; done
  git diff --quiet HEAD -- apps/site-server/migrations || { echo 'Migration worktree has modifications' >&2; return 1; }
  mkdir -p "$historical/src" "$historical/migrations" || return 1
  cp apps/site-server/src/migrate.js "$historical/src/migrate.js" || return 1
  printf '{"type":"module"}\n' > "$historical/package.json" || return 1
  ln -s "$root/apps/site-server/node_modules" "$historical/node_modules" || return 1
  for file in apps/site-server/migrations/*.sql; do
    base="${file##*/}"
    if [[ "$base" < 080_ ]]; then cp "$file" "$historical/migrations/$base" || return 1; fi
  done
  docker exec "$container" createdb -U storemesh storemesh_upgrade || return 1
  local upgrade_url="postgresql://storemesh:ci-postgres-password@127.0.0.1:$port/storemesh_upgrade"
  DATABASE_URL="$upgrade_url" timeout 120 node "$historical/src/migrate.js" || return 1
  (cd apps/site-server && DATABASE_URL="$upgrade_url" STOREMESH_DISPOSABLE_TEST_DB=yes PHASE1_UPGRADE_FILE="$evidence/upgrade-fixture.json" timeout 90 node support/phase1-upgrade-fixture.mjs seed) || return 1
  (cd apps/site-server && DATABASE_URL="$upgrade_url" timeout 120 pnpm run migrate) || return 1
  (cd apps/site-server && DATABASE_URL="$upgrade_url" STOREMESH_DISPOSABLE_TEST_DB=yes PHASE1_UPGRADE_FILE="$evidence/upgrade-fixture.json" timeout 90 node support/phase1-upgrade-fixture.mjs verify) || return 1
}
if run_upgrade 2>&1 | tee "$evidence/upgrade.log"; then
  echo 'development-upgrade-079-to-083 PASS' | tee -a "$evidence/scenarios.txt"
else
  echo 'development-upgrade-079-to-083 FAIL' | tee -a "$evidence/scenarios.txt"
  overall=1
fi
run_suite() {
  local name="$1" directory="$2" tests passed failed skipped cancelled
  echo "START mandatory suite: $name"
  local -a pipeline_status
  set +e
  (cd "$directory" && timeout 600 pnpm test) 2>&1 | tee "$evidence/$name.log"
  pipeline_status=("${PIPESTATUS[@]}")
  set -e
  tests="$(awk '/^(#|ℹ) tests [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  passed="$(awk '/^(#|ℹ) pass [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  failed="$(awk '/^(#|ℹ) fail [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  skipped="$(awk '/^(#|ℹ) skipped [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  cancelled="$(awk '/^(#|ℹ) cancelled [0-9]+$/ {v=$NF} END {print v}' "$evidence/$name.log")"
  printf 'suite_exit=%s tee_exit=%s tests=%s passed=%s failed=%s skipped=%s cancelled=%s\n' "${pipeline_status[0]}" "${pipeline_status[1]}" "$tests" "$passed" "$failed" "$skipped" "$cancelled" | tee "$evidence/$name-summary.txt"
  [[ "${pipeline_status[0]}" = 0 && "${pipeline_status[1]}" = 0 && "$tests" =~ ^[0-9]+$ && "$tests" -gt 0 && "$passed" = "$tests" && "$failed" = 0 && "$skipped" = 0 && "$cancelled" = 0 ]]
}
run_suite contracts packages/contracts || { echo 'contracts FAIL' | tee -a "$evidence/scenarios.txt"; overall=1; }
run_suite site apps/site-server || { echo 'site FAIL' | tee -a "$evidence/scenarios.txt"; overall=1; }
run_suite cloud apps/cloud || { echo 'cloud FAIL' | tee -a "$evidence/scenarios.txt"; overall=1; }
git diff --check || overall=1
printf 'overall_exit=%s\n' "$overall" | tee "$evidence/overall.txt"
exit "$overall"
