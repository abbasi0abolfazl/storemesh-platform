import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');

function collectFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full));
    else if (/\.(ts|tsx|js|jsx|css|html)$/.test(entry.name)) out.push(full);
  }
  return out;
}

test('all react-clients source files have zero prototype mocks and zero hardcoded 127.0.0.1', () => {
  const files = collectFiles(srcDir);
  assert.ok(files.length >= 18);
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/storemesh\.prototype/i.test(content), false, `Prototype mock in ${file}`);
    assert.equal(/PROTOTYPE_KEY/.test(content), false, `PROTOTYPE_KEY in ${file}`);
    assert.equal(/127\.0\.0\.1/.test(content), false, `Hardcoded 127.0.0.1 in ${file}`);
  }
});

test('all 3 client entry HTML and built dist bundles exist with dir="rtl" and lang="fa"', () => {
  for (const target of ['terminal', 'web', 'pda']) {
    const srcHtml = fs.readFileSync(path.join(rootDir, `${target}.html`), 'utf8');
    assert.match(srcHtml, /lang="fa"/);
    assert.match(srcHtml, /dir="rtl"/);

    const distIndex = path.join(rootDir, 'dist', target, 'index.html');
    assert.equal(fs.existsSync(distIndex), true, `Missing ${distIndex}`);
    const built = fs.readFileSync(distIndex, 'utf8');
    assert.match(built, /lang="fa"/);
    assert.match(built, /dir="rtl"/);
  }
  assert.equal(fs.existsSync(path.join(rootDir, 'dist', 'pda', 'manifest.json')), true);
});

test('WebApp handles all 21 modular screens defined in webNav.ts', () => {
  const expectedScreens = [
    'dashboard', 'receiving', 'containers', 'inventory', 'inventory-movement',
    'production', 'fresh-export', 'quality', 'packaging', 'consumables',
    'shipments', 'trace', 'tasks', 'printing', 'config', 'master-data',
    'users', 'overrides', 'audit', 'cloud', 'system',
  ];
  const navSrc = fs.readFileSync(path.join(srcDir, 'web', 'webNav.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(srcDir, 'web', 'WebApp.tsx'), 'utf8');
  for (const screen of expectedScreens) {
    assert.match(navSrc, new RegExp(`['"]${screen}['"]`), `Missing ${screen} in webNav.ts`);
    assert.match(appSrc, new RegExp(`case '${screen}':`), `Missing case '${screen}' in WebApp.tsx`);
  }
});

test('PDAApp handles all 7 operational tabs and offline queue', () => {
  const pdaSrc = fs.readFileSync(path.join(srcDir, 'pda', 'PDAApp.tsx'), 'utf8');
  for (const tab of ['scan', 'tasks', 'inventory', 'shipping', 'consumables', 'transfer', 'queue']) {
    assert.match(pdaSrc, new RegExp(`screen === '${tab}'`), `Missing ${tab} in PDAApp.tsx`);
  }
});

test('api.ts uses /api/auth/password/change and { quantity, source } for receiveConsumable', () => {
  const apiSrc = fs.readFileSync(path.join(srcDir, 'core', 'api.ts'), 'utf8');
  assert.match(apiSrc, /\/api\/auth\/password\/change/);
  assert.match(apiSrc, /receiveConsumable:\s*\([^)]*quantity:\s*number;\s*source:\s*string/);
});

test('apps/react-clients/Dockerfile is a multi-stage build supporting BUILD_TARGET', () => {
  const dockerfile = fs.readFileSync(path.join(rootDir, 'Dockerfile'), 'utf8');
  assert.match(dockerfile, /FROM node:22-alpine AS builder/);
  assert.match(dockerfile, /ARG BUILD_TARGET=/);
  assert.match(dockerfile, /FROM nginx:1\.29-alpine/);
});


test('the maintained frontend has exactly three direct product entry targets and no Hub', () => {
  assert.equal(fs.existsSync(path.join(rootDir, 'hub.html')), false);
  assert.equal(fs.existsSync(path.join(srcDir, 'hub')), false);
  const build = fs.readFileSync(path.join(rootDir, 'scripts', 'build-target.mjs'), 'utf8');
  assert.doesNotMatch(build, /['"]hub['"]/);
});
