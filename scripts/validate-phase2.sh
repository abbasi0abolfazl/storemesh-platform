#!/usr/bin/env bash
set -Eeuo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; cd "$root"
branch="$(git branch --show-current)"; [[ "$branch" = feat/infrastructure-foundation || "$branch" = team/development ]]
git merge-base --is-ancestor 84fa1d201701b8aac43b03a1b2661ef6e75f70f6 HEAD
id="$(date -u +%Y%m%d%H%M%S)-$$"; project="storemesh-p2-$id"; evidence="/tmp/$project"; mkdir "$evidence"; chmod 700 "$evidence"
echo "Evidence: $evidence; resources: $project (retained)"
git rev-parse HEAD > "$evidence/head.txt"; git status --short --branch > "$evidence/status.txt"; git diff --binary > "$evidence/tracked.patch"
{ git ls-files -m; git ls-files --others --exclude-standard; } | sort -u | while IFS= read -r f; do [[ -f "$f" ]] && sha256sum "$f"; done > "$evidence/candidate.sha256"
node --version > "$evidence/node.txt"; docker version --format '{{.Server.Version}}' > "$evidence/docker.txt"; docker compose version > "$evidence/compose.txt"; docker image inspect postgres:17 --format '{{.Id}}' > "$evidence/postgres-image.txt"
unset STOREMESH_PROJECT STOREMESH_SITE_CODE STOREMESH_API_PORT STOREMESH_DB_PASSWORD STOREMESH_AUTH_SECRET STOREMESH_ADMIN_USER STOREMESH_ADMIN_PASSWORD STOREMESH_TRANSFER_KEY COMPOSE_PROJECT_NAME COMPOSE_FILE COMPOSE_PROFILES
umask 077; config="$evidence/private.env"
export STOREMESH_ENV_FILE="$config" STOREMESH_FIXTURE="$evidence/fixture.json" STOREMESH_SETUP_PROJECT="$project"
if node scripts/dev.mjs setup > "$evidence/setup.log" 2>&1; then
  before_setup="$(sha256sum "$config")"
  if node scripts/dev.mjs setup >> "$evidence/setup.log" 2>&1 && [[ "$before_setup" = "$(sha256sum "$config")" ]]; then echo 'setup-repeat PASS' | tee -a "$evidence/scenarios.txt"; else echo 'setup-repeat FAIL' | tee -a "$evidence/scenarios.txt"; exit 1; fi
