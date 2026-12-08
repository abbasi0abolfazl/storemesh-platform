import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appsDir = path.join(__dirname, 'apps');

// MIME types dictionary for static file serving
const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.mjs': 'application/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=UTF-8'
};

function serveStatic(dir, ports, name) {
  const candidates = Array.isArray(ports) ? ports : [ports];
  const makeServer = () => http.createServer((req, res) => {
      // CORS headers
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', '*');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      let reqPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (reqPath.endsWith('/')) reqPath += 'index.html';
      let filePath = path.join(dir, reqPath);

      // Prevent directory traversal
      if (!filePath.startsWith(dir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }

      if (!fs.existsSync(filePath)) {
        // Fallback to index.html for SPA if not found
        const fallback = path.join(dir, 'index.html');
        if (fs.existsSync(fallback)) {
          filePath = fallback;
        } else {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('404 Not Found');
          return;
        }
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(500, { 'Content-Type': 'text/plain' });
          res.end('500 Internal Error');
          return;
        }
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(data);
      });
    });

  return new Promise((resolve, reject) => {
    const tryListen = (idx) => {
      if (idx >= candidates.length) {
        reject(new Error(`[${name}] All ports unavailable: ${candidates.join(', ')}`));
        return;
      }
      const port = candidates[idx];
      const server = makeServer();
      server.once('error', (err) => {
        if ((err.code === 'EACCES' || err.code === 'EADDRINUSE') && idx + 1 < candidates.length) {
          console.warn(`[${name}] Port ${port} blocked (${err.code}); trying ${candidates[idx + 1]}...`);
          tryListen(idx + 1);
        } else {
          reject(err);
        }
      });
      server.listen(port, '0.0.0.0', () => {
        console.log(`[${name}] Running at http://localhost:${port}`);
        resolve({ server, port });
      });
    };
    tryListen(0);
  });
}

function ensurePackageDeps(pkgDir, requiredPkg, label, { useCi = false } = {}) {
  const pkgMarker = path.join(pkgDir, 'node_modules', requiredPkg);
  if (fs.existsSync(pkgMarker)) return;

  const hasLockfile = fs.existsSync(path.join(pkgDir, 'package-lock.json'));
  const subcommand = useCi && hasLockfile ? 'ci' : 'install';
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  console.log(`[Bootstrap] Installing dependencies for ${label} (${subcommand})...`);
  const res = spawnSync(npmCmd, [subcommand, '--no-audit', '--no-fund'], {
    cwd: pkgDir,
    stdio: 'inherit',
    shell: process.platform === 'win32'
  });
  if (res.status !== 0) {
    const rel = path.relative(__dirname, pkgDir) || label;
    throw new Error(`Failed to install dependencies for ${label}. Run: cd ${rel} && npm install`);
  }
}

function ensureReactClientsBuilt() {
  if (process.env.USE_CLASSIC_UI === 'true') {
    console.log('[React Clients] USE_CLASSIC_UI=true set; serving classic UI.');
    return;
  }

  const reactClientsDir = path.join(appsDir, 'react-clients');
  const targets = ['web', 'terminal', 'pda'];
  const allBuilt = targets.every((t) => fs.existsSync(path.join(reactClientsDir, 'dist', t, 'index.html')));
  if (allBuilt) return;

  console.log('[React Clients] Built bundles missing (first run on a fresh clone). Building apps/react-clients...');
  try {
    ensurePackageDeps(reactClientsDir, 'vite', 'apps/react-clients', { useCi: true });
    const res = spawnSync(
      process.execPath,
      [path.join(reactClientsDir, 'scripts', 'build-target.mjs'), 'all'],
      { cwd: reactClientsDir, stdio: 'inherit' }
    );
    if (res.status !== 0) {
      console.warn('[React Clients] Build failed. Falling back to classic UI. To build manually, run: cd apps/react-clients && npm ci && npm run build:all');
    }
  } catch (err) {
    console.warn(`[React Clients] ${err.message} Falling back to classic UI. To build manually, run: cd apps/react-clients && npm ci && npm run build:all`);
  }
}

