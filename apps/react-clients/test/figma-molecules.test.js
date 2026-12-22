import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');

test('BrandMark exports TsMark and all 13 station-icons + warehouse-scene.svg exist', () => {
  const brandSrc = fs.readFileSync(path.join(srcDir, 'shared', 'BrandMark.tsx'), 'utf8');
  assert.match(brandSrc, /export function TsMark/);
  assert.equal(fs.existsSync(path.join(srcDir, 'terminal', 'warehouse-scene.svg')), true);

  const expectedIcons = [
    'receiving.png',
    'sorting-entry.png',
    'sorting-exit.png',
    'wash-entry.png',
    'wash-exit.png',
    'slice.png',
    'freeze-output.png',
    'dryer-output.png',
    'freeze-dry-entry.png',
    'freeze-dry-output.png',
    'packaging.png',
    'fresh-export.png',
    'shipping.png',
  ];
  for (const icon of expectedIcons) {
    assert.equal(
      fs.existsSync(path.join(srcDir, 'terminal', 'station-icons', icon)),
      true,
      `Missing station icon ${icon}`,
    );
  }
});

test('QR helper uses qrcode-generator and QrCode.tsx exports cards, modals, and print portals', () => {
  const qrSrc = fs.readFileSync(path.join(srcDir, 'shared', 'QrCode.tsx'), 'utf8');
  const qrHelperSrc = fs.readFileSync(path.join(srcDir, 'core', 'qr.ts'), 'utf8');
  assert.match(qrHelperSrc, /from 'qrcode-generator'/);
  assert.match(qrSrc, /export function QrCodeImage/);
  assert.match(qrSrc, /export function OperatorQrCard/);
  assert.match(qrSrc, /export function OperatorQrPrintPortal/);
  assert.match(qrSrc, /export function SingleUseQrPrintPortal/);
  assert.match(qrSrc, /export function ContainerQrModal/);
  assert.match(qrSrc, /id="user-qr-print"/);
  assert.match(qrSrc, /id="single-use-print"/);
});

test('TerminalLogin displays TStock branding and passwordless badge auth', () => {
  const loginSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'TerminalLogin.tsx'), 'utf8');
  assert.match(loginSrc, /TStock/);
  assert.match(loginSrc, /ULTRUFFLE WAREHOUSE/);
  assert.match(loginSrc, /warehouse-scene\.svg/);
  assert.match(loginSrc, /loginTerminal\(/);
  assert.equal(/pin\.trim\(\)/.test(loginSrc), false);
  assert.equal(/authenticatePrototypeTerminal/.test(loginSrc), false);
});

test('StationSelector renders 13 station icons + Recent Deliveries with no TEST_ONLY lock', () => {
  const selectorSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'StationSelector.tsx'), 'utf8');
  assert.match(selectorSrc, /تحویل‌های اخیر/);
  assert.match(selectorSrc, /STATION_ICONS\[station\.id\]/);
  assert.equal(/TEST_ONLY_STATIONS/.test(selectorSrc), false);
  assert.equal(/station\.description/.test(selectorSrc), false);
});

test('RecentDeliveriesPanel fetches real api.deliveries() without localStorage mocks', () => {
  const recentSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'RecentDeliveriesPanel.tsx'), 'utf8');
  assert.match(recentSrc, /api\.deliveries\(\)/);
  assert.equal(/localStorage/.test(recentSrc), false);
});

test('TerminalTouchShell exports TerminalAutoFit, cycleTerminalSelect, and RaspberryTerminalStyles', () => {
  const touchSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'TerminalTouchShell.tsx'), 'utf8');
  assert.match(touchSrc, /export function cycleTerminalSelect/);
  assert.match(touchSrc, /export function RaspberryTerminalStyles/);
  assert.match(touchSrc, /export function TerminalAutoFit/);
});

test('WebApp and index.css include responsive drawer classes and print-color-adjust portals', () => {
  const webAppSrc = fs.readFileSync(path.join(srcDir, 'web', 'WebApp.tsx'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(srcDir, 'styles', 'index.css'), 'utf8');
  assert.match(webAppSrc, /web-sidebar/);
  assert.match(webAppSrc, /web-menu-btn/);
  assert.match(webAppSrc, /web-backdrop/);
  assert.match(cssSrc, /@media \(max-width:\s*820px\)/);
  assert.match(cssSrc, /#user-qr-print/);
  assert.match(cssSrc, /#single-use-print/);
  assert.match(cssSrc, /print-color-adjust:\s*exact/);
});

test('InventoryComponents exports InventoryKindBadge, InventoryBatchRow, InventoryBatchDetails, and computeAgingDays', () => {
  const invSrc = fs.readFileSync(path.join(srcDir, 'shared', 'InventoryComponents.tsx'), 'utf8');
  assert.match(invSrc, /export function computeAgingDays/);
  assert.match(invSrc, /export function InventoryKindBadge/);
  assert.match(invSrc, /export function InventoryBatchRow/);
  assert.match(invSrc, /export function InventoryBatchDetails/);
});

test('Station-scoped sessions and 800x400 compact terminal layout rules are wired', () => {
  const authSrc = fs.readFileSync(path.join(srcDir, 'core', 'auth.tsx'), 'utf8');
  const scaleSrc = fs.readFileSync(path.join(srcDir, 'shared', 'ScaleConsole.tsx'), 'utf8');
  const touchSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'TerminalTouchShell.tsx'), 'utf8');
  const receivingSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'stations', 'ReceivingStation.tsx'), 'utf8');

  assert.match(authSrc, /setActiveStation/);
  assert.match(authSrc, /station:\s*resolvedStation/);
  assert.match(authSrc, /selectedRole:\s*desiredRole/);
  assert.match(scaleSrc, /terminal-shared-scale-grid/);
  assert.equal(/md:grid-cols-\[/.test(scaleSrc), false);
  assert.match(touchSrc, /transform-origin:\s*top right/);
  assert.match(touchSrc, /\.terminal-shared-scale button,\s*\.terminal-shared-scale input,\s*\.terminal-shared-scale select\s*\{\s*min-height:\s*0\s*!important/);
  assert.match(receivingSrc, /ensureSession\(undefined,\s*'RECEIVING'\)/);
});

test('Universal viewport-adaptive terminal tokens, auto-fit ModalDialog, and Single-Use QR creation/printing are wired', () => {
  const touchSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'TerminalTouchShell.tsx'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(srcDir, 'shared', 'UIPrimitives.tsx'), 'utf8');
  const receivingSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'stations', 'ReceivingStation.tsx'), 'utf8');
  const selectorSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'StationSelector.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(srcDir, 'terminal', 'TerminalApp.tsx'), 'utf8');

  assert.match(touchSrc, /--term-header-h:\s*clamp\(/);
  assert.match(touchSrc, /--term-control-h:\s*clamp\(/);
  assert.equal(/window\.innerWidth\s*<=\s*1024\s*&&\s*window\.innerHeight\s*<=\s*620/.test(touchSrc), false);
  assert.match(uiSrc, /createPortal/);
  assert.match(uiSrc, /ResizeObserver/);
  assert.match(receivingSrc, /QrCodeImage value=\{createdSingleUse\.code\}/);
  assert.match(selectorSrc, /sm:auto-rows-fr/);
  assert.match(appSrc, /h-\[100dvh\]/);
});