else echo 'setup FAIL' | tee -a "$evidence/scenarios.txt"; exit 1; fi
sed -i 's/^STOREMESH_API_PORT=.*/STOREMESH_API_PORT=0/' "$config"
compose(){ timeout --kill-after=5s 90s docker compose --project-name "$project" --env-file "$config" -f infrastructure/local/compose.yml "$@"; }
refresh_site(){ local mapping; mapping="$(compose port site 3000)"; [[ "$mapping" =~ ^127\.0\.0\.1:[0-9]+$ ]] || return 1; export STOREMESH_BASE_URL="http://$mapping"; printf '%s\n' "$mapping" >> "$evidence/site-ports.txt"; }
result(){ printf '%s %s\n' "$1" "$2" | tee -a "$evidence/scenarios.txt"; }
overall=0
echo "START compose configuration"
if compose config --quiet > "$evidence/config.log" 2>&1 && [[ "$(compose config --services | sort | tr '\n' ' ')" = 'db site ' ]]; then result compose-config PASS; else result compose-config FAIL; overall=1; fi
echo "START build and startup"
if timeout 300 node scripts/dev.mjs start > "$evidence/start.log" 2>&1; then result build-start-migrate PASS; ready=1; else result build-start-migrate FAIL; ready=0; overall=1; fi
if ((ready)); then
  site_id="$(compose ps -q site)"; db_id="$(compose ps -q db)"
  if [[ "$(docker inspect --format '{{index .Config.Labels "com.docker.compose.project"}}' "$site_id")" = "$project" && "$(docker inspect --format '{{index .Config.Labels "com.docker.compose.project"}}' "$db_id")" = "$project" && "$(docker volume inspect --format '{{index .Labels "com.docker.compose.project"}}' "${project}_db_data")" = "$project" ]]; then result resource-ownership PASS; else result resource-ownership FAIL; exit 1; fi
  if compose config --format json | node -e "let s='';process.stdin.on('data',x=>s+=x).on('end',()=>{let c=JSON.parse(s);if(Object.keys(c.services).sort().join(',')!=='db,site'||c.services.db.ports||c.services.site.environment.CLOUD_URL)process.exit(1)})"; then result no-cloud-private-db PASS; else result no-cloud-private-db FAIL; overall=1; fi
  echo 'START postgres version and migration inspection'
  refresh_site || exit 1
  compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d storemesh_dev -c 'SELECT version()' > "$evidence/postgres-version.txt"
  compose exec -T --interactive=false site node --version > "$evidence/site-node-version.txt"
  docker inspect --format '{{.Image}}' "$site_id" > "$evidence/site-image.txt"
  if [[ "$(compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d storemesh_dev -c "SELECT count(*) FROM public.schema_migrations WHERE version='080_dry_warehouse.sql'")" = 1 ]]; then result migration-080 PASS; else result migration-080 FAIL; overall=1; fi
  if [[ "$(compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d storemesh_dev -c "SELECT current_database() || ':' || current_setting('server_version_num')")" =~ ^storemesh_dev:17[0-9]{4}$ ]]; then result postgres-identity PASS; else result postgres-identity FAIL; overall=1; fi
  echo 'START seed and authenticated receiving'
  if node scripts/dev.mjs seed > "$evidence/seed.log" 2>&1; then
    seed_before="$(compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d storemesh_dev -c "SELECT (SELECT count(*) FROM public.devices) || ':' || (SELECT count(*) FROM public.containers)")"
    echo 'START seed and authenticated receiving'
  if node scripts/dev.mjs seed >> "$evidence/seed.log" 2>&1 && [[ "$seed_before" = "$(compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d storemesh_dev -c "SELECT (SELECT count(*) FROM public.devices) || ':' || (SELECT count(*) FROM public.containers)")" ]]; then result repeated-seed PASS; else result repeated-seed FAIL; overall=1; fi
  else result repeated-seed FAIL; overall=1; fi
  echo "START authenticated RBAC"
  if compose exec -T -e STOREMESH_DISPOSABLE_PHASE2=yes site node --input-type=module < apps/site-server/support/phase2-viewer-fixture.mjs > "$evidence/rbac.log" 2>&1 && compose restart site >> "$evidence/rbac.log" 2>&1 && compose up -d --wait --wait-timeout 180 >> "$evidence/rbac.log" 2>&1 && refresh_site && node apps/site-server/support/phase2-compose.check.mjs rbac >> "$evidence/rbac.log" 2>&1; then result authenticated-rbac PASS; else result authenticated-rbac FAIL; overall=1; fi
  echo "START receiving and database records"
  if node apps/site-server/support/phase2-compose.check.mjs create > "$evidence/receiving.log" 2>&1; then
    result receiving-auth-idempotency PASS
    delivery_id="$(node -p "JSON.parse(require('fs').readFileSync(process.env.STOREMESH_FIXTURE)).deliveryId")"
    received_id="$(node -p "JSON.parse(require('fs').readFileSync(process.env.STOREMESH_FIXTURE)).receivedId")"
    [[ "$delivery_id" =~ ^[0-9a-f-]{36}$ && "$received_id" =~ ^[0-9a-f-]{36}$ ]] || exit 1
    if [[ "$(compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d storemesh_dev -c "SELECT count(*) FROM public.deliveries d JOIN public.delivery_baskets db ON db.delivery_id=d.id JOIN public.batches b ON b.id=db.batch_id JOIN public.inventory_ledger l ON l.entity_id=b.id WHERE d.id='$delivery_id' AND b.id='$received_id' AND d.status='COMPLETED'")" -gt 0 ]]; then result postgres-business-records PASS; else result postgres-business-records FAIL; overall=1; fi
  else result receiving-auth-idempotency FAIL; result postgres-business-records BLOCKED; overall=1; fi
  echo 'START restart and outage scenarios'
  if compose stop site > "$evidence/site-restart.log" 2>&1 && compose start site >> "$evidence/site-restart.log" 2>&1 && compose up -d --wait --wait-timeout 180 >> "$evidence/site-restart.log" 2>&1 && refresh_site && node apps/site-server/support/phase2-compose.check.mjs verify >> "$evidence/site-restart.log" 2>&1; then result site-restart PASS; else result site-restart FAIL; overall=1; fi
  if compose stop > "$evidence/stack-restart.log" 2>&1 && compose up -d --wait --wait-timeout 180 >> "$evidence/stack-restart.log" 2>&1 && refresh_site && node apps/site-server/support/phase2-compose.check.mjs verify >> "$evidence/stack-restart.log" 2>&1; then result stack-db-restart PASS; else result stack-db-restart FAIL; overall=1; fi
  if compose stop site db > "$evidence/unavailable-db.log" 2>&1 && compose up -d --no-deps site >> "$evidence/unavailable-db.log" 2>&1; then
    failed=0
    for attempt in {1..30}; do state="$(docker inspect --format '{{.State.Status}}' "$site_id")"; if [[ "$state" = exited ]]; then failed=1; break; fi; sleep 1; done
    if [[ "$failed" = 1 ]] && compose logs site >> "$evidence/unavailable-db.log" 2>&1 && grep -Eq 'ECONNREFUSED|ENOTFOUND|EAI_AGAIN' "$evidence/unavailable-db.log"; then result db-unavailable-no-fallback PASS; else result db-unavailable-no-fallback FAIL; overall=1; fi
  else result db-unavailable-no-fallback FAIL; overall=1; fi
  if compose up -d --wait --wait-timeout 180 >> "$evidence/unavailable-db.log" 2>&1 && refresh_site && node apps/site-server/support/phase2-compose.check.mjs verify >> "$evidence/unavailable-db.log" 2>&1; then result db-recovery PASS; else result db-recovery FAIL; overall=1; fi
  compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d storemesh_dev -c "SELECT (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.deliveries t) || ':' || (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.batches t) || ':' || (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.containers t) || ':' || (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.inventory_ledger t) || ':' || (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.audit_events t) || ':' || (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.outbox_events t)" > "$evidence/before-tests.txt"
