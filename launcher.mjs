import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const clientNames = ['web', 'terminal', 'pda', 'sender'];
const lanFlag = args.includes('--lan');
const positional = args.filter((a) => a !== '--lan');
const selected = positional.length === 0 ? 'all' : positional[0].startsWith('--client=') ? positional[0].slice(9) : '';
if (args.includes('--help') && args.length === 1) {
  console.log('Usage: node launcher.mjs [--client=web|terminal|pda|sender|all] [--lan]\nStart the selected operational frontend service(s) against an already-running Site API. Default: all.');
  process.exit(0);
}
if (positional.length > 1 || !['all', ...clientNames].includes(selected)) {
  console.error('Usage: node launcher.mjs [--client=web|terminal|pda|sender|all] [--lan]');
  process.exit(1);
}
const listenHost = (lanFlag ? '0.0.0.0' : (process.env.HOST || '127.0.0.1')).trim();
const sitePort = Number(process.env.SITE_PORT || process.env.STOREMESH_API_PORT || process.env.PORT || 3000);
const targets = [
  ['web', Number(process.env.WEB_PORT || 8080)],
  ['terminal', Number(process.env.TERMINAL_PORT || 8081)],
  ['pda', Number(process.env.PDA_PORT || 8082)],
  ['sender', Number(process.env.SENDER_PORT || 8083)],
].filter(([name]) => selected === 'all' || selected === name);
for (const [label, port] of [['Site API', sitePort], ...targets]) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error(`Invalid ${label} port: ${port}`);
    process.exit(1);
  }
}
if (new Set([sitePort, ...targets.map(([, port]) => port)]).size !== targets.length + 1) {
  console.error('Site API and frontend service ports must be distinct.');
  process.exit(1);
}
const servers = [];
let stopping = false;
let buildChild = null;
const contentTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

function shutdown(code) {
  if (stopping) return;
  stopping = true;
  if (buildChild && buildChild.exitCode === null) buildChild.kill('SIGTERM');
  for (const server of servers) server.close();
  process.exitCode = code;
}
function proxy(req, res) {
  const upstream = http.request({ hostname: '127.0.0.1', port: sitePort, path: req.url, method: req.method, headers: { ...req.headers, host: `127.0.0.1:${sitePort}` } }, response => {
    res.writeHead(response.statusCode || 502, response.headers);
    response.pipe(res);
  });
  upstream.on('error', () => { if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json' }); res.end(JSON.stringify({ errorCode: 'SITE_API_UNAVAILABLE', message: 'Site API unavailable' })); });
  req.pipe(upstream);
}
function lanAddresses() {
  const result = [];
  for (const [iface, entries] of Object.entries(os.networkInterfaces())) {
    if (/loopback|vethernet|wsl|docker|vmware/i.test(iface)) continue;
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && !entry.internal && !entry.address.startsWith('169.254.')) {
        result.push(entry.address);
      }
    }
  }
  return result;
}
async function serve(dir, port, name) {
  const server = http.createServer(async (req, res) => {
    if (req.url?.startsWith('/api/') || ['/health', '/ready'].includes((req.url || '').split('?')[0])) return proxy(req, res);
    if (!['GET', 'HEAD'].includes(req.method || '')) { res.writeHead(405); return res.end(); }
    let urlPath;
    try { urlPath = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname); }
    catch { res.writeHead(400); return res.end(); }
    const relative = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const target = path.resolve(dir, relative);
    if (target !== dir && !target.startsWith(dir + path.sep)) { res.writeHead(403); return res.end(); }
    try {
      let content = await fs.readFile(target);
      // The launcher provides a same-origin API proxy on each independently
      // configurable frontend port; do not infer an API port from the URL.
      if (target.endsWith('.html')) {
        content = Buffer.from(content.toString('utf8').replace('</head>', '<meta name="storemesh-api-proxy" content="same-origin"></head>'));
      }
      res.writeHead(200, { 'content-type': contentTypes[path.extname(target)] || 'application/octet-stream', 'cache-control': target.endsWith('.html') ? 'no-store' : 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : content);
    } catch { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('Not found'); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, listenHost, resolve); });
  servers.push(server);
  console.log(`${name}: http://127.0.0.1:${port}/`);
  if (listenHost === '0.0.0.0') {
    for (const ip of lanAddresses()) console.log(`${name} (LAN): http://${ip}:${port}/`);
  }
}
async function requireSiteReady() {
  for (const endpoint of ['/health', '/ready']) {
    const response = await fetch(`http://127.0.0.1:${sitePort}${endpoint}`, { signal: AbortSignal.timeout(2000) });
    if (!response.ok) throw new Error(`Site API ${endpoint} returned ${response.status}`);
    const status = await response.json();
    if (status.status !== (endpoint === '/health' ? 'ok' : 'ready') || !status.site) {
      throw new Error(`Unexpected Site API response at ${endpoint}`);
    }
    if (process.env.STOREMESH_SITE_CODE && status.site !== process.env.STOREMESH_SITE_CODE) {
      throw new Error('Configured Site identity does not match the running Site API.');
    }
  }
}
async function main() {
  await requireSiteReady().catch(error => {
    throw new Error(`Start the intended Site API and PostgreSQL first using scripts/dev.mjs: ${error.message}`);
  });
  const clientRoot = path.join(root, 'apps/react-clients');
  buildChild = spawn(process.execPath, ['scripts/build-target.mjs', selected], { cwd: clientRoot, env: process.env, stdio: 'inherit' });
  const result = await new Promise((resolve, reject) => {
    buildChild.once('error', reject);
    buildChild.once('exit', (code, signal) => resolve({ code, signal }));
  });
  buildChild = null;
  if (stopping) return;
  if (result.code !== 0) throw new Error(`React build failed (${result.signal || result.code}); no clients started.`);
  for (const [target, port] of targets) {
    await serve(path.join(clientRoot, 'dist', target), port, `TStock ${target}`);
  }
  console.log(`Site API: http://127.0.0.1:${sitePort}/health (existing backend; Cloud not started)`);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
main().catch(error => { console.error(`Launcher failed: ${error.message}`); shutdown(1); });
