#!/usr/bin/env bash
set -Eeuo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; cd "$root"
branch="$(git branch --show-current)"; [[ "$branch" = feat/infrastructure-foundation || "$branch" = team/development ]]
git merge-base --is-ancestor dd2611e87bba2ac56330bca071923a8c74ccf5ed HEAD
id="$(date -u +%Y%m%d%H%M%S)-$$"; evidence="/tmp/storemesh-phase3-$id"; mkdir "$evidence"; chmod 700 "$evidence"; echo "Evidence: $evidence"
git rev-parse HEAD > "$evidence/head.txt"; git status --short --branch > "$evidence/status.txt"; git diff --binary > "$evidence/tracked.patch"
{ git ls-files -m; git ls-files --others --exclude-standard; } | sort -u | while IFS= read -r f; do [[ -f "$f" ]] && sha256sum "$f"; done > "$evidence/candidate.sha256"
result(){ printf '%s %s\n' "$1" "$2" | tee -a "$evidence/scenarios.txt"; }
overall=0
child_pid=''
interrupt(){ local signal="$1"; trap - INT TERM; echo "INTERRUPTED by $signal" | tee -a "$evidence/scenarios.txt"; printf 'overall_exit=%s\n' "$2" > "$evidence/overall.txt"; if [[ -n "$child_pid" ]]; then kill -TERM -- "-$child_pid" 2>/dev/null || true; wait "$child_pid" 2>/dev/null || true; fi; exit "$2"; }
trap 'interrupt INT 130' INT
trap 'interrupt TERM 143' TERM
echo "START Phase 2 and nested Phase 1; full log: $evidence/phase2.log"
setsid timeout --kill-after=10s 1800 bash scripts/validate-phase2.sh </dev/null > >(tee "$evidence/phase2.log") 2>&1 & child_pid=$!
if wait "$child_pid"; then result phase2-and-phase1 PASS; else rc=$?; result "phase2-and-phase1" "FAIL(exit=$rc)"; overall=1; fi
child_pid=''
p2="$(sed -n 's/^Evidence: \([^;]*\);.*/\1/p' "$evidence/phase2.log" | head -n1)"
if [[ -z "$p2" || ! -f "$p2/private.env" || ! -f "$p2/fixture.json" ]]; then result lifecycle BLOCKED; echo 'overall_exit=1' | tee "$evidence/overall.txt"; exit 1; fi
unset STOREMESH_PROJECT STOREMESH_SITE_CODE STOREMESH_API_PORT STOREMESH_DB_PASSWORD STOREMESH_AUTH_SECRET STOREMESH_ADMIN_USER STOREMESH_ADMIN_PASSWORD STOREMESH_TRANSFER_KEY COMPOSE_PROJECT_NAME COMPOSE_FILE COMPOSE_PROFILES
export STOREMESH_ENV_FILE="$p2/private.env" STOREMESH_BACKUP_DIR="$evidence/backups" STOREMESH_FIXTURE="$p2/fixture.json"
project="$(awk -F= '$1=="STOREMESH_PROJECT"{print $2}' "$STOREMESH_ENV_FILE")"
[[ "$project" =~ ^storemesh-p2-[0-9-]+$ && "$p2" = "/tmp/$project" ]] || { result resource-ownership FAIL; exit 1; }
compose(){ timeout --kill-after=5s 90s docker compose --project-name "$project" --env-file "$STOREMESH_ENV_FILE" -f infrastructure/local/compose.yml "$@"; }
echo 'START database inspection and migration'
echo "START database inspection"
if node scripts/dev.mjs db-status 2>&1 | tee "$evidence/status.log" && node scripts/dev.mjs migration-status 2>&1 | tee -a "$evidence/status.log"; then result database-inspection PASS; else result database-inspection FAIL; overall=1; fi
echo "START repeated migration"
if node scripts/dev.mjs migrate 2>&1 | tee "$evidence/migrate.log" && node scripts/dev.mjs migrate 2>&1 | tee -a "$evidence/migrate.log"; then result repeated-migration PASS; else result repeated-migration FAIL; overall=1; fi
seed_snapshot(){
  local table query
  for table in deliveries batches containers measurements inventory_ledger users; do
    query="SELECT md5(coalesce(string_agg(to_jsonb(t)::text, ',' ORDER BY to_jsonb(t)::text),'')) FROM public.$table t"
    compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d storemesh_dev -c "$query" || return 1
  done
}
echo "START seed preservation"
if seed_snapshot > "$evidence/pre-seed.txt" && node scripts/dev.mjs seed > "$evidence/reseed.log" 2>&1 && seed_snapshot > "$evidence/post-seed.txt" && cmp -s "$evidence/pre-seed.txt" "$evidence/post-seed.txt"; then result existing-records-and-credentials-preserved PASS; else result existing-records-and-credentials-preserved FAIL; overall=1; fi
echo 'START backup, verification and isolated restore'
echo "START backup"
if node scripts/dev.mjs backup 2>&1 | tee "$evidence/backup.log"; then result backup PASS; else result backup FAIL; overall=1; fi
archive="$(sed -n 's/^Backup verified: //p' "$evidence/backup.log" | tail -n1)"
echo "START backup verification"
if [[ -n "$archive" ]] && node scripts/dev.mjs backup-verify "$archive" 2>&1 | tee "$evidence/verify.log"; then result backup-verification PASS; else result backup-verification FAIL; overall=1; fi
if [[ -n "$archive" ]]; then
 cp "$archive" "$evidence/bad.dump"; cp "$archive.json" "$evidence/bad.dump.json"; printf x >> "$evidence/bad.dump"
 echo "START corrupted backup rejection"
 if node scripts/dev.mjs backup-verify "$evidence/bad.dump" 2>&1 | tee "$evidence/bad-backup.log"; then result invalid-backup FAIL; overall=1; else result invalid-backup PASS; fi
 echo "START isolated restore"
 if node scripts/dev.mjs restore "$archive" 2>&1 | tee "$evidence/restore.log"; then result isolated-restore PASS; else result isolated-restore FAIL; overall=1; fi
