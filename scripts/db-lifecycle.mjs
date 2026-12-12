import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { closeSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

export function classifyMigrations(expected,applied){
  const unknown=applied.filter(x=>!expected.includes(x));
  return {applied,pending:expected.filter(x=>!applied.includes(x)),unknown,compatible:unknown.length===0&&applied.every((x,i)=>expected[i]===x)};
}

// Only the explicitly configured Compose project and its own fixed local database are allowed.
export function databaseLifecycle({root, file, cfg, env}, command, arg) {
  const prefix=['compose','--project-name',cfg.STOREMESH_PROJECT,'--env-file',file,'-f','infrastructure/local/compose.yml'];
  const call=(args,{input,stdout='pipe'}={})=>{const r=spawnSync('docker',[...prefix,...args],{cwd:root,env,input,stdio:['pipe',stdout,'pipe'],encoding:stdout==='pipe'?'utf8':undefined,maxBuffer:64*1024*1024,timeout:180000});if(r.error)throw r.error;if(r.status!==0)throw Error(`Docker database command failed (${r.status}): ${String(r.stderr||'').trim()}`);return r.stdout?.trim()||''};
  const sql=(query,database='storemesh_dev')=>call(['exec','-T','--interactive=false','db','psql','-X','-v','ON_ERROR_STOP=1','-At','-U','storemesh_dev','-d',database,'-c',query]);
  const expected=readdirSync(join(root,'apps/site-server/migrations')).filter(x=>x.endsWith('.sql')).sort();
  const verifyTarget=()=>{
    const id=call(['ps','-q','db']);if(!/^[a-f0-9]{12,64}$/.test(id))throw Error('Database container unavailable');
    const inspect=spawnSync('docker',['inspect','--format','{{index .Config.Labels "com.docker.compose.project"}}:{{index .Config.Labels "com.docker.compose.service"}}',id],{cwd:root,env,encoding:'utf8',timeout:10000});
    if(inspect.status!==0||inspect.stdout.trim()!==`${cfg.STOREMESH_PROJECT}:db`)throw Error('Database resource ownership mismatch');
    const mount=spawnSync('docker',['inspect','--format','{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}',id],{cwd:root,env,encoding:'utf8',timeout:10000});
    const volume=spawnSync('docker',['volume','inspect','--format','{{index .Labels "com.docker.compose.project"}}',`${cfg.STOREMESH_PROJECT}_db_data`],{cwd:root,env,encoding:'utf8',timeout:10000});
    if(mount.status!==0||mount.stdout.trim()!==`${cfg.STOREMESH_PROJECT}_db_data`||volume.status!==0||volume.stdout.trim()!==cfg.STOREMESH_PROJECT)throw Error('Database volume ownership mismatch');
    const identity=sql("SELECT current_database() || ':' || current_user || ':' || current_setting('server_version_num')");
    if(!/^storemesh_dev:storemesh_dev:17[0-9]{4}$/.test(identity))throw Error('Unsafe database identity or PostgreSQL version');
    return identity;
  };
  const state=(db='storemesh_dev')=>{
    const exists=sql("SELECT to_regclass('public.schema_migrations') IS NOT NULL",db);
    const applied=exists==='t'?sql('SELECT version FROM public.schema_migrations ORDER BY version',db).split('\n').filter(Boolean):[];
    return classifyMigrations(expected,applied);
  };
  const safePath=(path)=>{if(!path||!isAbsolute(path))throw Error('Provide an absolute backup path');const resolved=realpathSync(path);if(!lstatSync(path).isFile()||relative(root,resolved)===''||(!relative(root,resolved).startsWith('..')&&!isAbsolute(relative(root,resolved))))throw Error('Backup must be a regular file outside the repository');return resolved};
  const hash=path=>{const h=createHash('sha256'),fd=openSync(path,'r'),buffer=Buffer.alloc(1024*1024);try{let n;while((n=readSync(fd,buffer,0,buffer.length,null))>0)h.update(buffer.subarray(0,n));return h.digest('hex')}finally{closeSync(fd)}};
  const verifyBackup=path=>{const archive=safePath(path),manifestPath=`${archive}.json`;if(!existsSync(manifestPath)||!lstatSync(manifestPath).isFile())throw Error('Backup metadata missing or unsafe');const metadata=JSON.parse(readFileSync(manifestPath,'utf8'));if(metadata.format!=='storemesh-local-pg17-v1'||metadata.database!=='storemesh_dev'||metadata.versionNum<170000||metadata.versionNum>=180000||!Array.isArray(metadata.migrations)||metadata.migrations.some((x,i)=>expected[i]!==x)||metadata.sha256!==hash(archive))throw Error('Backup metadata, migration state or SHA-256 mismatch');const fd=openSync(archive,'r');try{const r=spawnSync('docker',[...prefix,'exec','-T','db','pg_restore','--list'],{cwd:root,env,stdio:[fd,'ignore','pipe'],timeout:180000});if(r.error||r.status!==0)throw Error('Backup archive is invalid');}finally{closeSync(fd)}return {archive,metadata};};
  if(command==='db-status'||command==='migration-status'){
    const identity=verifyTarget(),migrations=state();console.log(JSON.stringify({project:cfg.STOREMESH_PROJECT,identity,ready:true,sizeBytes:Number(sql('SELECT pg_database_size(current_database())')),migrations},null,2));if(!migrations.compatible)throw Error('Unexpected or non-prefix migration history');return;
  }
  if(command==='migrate'){
    verifyTarget();const current=state();if(!current.compatible)throw Error('Unsafe migration history; no changes made');call(['exec','-T','--interactive=false','site','node','src/migrate.js'],{stdout:'inherit'});const after=state();if(!after.compatible||after.pending.length)throw Error('Migrations remain incomplete');console.log('Migrations applied successfully');return;
  }
  if(command==='backup'){
    const identity=verifyTarget(),migrations=state();if(!migrations.compatible||migrations.pending.length)throw Error('Refusing backup of unexpected or incomplete schema');
    const dir=resolve(process.env.STOREMESH_BACKUP_DIR||join(process.env.HOME,'.local/share/storemesh/backups'));mkdirSync(dir,{recursive:true,mode:0o700});const real=realpathSync(dir);const rel=relative(root,real);if(!rel||(!rel.startsWith('..')&&!isAbsolute(rel)))throw Error('Backup directory must be outside repository');
    const archive=join(real,`storemesh-${new Date().toISOString().replace(/[:.]/g,'-')}-${randomBytes(6).toString('hex')}.dump`);const fd=openSync(archive,'wx',0o600);
    try{const r=spawnSync('docker',[...prefix,'exec','-T','--interactive=false','db','pg_dump','-U','storemesh_dev','--format=custom','--no-owner','storemesh_dev'],{cwd:root,env,stdio:['ignore',fd,'pipe'],timeout:180000});if(r.error||r.status!==0)throw Error('pg_dump failed; incomplete file retained');}finally{closeSync(fd)}
    const after=state();if(!after.compatible||JSON.stringify(after.applied)!==JSON.stringify(migrations.applied))throw Error('Migration state changed during backup; incomplete file retained');
    const metadata={format:'storemesh-local-pg17-v1',createdAt:new Date().toISOString(),project:cfg.STOREMESH_PROJECT,site:cfg.STOREMESH_SITE_CODE,database:'storemesh_dev',versionNum:Number(identity.split(':')[2]),postgresVersion:sql('SHOW server_version'),migrations:migrations.applied,sha256:hash(archive)};
    writeFileSync(`${archive}.json`,JSON.stringify(metadata,null,2)+'\n',{mode:0o600,flag:'wx'});verifyBackup(archive);console.log(`Backup verified: ${archive}`);return;
  }
  if(command==='backup-verify'){verifyTarget();const {archive}=verifyBackup(arg);console.log(`Backup verified: ${archive}`);return;}
  if(command==='restore'){
    verifyTarget();const {archive,metadata}=verifyBackup(arg);const target=`storemesh_restore_${randomBytes(8).toString('hex')}`;
    call(['exec','-T','--interactive=false','db','createdb','-U','storemesh_dev',target]);
    const fd=openSync(archive,'r');try{const r=spawnSync('docker',[...prefix,'exec','-T','db','pg_restore','-U','storemesh_dev','--exit-on-error','--no-owner','-d',target],{cwd:root,env,stdio:[fd,'ignore','pipe'],timeout:180000});if(r.error||r.status!==0)throw Error(`Restore failed; isolated database ${target} retained`);}finally{closeSync(fd)}
    const restored=state(target);if(!restored.compatible||JSON.stringify(restored.applied)!==JSON.stringify(metadata.migrations))throw Error(`Restored schema mismatch; isolated database ${target} retained`);
    console.log(`Restored isolated database: ${target}; source database unchanged. Application-level verification remains required.`);return;
  }
  throw Error('Usage: db-status|migration-status|migrate|backup|backup-verify <absolute-dump>|restore <absolute-dump>');
}
