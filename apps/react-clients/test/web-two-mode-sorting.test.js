import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');

test('webNav unlocks management screens up to Sorting Exit and locks post-sorting / out-of-scope routes', async () => {
  const {
    isSectionAllowed,
    isScreenAllowed,
    isWebTerminalStationAllowed,
    resolveInitialWebMode,
    WEB_TERMINAL_ALLOWED_STATIONS,
    WEB_TERMINAL_STATIONS,
  } = await import('../src/web/webNav.ts');

  for (const allowedSection of ['dashboard', 'receiving', 'inventory', 'production', 'trace', 'config']) {
    assert.equal(isSectionAllowed(allowedSection), true, `Expected section ${allowedSection} to be allowed`);
  }
  for (const lockedSection of ['quality', 'packaging', 'shipments']) {
    assert.equal(isSectionAllowed(lockedSection), false, `Expected section ${lockedSection} to stay locked`);
  }

  for (const allowedScreen of [
    'dashboard',
    'receiving',
    'inventory',
    'production',
    'trace',
    'master-data',
    'containers',
    'users',
    'system',
  ]) {
    assert.equal(isScreenAllowed(allowedScreen), true, `Expected screen ${allowedScreen} to be allowed`);
  }
  for (const lockedScreen of [
    'inventory-movement',
    'tasks',
    'quality',
    'packaging',
    'fresh-export',
    'shipments',
    'consumables',
    'printing',
    'overrides',
    'audit',
    'cloud',
    'config',
  ]) {
    assert.equal(isScreenAllowed(lockedScreen), false, `Expected screen ${lockedScreen} to stay locked`);
  }

  assert.equal(WEB_TERMINAL_STATIONS.length, 13);
  assert.deepEqual(WEB_TERMINAL_ALLOWED_STATIONS, ['receiving', 'sorting-entry', 'sorting-exit']);
  assert.equal(isWebTerminalStationAllowed('receiving'), true);
  assert.equal(isWebTerminalStationAllowed('sorting-entry'), true);
  assert.equal(isWebTerminalStationAllowed('sorting-exit'), true);
  assert.equal(isWebTerminalStationAllowed('wash-entry'), false);
  assert.equal(isWebTerminalStationAllowed('shipping'), false);

  assert.equal(resolveInitialWebMode('', ''), 'management');
  assert.equal(resolveInitialWebMode('?mode=terminal', 'management'), 'terminal');
  assert.equal(resolveInitialWebMode('?mode=management', 'terminal'), 'management');
  assert.equal(resolveInitialWebMode('', 'terminal'), 'terminal');
  assert.equal(resolveInitialWebMode('?mode=invalid', ''), 'management');
});

test('scale host helpers normalize network scale hostnames and build port 8765 URLs', async () => {
  const { normalizeScaleHost, buildScaleDeviceUrl } = await import('../src/core/scaleHost.ts');

  assert.equal(normalizeScaleHost(''), '');
  assert.equal(normalizeScaleHost('  192.168.1.50  '), '192.168.1.50');
  assert.equal(normalizeScaleHost('http://192.168.1.50:8765/weight'), '192.168.1.50');
  assert.equal(normalizeScaleHost('https://scale-pi.local/'), 'scale-pi.local');
  assert.equal(normalizeScaleHost('192.168.1.50:9000'), '192.168.1.50:9000');

  assert.equal(buildScaleDeviceUrl('', '/weight'), '');
  assert.equal(buildScaleDeviceUrl('192.168.1.50', '/weight'), 'http://192.168.1.50:8765/weight');
  assert.equal(buildScaleDeviceUrl('192.168.1.50:9000', '/tare'), 'http://192.168.1.50:9000/tare');
});

test('WebApp provides separate selectable Management and Terminal modes without creating a Hub', () => {
  const webAppSrc = fs.readFileSync(path.join(srcDir, 'web', 'WebApp.tsx'), 'utf8');
  assert.match(webAppSrc, /aria-label="انتخاب حالت وب"/);
  assert.match(webAppSrc, /پنل مدیریتی/);
  assert.match(webAppSrc, /حالت ترمینال/);
  assert.match(webAppSrc, /aria-pressed=\{webMode === 'management'\}/);
  assert.match(webAppSrc, /aria-pressed=\{webMode === 'terminal'\}/);
  assert.match(webAppSrc, /<WebTerminalWorkspace/);
  assert.equal(fs.existsSync(path.join(rootDir, 'hub.html')), false);
  assert.equal(fs.existsSync(path.join(srcDir, 'hub')), false);
});

test('WebTerminalMode synchronizes station sessions, scale capture, recent deliveries, and step-back up to Sorting Exit', () => {
  const src = fs.readFileSync(path.join(srcDir, 'web', 'WebTerminalMode.tsx'), 'utf8');
  assert.match(src, /setActiveStation\(stationCode\)/);
  assert.match(src, /setScaleStation\(stationCode\)/);
  assert.match(src, /SORTING_ENTRY/);
  assert.match(src, /SORTING_OUTPUT/);
  assert.match(src, /showNetworkHostConfig/);
  assert.match(src, /<WebTerminalStationHost/);
  assert.match(src, /onRegisterStepBack=\{registerStepBack\}/);
  assert.match(src, /تحویل‌های اخیر/);
  assert.match(src, /api\.deliveries\(\)/);
});

test('WebProductionScreen locks post-sorting tabs and ScaleConsole preserves sample weight inputs alongside network scale config', () => {
  const opsSrc = fs.readFileSync(path.join(srcDir, 'web', 'screens', 'OperationsScreens.tsx'), 'utf8');
  assert.match(opsSrc, /export const WEB_PRODUCTION_ALLOWED_TABS/);
  assert.match(opsSrc, /'overview',\s*'sorting-entry',\s*'sorting-exit',\s*'results'/);
  assert.match(opsSrc, /export function WebTerminalStationHost/);
  assert.match(opsSrc, /setActiveStation\(stationCode\)/);
  assert.match(opsSrc, /setScaleStation\(stationCode\)/);

  const scaleConsoleSrc = fs.readFileSync(path.join(srcDir, 'shared', 'ScaleConsole.tsx'), 'utf8');
  assert.match(scaleConsoleSrc, /const allowLocalTestInput = !hardwareConnected;/);
  assert.match(scaleConsoleSrc, /\[5, 12\.5, 22\.5\]/);
  assert.match(scaleConsoleSrc, /showNetworkHostConfig/);
  assert.match(scaleConsoleSrc, /آدرس شبکه باسکول:/);
});

test('Bug report fixes: Sender hides unconfigured products, Receiving uses lazy reopen, enforces product dimensions, filters cold rooms, and blocks over-expected volume increase', () => {
  const senderSrc = fs.readFileSync(path.join(srcDir, 'sender', 'SenderApp.tsx'), 'utf8');
  assert.match(senderSrc, /configuredProducts\s*=\s*\(data\.products \?\? \[\]\)\.filter/);
  assert.match(senderSrc, /forProduct\(nextGrades, p\.code\)\.length > 0 && forProduct\(nextSizes, p\.code\)\.length > 0/);

  const recSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'stations', 'ReceivingStation.tsx'), 'utf8');
  assert.match(recSrc, /const \[pendingEditDeliveryId, setPendingEditDeliveryId\] = useState/);
  assert.match(recSrc, /const ensureMutableDeliveryId = useCallback/);
  assert.match(recSrc, /productGradesForSelection/);
  assert.match(recSrc, /coldRoomZones/);
  assert.equal(/ثبت مازاد وزن/.test(recSrc), false, 'Receiving must not expose over-expected volume increase button');
});