else result receiving-auth-idempotency BLOCKED; result site-restart BLOCKED; result stack-db-restart BLOCKED; fi
echo "START Phase 1 operational and mandatory suites; logs: $evidence/phase1.log"
if timeout --kill-after=10s 1200 bash scripts/validate-phase1-operational.sh 2>&1 | tee "$evidence/phase1.log"; then result phase1-and-mandatory-suites PASS; else result phase1-and-mandatory-suites FAIL; overall=1; fi
if ((ready)); then
 compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d storemesh_dev -c "SELECT (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.deliveries t) || ':' || (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.batches t) || ':' || (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.containers t) || ':' || (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.inventory_ledger t) || ':' || (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.audit_events t) || ':' || (SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text),'')) FROM public.outbox_events t)" > "$evidence/after-tests.txt"
 if cmp -s "$evidence/before-tests.txt" "$evidence/after-tests.txt"; then result test-isolation PASS; else result test-isolation FAIL; overall=1; fi
else result test-isolation BLOCKED; fi
echo "START invalid configuration check"
if env -i PATH="$PATH" HOME="$HOME" docker compose --env-file /dev/null -f infrastructure/local/compose.yml config --quiet > "$evidence/invalid-config.log" 2>&1; then result invalid-config FAIL; overall=1; else result invalid-config PASS; fi
if bash -n scripts/validate-phase2.sh && node --check scripts/dev.mjs && node --check apps/site-server/support/phase2-compose.check.mjs && node --check apps/site-server/support/phase2-viewer-fixture.mjs && git diff --check; then result static-checks PASS; else result static-checks FAIL; overall=1; fi
printf 'overall_exit=%s\n' "$overall" | tee "$evidence/overall.txt"; exit "$overall"
