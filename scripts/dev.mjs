#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { databaseLifecycle } from './db-lifecycle.mjs';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const file=resolve(process.env.STOREMESH_ENV_FILE || `${root}/infrastructure/local/.env.local`);
const command=process.argv[2];
const run=(bin,args,opts={})=>{const r=spawnSync(bin,args,{cwd:root,stdio:'inherit',...opts});if(r.error)throw r.error;if(r.status!==0)throw Error(`${bin} failed (exit ${r.status})`);};
const output=(bin,args)=>{const env={...process.env};for(const key of Object.keys(env))if(key.startsWith('STOREMESH_')||key.startsWith('COMPOSE_'))delete env[key];const r=spawnSync(bin,args,{cwd:root,encoding:'utf8',env});if(r.error)throw r.error;if(r.status!==0)throw Error(`${bin} failed (exit ${r.status}): ${r.stderr}`);return r.stdout.trim()};
function readConfig(){
  const values={};for(const line of readFileSync(file,'utf8').split(/\r?\n/)){if(!line||line.startsWith('#'))continue;const m=line.match(/^([A-Z_]+)=([^\s]+)$/);if(!m||values[m[1]])throw Error('Invalid or duplicate configuration entry');values[m[1]]=m[2]}
  if(!/^storemesh-[a-z0-9-]+$/.test(values.STOREMESH_PROJECT||'')||!/^[-A-Z0-9_]{1,32}$/.test(values.STOREMESH_SITE_CODE||'')||!/^\d+$/.test(values.STOREMESH_API_PORT||'')||+values.STOREMESH_API_PORT>65535||!/^[-a-zA-Z0-9_]{1,32}$/.test(values.STOREMESH_ADMIN_USER||''))throw Error('Invalid project, site, port or admin user');
  for(const name of ['STOREMESH_DB_PASSWORD','STOREMESH_AUTH_SECRET','STOREMESH_ADMIN_PASSWORD','STOREMESH_TRANSFER_KEY'])if(!/^[a-f0-9]{48}$/.test(values[name]||''))throw Error(`Invalid ${name}; generated 48-character hex required`);
  return values;
}
const composeEnv={...process.env};for(const key of Object.keys(composeEnv))if(key.startsWith('STOREMESH_')||key.startsWith('COMPOSE_'))delete composeEnv[key];
const compose=(args,opts={})=>run('docker',['compose','--project-name',readConfig().STOREMESH_PROJECT,'--env-file',file,'-f','infrastructure/local/compose.yml',...args],{...opts,env:composeEnv});
async function seed(cfg){
  const mapping=output('docker',['compose','--project-name',cfg.STOREMESH_PROJECT,'--env-file',file,'-f','infrastructure/local/compose.yml','port','site','3000']);
  if(!/^127\.0\.0\.1:\d+$/.test(mapping))throw Error('Site must be bound to localhost');
  const base=`http://${mapping}`;
  const request=async(path,{method='GET',body,token,key}={})=>{const res=await fetch(base+path,{method,headers:{...(token?{authorization:`Bearer ${token}`} : {}),...(body?{'content-type':'application/json'}:{}),...(key?{'idempotency-key':key}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(10000)});const result=await res.json();if(!res.ok)throw Error(`${method} ${path}: HTTP ${res.status} ${result.errorCode||''}`);return result};
  const login=await request('/api/auth/login',{method:'POST',body:{username:cfg.STOREMESH_ADMIN_USER,password:cfg.STOREMESH_ADMIN_PASSWORD,deviceId:'TEST-DEVICE'}});const token=login.data.token;
  const devices=(await request('/api/devices',{token})).items;
  if(!devices.some(x=>x.code==='LOCAL-RECEIVING-SCALE'))await request('/api/devices',{method:'POST',body:{code:'LOCAL-RECEIVING-SCALE',type:'SCALE',assignedStation:'RECEIVING'},token,key:'local-seed-scale-v1'});
  if(!devices.some(x=>x.code==='LOCAL-RECEIVING-TERMINAL'))await request('/api/devices',{method:'POST',body:{code:'LOCAL-RECEIVING-TERMINAL',type:'TERMINAL',assignedStation:'RECEIVING'},token,key:'local-seed-receiving-terminal-v1'});
  if(!devices.some(x=>x.code==='LOCAL-WEB-01'))await request('/api/devices',{method:'POST',body:{code:'LOCAL-WEB-01',type:'TERMINAL',assignedStation:null},token,key:'local-seed-web-01-v1'});
  if(!devices.some(x=>x.code==='LOCAL-PDA-01'))await request('/api/devices',{method:'POST',body:{code:'LOCAL-PDA-01',type:'PDA',assignedStation:null},token,key:'local-seed-pda-01-v1'});
  const containers=(await request('/api/containers',{token})).items;
  if(!containers.length)await request('/api/containers',{method:'POST',body:{capacityKg:20},token,key:'local-seed-container-v1'});
  console.log('Synthetic seed ready; existing records and credentials were preserved.');
}
try {
  if(command==='setup'){
    if(!existsSync(file)){
      const daemon=spawnSync('docker',['info'],{stdio:'ignore'});if(daemon.error||daemon.status!==0)throw Error('Docker daemon is unavailable; configuration was not created.');
      const project=process.env.STOREMESH_SETUP_PROJECT||'storemesh-local';if(!/^storemesh-[a-z0-9-]+$/.test(project))throw Error('Invalid setup project');
      const existing=spawnSync('docker',['volume','inspect',`${project}_db_data`],{stdio:'ignore'});if(existing.error)throw existing.error;if(existing.status===0)throw Error('Existing development volume found but configuration is absent; recover its configuration first.');
      const secret=()=>randomBytes(24).toString('hex');
      const data=`STOREMESH_PROJECT=${project}\nSTOREMESH_SITE_CODE=LOCAL\nSTOREMESH_API_PORT=3000\nSTOREMESH_ADMIN_USER=admin\nSTOREMESH_DB_PASSWORD=${secret()}\nSTOREMESH_AUTH_SECRET=${secret()}\nSTOREMESH_ADMIN_PASSWORD=${secret()}\nSTOREMESH_TRANSFER_KEY=${secret()}\n`;
      writeFileSync(file,data,{mode:0o600,flag:'wx'});console.log(`Created private local configuration at ${file}`);
    }else console.log('Local configuration already exists; preserved.');
    readConfig();compose(['config','--quiet']);
  } else {
    if(!existsSync(file))throw Error('Run node scripts/dev.mjs setup first.');const cfg=readConfig();
    switch(command){
      case 'db-status': case 'migration-status': case 'migrate': case 'backup': case 'backup-verify': case 'restore': databaseLifecycle({root,file,cfg,env:composeEnv},command,process.argv[3]);break;
      case 'start': compose(['up','--build','--wait','--wait-timeout','180']);break;
      case 'stop': compose(['stop']);break;
      case 'restart': compose(['restart']);break;
      case 'status': compose(['ps','--all']);break;
      case 'logs': compose(['logs','--tail=100',...process.argv.slice(3)]);break;
      case 'seed': await seed(cfg);break;
      case 'test': run('bash',['scripts/validate-phase1-operational.sh']);break;
      default: throw Error('Usage: node scripts/dev.mjs setup|start|stop|restart|status|logs|seed|test|db-status|migration-status|migrate|backup|backup-verify|restore');
    }
  }
} catch(error){console.error(error.message);process.exitCode=1;}
