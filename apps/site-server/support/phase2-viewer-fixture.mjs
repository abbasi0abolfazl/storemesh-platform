// Run only in the uniquely owned disposable Compose validation project.
import { randomUUID } from 'node:crypto';
import { AuthService, PostgresAuthStore } from './src/auth.js';
import { PostgresRepository } from './src/postgres-repository.js';
if(process.env.STOREMESH_DISPOSABLE_PHASE2!=='yes'||process.env.NODE_ENV!=='development'||process.env.SITE_CODE!=='LOCAL'||new URL(process.env.DATABASE_URL).hostname!=='db')throw Error('Disposable Phase 2 fixture required');
const repo=new PostgresRepository({siteCode:process.env.SITE_CODE});
try {
  const auth=new AuthService({site:process.env.SITE_CODE,store:new PostgresAuthStore({pool:repo.pool,siteId:repo.siteId,siteCode:process.env.SITE_CODE})});
  await auth.hydrate();
  if(auth.users.has('phase2-viewer'))throw Error('Fixture user already exists');
  auth.addUser({id:randomUUID(),username:'phase2-viewer',password:'synthetic-viewer-password',roles:['VIEWER']});
  await auth.flush();
} finally { await repo.close(); }
