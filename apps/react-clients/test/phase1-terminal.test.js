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

test('zero localStorage prototype mocks exist in react-clients/src', () => {
  const files = collectFiles(srcDir);
  assert.ok(files.length >= 10, 'Expected at least 10 source files in src/');
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/storemesh\.prototype/i.test(content), false, `Found prototype key in ${file}`);
    assert.equal(/PROTOTYPE_KEY/.test(content), false, `Found PROTOTYPE_KEY in ${file}`);
  }
});

test('zero hardcoded 127.0.0.1 URLs exist in react-clients/src', () => {
  const files = collectFiles(srcDir);
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/127\.0\.0\.1/.test(content), false, `Found hardcoded 127.0.0.1 in ${file}`);
  }
});

test('terminal.html enforces dir="rtl" and lang="fa"', () => {
  const html = fs.readFileSync(path.join(rootDir, 'terminal.html'), 'utf8');
  assert.match(html, /lang="fa"/);
  assert.match(html, /dir="rtl"/);
});

test('api.ts enforces Idempotency-Key on mutating methods', () => {
  const apiSrc = fs.readFileSync(path.join(srcDir, 'core', 'api.ts'), 'utf8');
  assert.match(apiSrc, /Idempotency-Key/);
  assert.match(apiSrc, /'POST', 'PUT', 'PATCH', 'DELETE'/);
});

test('dist/terminal/index.html exists after build and preserves RTL', () => {
  const distIndex = path.join(rootDir, 'dist', 'terminal', 'index.html');
  assert.equal(fs.existsSync(distIndex), true, `Missing ${distIndex} — run build:terminal first`);
  const built = fs.readFileSync(distIndex, 'utf8');
  assert.match(built, /dir="rtl"/);
  assert.match(built, /lang="fa"/);
});

test('ReceivingStation scopes open deliveries by sessionId and updates expected weights with sessionId', () => {
  const receivingSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'stations', 'ReceivingStation.tsx'), 'utf8');
  const apiSrc = fs.readFileSync(path.join(srcDir, 'core', 'api.ts'), 'utf8');
  assert.match(receivingSrc, /d\.status === 'OPEN' && .*d\.sessionId ===/);
  assert.match(receivingSrc, /api\.updateDeliveryExpected\(activeDelivery\.id,\s*\{\s*sessionId:/);
  assert.match(apiSrc, /updateDeliveryExpected:\s*\(\s*deliveryId:\s*string,\s*payload:\s*\{\s*sessionId:\s*string;/);
});

test('Terminal exports the exact 13 Figma stations without subtitles or unasked-for tiles', () => {
  const stationsSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'stations.ts'), 'utf8');
  const selectorSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'StationSelector.tsx'), 'utf8');
  const expectedLabels = [
    'دریافت',
    'ورود به سورتینگ',
    'خروج از سورتینگ',
    'ورود به شست‌وشو',
    'خروج از شست‌وشو',
    'ورود به اسلایس',
    'خروج از فریز و بسته‌بندی',
    'خروج از خشک‌کن و بسته‌بندی',
    'ورود به فریزدرای',
    'خروج از فریزدرای و بسته‌بندی',
    'بسته‌بندی',
    'صادرات تازه',
    'ارسال',
  ];
  const matches = [...stationsSrc.matchAll(/label:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(matches, expectedLabels);
  assert.equal(/اقلام مصرفی|کنترل کیفیت|جابجایی و انتقال/.test(stationsSrc), false);
  assert.equal(/station\.description/.test(selectorSrc), false);
});

test('TerminalApp provides stage-aware Back button returning to previous step without browser history', () => {
  const terminalAppSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'TerminalApp.tsx'), 'utf8');
  const receivingSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'stations', 'ReceivingStation.tsx'), 'utf8');
  assert.match(terminalAppSrc, /→ بازگشت/);
  assert.match(terminalAppSrc, /onClick=\{handleStepBack\}/);
  assert.equal(/history\.back\(/.test(terminalAppSrc), false);
  assert.match(receivingSrc, /onRegisterStepBack/);
  assert.match(receivingSrc, /viewingDeliveryStep/);
});

test('ReceivingStation allows changing product/grade/size freely and SortingEntry filters terminal-only products', () => {
  const receivingSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'stations', 'ReceivingStation.tsx'), 'utf8');
  const productionSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'stations', 'ProductionStations.tsx'), 'utf8');
  const governanceSrc = fs.readFileSync(path.join(srcDir, 'web', 'screens', 'GovernanceAndSystemScreens.tsx'), 'utf8');
  assert.equal(/disabled=\{terminalMode && Boolean\(deliveryProduct\)/.test(receivingSrc), false);
  assert.match(receivingSrc, /onChange=\{\(e\) => handleProductChange\(e\.target\.value\)\}/);
  assert.match(receivingSrc, /خودکار \(ثبت خاک\)/);
  assert.match(productionSrc, /if \(b\.status !== 'RECEIVED' \|\| !b\.containerId \|\| b\.isTerminalOnly\) return false/);
  assert.match(governanceSrc, /فقط در ترمینال/);
});
