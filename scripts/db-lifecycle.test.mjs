import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { resolve,join } from 'node:path';
const root=resolve(import.meta.dirname,'..');

test('lifecycle accepts an owned PostgreSQL target and rejects corrupted archives and foreign ownership',(t)=>{
  const dir=mkdtempSync(join(tmpdir(),'storemesh-p3-mock-'));const bin=mkdtempSync(join(root,'.phase3-mock-'));t.after(()=>rmSync(bin,{recursive:true}));
  const config=join(dir,'private.env');const secret='a'.repeat(48);
  writeFileSync(config,`STOREMESH_PROJECT=storemesh-test\nSTOREMESH_SITE_CODE=LOCAL\nSTOREMESH_API_PORT=3000\nSTOREMESH_ADMIN_USER=admin\nSTOREMESH_DB_PASSWORD=${secret}\nSTOREMESH_AUTH_SECRET=${secret}\nSTOREMESH_ADMIN_PASSWORD=${secret}\nSTOREMESH_TRANSFER_KEY=${secret}\n`);
  const migrationFile=join(dir,'migrations');writeFileSync(migrationFile,readdirSync(join(root,'apps/site-server/migrations')).filter(x=>x.endsWith('.sql')).sort().join('\n')+'\n');
  writeFileSync(join(bin,'docker'),`#!/bin/sh
case "$*" in
  'inspect --format '*com.docker.compose.project*) echo "\${MOCK_PROJECT:-storemesh-test}:db" ;;
  'inspect --format '*Mounts*) echo storemesh-test_db_data ;;
  'volume inspect '*) echo storemesh-test ;;
  *'ps -q db'*) echo 0123456789ab ;;
  *'SELECT current_database()'*) echo storemesh_dev:storemesh_dev:170012 ;;
  *'pg_database_size'*) echo 100 ;;
  *'to_regclass'*) echo t ;;
  *'SELECT version FROM public.schema_migrations'*) cat "$MOCK_MIGRATIONS" ;;
  *'SHOW server_version'*) echo 17.12 ;;
  *'pg_dump'*) printf 'synthetic archive' ;;
  *'pg_restore --list'*) cat >/dev/null ;;
  *'createdb'*) : ;;
  *'pg_restore -U'*) cat >/dev/null ;;
  *) echo unexpected >&2; exit 1 ;;
esac
`,{mode:0o700});
  const env={...process.env,PATH:`${bin}:${process.env.PATH}`,STOREMESH_ENV_FILE:config,STOREMESH_BACKUP_DIR:join(dir,'backups'),MOCK_MIGRATIONS:migrationFile};
  const run=(...args)=>spawnSync(process.execPath,[join(root,'scripts/dev.mjs'),...args],{cwd:root,env,encoding:'utf8'});
  const status=run('db-status');assert.equal(status.status,0,JSON.stringify({out:status.stdout,err:status.stderr,error:status.error}));assert.match(status.stdout,/storemesh_dev:storemesh_dev:170012/);assert.ok(!status.stdout.includes(secret));
  const backup=run('backup');assert.equal(backup.status,0,backup.stderr);const archive=backup.stdout.trim().replace(/^Backup verified: /,'');assert.equal(run('backup-verify',archive).status,0);assert.equal(run('restore',archive).status,0);
  writeFileSync(archive,'tampered');assert.notEqual(run('backup-verify',archive).status,0);assert.notEqual(run('restore',archive).status,0);
  const bad=spawnSync(process.execPath,[join(root,'scripts/dev.mjs'),'db-status'],{cwd:root,env:{...env,MOCK_PROJECT:'other-project'},encoding:'utf8'});assert.notEqual(bad.status,0);assert.match(bad.stderr,/ownership mismatch/);
  assert.match(readFileSync(`${archive}.json`,'utf8'),/sha256/);
});