async function startAll() {
  console.log('====================================================');
  console.log('       StoreMesh System Local Service Launcher      ');
  console.log('====================================================\n');

  // 1. Start Site Server (Iran)
  const siteServerDir = path.join(appsDir, 'site-server');
  ensurePackageDeps(siteServerDir, 'pg', 'apps/site-server');
  const siteServerModule = await import(pathToFileURL(path.join(siteServerDir, 'src', 'server.js')).href);
  const dataDir = path.join(__dirname, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  process.env.DATA_FILE = path.join(dataDir, 'storemesh-iran.json');
  process.env.PORT = '3000';
  process.env.AUTH_REQUIRED = process.env.AUTH_REQUIRED || 'true';
  if (process.env.NODE_ENV !== 'production') {
    process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'storemesh-local-dev-auth-secret-32chars';
  }
  process.env.SITE_CODE = 'IRAN';
  const siteServer = await siteServerModule.createRuntimeServer();
  await new Promise(r => siteServer.listen(3000, '0.0.0.0', () => {
    console.log('[Iran Site API] Running at http://localhost:3000 (Health: http://localhost:3000/health)');
    r();
  }));

  // 2. Start Cloud API
  const cloudDir = path.join(appsDir, 'cloud');
  ensurePackageDeps(cloudDir, 'pg', 'apps/cloud');
  const cloudModule = await import(pathToFileURL(path.join(cloudDir, 'src', 'server.js')).href);
  process.env.PORT = '4000';
  const cloudRepoModule = await import(pathToFileURL(path.join(cloudDir, 'src', 'repository.js')).href);
  const cloudRepository = new cloudRepoModule.JsonEventRepository(
    path.join(dataDir, 'storemesh-cloud-events.json')
  );
  const cloudAggregator = new cloudModule.Aggregator({ repository: cloudRepository });
  const cloudServer = cloudModule.createServer(cloudAggregator);
  await new Promise(r => cloudServer.listen(4000, '0.0.0.0', () => {
    console.log('[Cloud API]     Running at http://localhost:4000 (Health: http://localhost:4000/health)');
    r();
  }));

  ensureReactClientsBuilt();
  const useClassicUi = process.env.USE_CLASSIC_UI === 'true';

  // 3. Serve StoreMesh Web Client (prefer React Production build if present)
  const reactWebDist = path.join(appsDir, 'react-clients', 'dist', 'web');
  const webDir = !useClassicUi && fs.existsSync(path.join(reactWebDist, 'index.html'))
    ? reactWebDist
    : path.join(appsDir, 'web');
  const { server: webServer, port: webPort } = await serveStatic(webDir, [Number(process.env.WEB_PORT || 8080), 18080, 5180], 'Web Client');
  if (webDir === reactWebDist) {
    console.log('[Web Client]   Serving React Production build from apps/react-clients/dist/web');
  }

  // 4. Serve Terminal Client (prefer React Production build if present)
  const reactTerminalDist = path.join(appsDir, 'react-clients', 'dist', 'terminal');
  const terminalDir = !useClassicUi && fs.existsSync(path.join(reactTerminalDist, 'index.html'))
    ? reactTerminalDist
    : path.join(appsDir, 'terminal');
  const { server: terminalServer, port: terminalPort } = await serveStatic(terminalDir, [Number(process.env.TERMINAL_PORT || 8081), 18081, 5181], 'Terminal UI');
  if (terminalDir === reactTerminalDist) {
    console.log('[Terminal UI]  Serving React Production build from apps/react-clients/dist/terminal');
  }

  // 5. Serve PDA Client (prefer React Production build if present)
  const reactPdaDist = path.join(appsDir, 'react-clients', 'dist', 'pda');
  const pdaDir = !useClassicUi && fs.existsSync(path.join(reactPdaDist, 'index.html'))
    ? reactPdaDist
    : path.join(appsDir, 'pda');
  const { server: pdaServer, port: pdaPort } = await serveStatic(pdaDir, [Number(process.env.PDA_PORT || 8082), 18082, 5182], 'PDA UI');
  if (pdaDir === reactPdaDist) {
    console.log('[PDA UI]       Serving React Production build from apps/react-clients/dist/pda');
  }

  // Allow bound browser origins in site-server CORS dynamically
  const origins = new Set(String(process.env.CORS_ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean));
  for (const p of [8080, 8081, 8082, webPort, terminalPort, pdaPort]) {
    origins.add(`http://localhost:${p}`);
    origins.add(`http://127.0.0.1:${p}`);
  }
  process.env.CORS_ALLOWED_ORIGINS = [...origins].join(',');

  // 6. Start Figma Make UI Prototype (Vite, optional if node_modules installed)
  const prototypeDir = path.join(appsDir, 'figma-make-ui');
  const protoPort = Number(process.env.PROTOTYPE_PORT || 8443);
  const viteBin = path.join(prototypeDir, 'node_modules', 'vite', 'bin', 'vite.js');
  let viteProcess = null;
  if (fs.existsSync(viteBin)) {
    console.log(`[Prototype]    Starting Figma Make Interactive UI on http://localhost:${protoPort} ...`);
    viteProcess = spawn(
      process.execPath,
      [viteBin, '--host', '0.0.0.0', '--port', String(protoPort)],
      { cwd: prototypeDir, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    viteProcess.stdout.on('data', (d) => {
      const s = d.toString();
      if (s.includes('Local:')) {
        console.log(`[Prototype]    Figma Make UI ready at http://localhost:${protoPort}`);
      }
    });
  } else {
    console.log('[Prototype]    Skipped (apps/figma-make-ui/node_modules not installed in this worktree).');
  }

  console.log('\n====================================================');
  console.log('       ALL SERVICES ARE ONLINE & ACCESSIBLE:       ');
  console.log('====================================================');
  if (viteProcess) console.log(`1. Figma Make UI Prototype:  http://localhost:${protoPort}`);
  console.log(`2. Web Management Panel:     http://localhost:${webPort}`);
  console.log(`3. Station Terminal:         http://localhost:${terminalPort}`);
  console.log(`4. PDA Handheld:             http://localhost:${pdaPort}`);
  console.log('5. Iran Site API:            http://localhost:3000/health');
  console.log('6. Cloud Aggregator API:     http://localhost:4000/health');
  console.log('====================================================\n');

  const shutdown = () => {
    console.log('\nShutting down all services...');
    siteServer.close();
    cloudServer.close();
    webServer.close();
    terminalServer.close();
    pdaServer.close();
    viteProcess?.kill();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startAll().catch(err => {
  console.error('Fatal launcher error:', err);
  process.exit(1);
});