else result invalid-backup BLOCKED; result isolated-restore BLOCKED; overall=1; fi
echo 'START unsafe target rejection'
sed 's/^STOREMESH_PROJECT=.*/STOREMESH_PROJECT=storemesh-unknown-phase3-target/' "$STOREMESH_ENV_FILE" > "$evidence/unsafe.env"
if node scripts/dev.mjs restore /tmp/storemesh-invalid-missing.dump > "$evidence/unsafe.log" 2>&1 || STOREMESH_ENV_FILE="$evidence/unsafe.env" node scripts/dev.mjs db-status >> "$evidence/unsafe.log" 2>&1; then result unsafe-target-rejection FAIL; overall=1; else result unsafe-target-rejection PASS; fi
target="$(sed -n 's/^Restored isolated database: \(storemesh_restore_[0-9a-f]*\);.*/\1/p' "$evidence/restore.log" 2>/dev/null || true)"
echo 'START restored record and Site verification'
if [[ "$target" =~ ^storemesh_restore_[0-9a-f]{16}$ ]]; then
  compare="SELECT md5(coalesce(string_agg(to_jsonb(t)::text, ',' ORDER BY to_jsonb(t)::text),'')) FROM public.%s t"
  passed=1
  for table in deliveries batches containers measurements inventory_ledger audit_events outbox_events idempotency_records delivery_baskets; do
    printf -v query "$compare" "$table"
    a="$(compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d storemesh_dev -c "$query")" || passed=0
    b="$(compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d "$target" -c "$query")" || passed=0
    [[ "$a" = "$b" ]] || passed=0
    count="$(compose exec -T --interactive=false db psql -X -v ON_ERROR_STOP=1 -At -U storemesh_dev -d storemesh_dev -c "SELECT count(*) FROM public.$table")" || passed=0
    [[ "$count" =~ ^[0-9]+$ && "$count" -gt 0 ]] || passed=0
  done
  if ((passed)); then result restored-operational-records PASS; else result restored-operational-records FAIL; overall=1; fi
  # Isolated database is in the owned test cluster; its one-off Site has no published ports.
  password="$(awk -F= '$1=="STOREMESH_DB_PASSWORD"{print $2}' "$STOREMESH_ENV_FILE")"
  export DATABASE_URL="postgresql://storemesh_dev:${password}@db:5432/${target}"
  site="${project}-restore-site"
  if compose run -d --no-deps --name "$site" -e DATABASE_URL site > "$evidence/restored-site.log" 2>&1; then
    ok=0
    for attempt in {1..60}; do
      if timeout --kill-after=2s 5s docker exec "$site" node -e "fetch('http://127.0.0.1:3000/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1; then ok=1; break; fi; sleep 1
    done
    if ((ok)) && timeout --kill-after=2s 30s docker exec "$site" node --input-type=module -e "const b='http://127.0.0.1:3000';let r=await fetch(b+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:process.env.BOOTSTRAP_ADMIN_USER,password:process.env.BOOTSTRAP_ADMIN_PASSWORD,deviceId:'TEST-DEVICE'})});if(!r.ok)process.exit(1);const t=(await r.json()).data.token;r=await fetch(b+'/api/inventory',{headers:{authorization:'Bearer '+t}});if(!r.ok||!(await r.json()).items.some(x=>Number(x.weightKg)>0))process.exit(1)" >> "$evidence/restored-site.log" 2>&1; then result restored-site-read PASS; else result restored-site-read FAIL; overall=1; fi
  else result restored-site-read FAIL; overall=1; fi
  unset DATABASE_URL password
else result restored-operational-records BLOCKED; result restored-site-read BLOCKED; overall=1; fi
echo "START lifecycle static tests"
if node scripts/db-lifecycle-static.test.mjs > "$evidence/lifecycle-static.log" 2>&1; then result lifecycle-static PASS; else result lifecycle-static FAIL; overall=1; fi
echo "START lifecycle subprocess test"
if node scripts/db-lifecycle.test.mjs > "$evidence/lifecycle-unit.log" 2>&1; then result lifecycle-unit PASS; else result lifecycle-unit FAIL; overall=1; fi
echo "START syntax and diff checks"
if bash -n scripts/validate-phase3.sh && node --check scripts/db-lifecycle.mjs && node --check scripts/db-lifecycle.test.mjs && node --check scripts/db-lifecycle-static.test.mjs && node --check scripts/dev.mjs && git diff --check; then result static PASS; else result static FAIL; overall=1; fi
printf 'overall_exit=%s\n' "$overall" | tee "$evidence/overall.txt"; exit "$overall"
