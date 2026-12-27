import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const productionStationsPath = path.join(rootDir, 'src', 'terminal', 'stations', 'ProductionStations.tsx');
const scannerInputPath = path.join(rootDir, 'src', 'shared', 'ScannerInput.tsx');
const helpersPath = path.join(rootDir, 'src', 'terminal', 'stations', 'sortingHelpers.ts');
const subflowsPath = path.join(rootDir, 'src', 'shared', 'ProductionSubflows.tsx');

test('SortingEntryStation removes manual input box and inline banner, uses global scanner listener, adds batch modal and mixed-grade toggle', () => {
  const src = fs.readFileSync(productionStationsPath, 'utf8');
  const entrySlice = src.slice(src.indexOf('export function SortingEntryStation()'), src.indexOf('/* ─── 03. خروج از سورتینگ ─── */'));
  assert.ok(entrySlice.length > 200);
  assert.equal(/افزودن سبد/.test(entrySlice), false, 'Manual add-basket button should be removed from SortingEntryStation');
  assert.equal(/<ScannerInput\b/.test(entrySlice), false, 'SortingEntryStation should not render ScannerInput text box or dev scan button');
  assert.equal(/<NoticeBanner\s+inline/.test(entrySlice), false, 'Inline instruction NoticeBanner should be removed from SortingEntryStation');
  assert.match(entrySlice, /window\.addEventListener\('keydown'/);
  assert.match(entrySlice, /در انتظار اسکن سخت‌افزاری/);
  assert.match(entrySlice, /افزودن بچ/);
  assert.match(entrySlice, /انتخاب همه/);
  assert.match(entrySlice, /ورودی درهم \/ میکس گرید/);
  assert.match(entrySlice, /api\.enterSorting\(/);
  assert.match(entrySlice, /COLD_ROOM_DIRTY/);
  assert.match(entrySlice, /COLD_ROOM_CLEAN/);
  assert.match(entrySlice, /openDeliveryIds/);
});

test('SortingExitStation keeps stats bar above batch selector, uses batch/baskets modals, removes ScannerInput/numpad/note, keeps QC and adds OTHER loss reason', () => {
  const src = fs.readFileSync(productionStationsPath, 'utf8');
  const exitHeader = src.slice(src.indexOf('/* ─── 03. خروج از سورتینگ ─── */'), src.indexOf('/* ─── 04. ورود به شست‌وشو ─── */'));
  assert.ok(exitHeader.length > 200);
  assert.equal(/weightNumpad/.test(exitHeader), false, 'Manual weightNumpad must be removed from SortingExitStation');
  assert.equal(/<ScannerInput\b/.test(exitHeader), false, 'SortingExitStation should not render ScannerInput text box or dev scan button');
  assert.equal(/یادداشت/.test(exitHeader), false, 'Note input must be removed from SortingExitStation');
  assert.match(exitHeader, /window\.addEventListener\('keydown'/);
  assert.match(exitHeader, /لیست سبدهای بچ/);
  assert.match(exitHeader, /انتخاب بچ ورودی/);
  assert.match(exitHeader, /\['QC',\s*'کنترل کیفیت'\]/);
  assert.match(exitHeader, /\['OTHER',\s*'سایر'\]/);
  assert.match(exitHeader, /SORTING_OUTPUT/);
  assert.match(exitHeader, /b\.zone !== 'SORTING'/);
  assert.match(exitHeader, /groupBasketsByBatch/);
  assert.match(exitHeader, /allocateParentContributions/);
  const statsIdx = exitHeader.indexOf('terminal-sorting-balance');
  const selectIdx = exitHeader.indexOf('بچ ورودی:');
  assert.ok(statsIdx > 0 && selectIdx > 0 && statsIdx < selectIdx, 'Stats bar must remain above batch selector');
});

test('ScannerInput supports showRestoreLast prop defaulting to true for Receiving compatibility', () => {
  const src = fs.readFileSync(scannerInputPath, 'utf8');
  assert.match(src, /showRestoreLast = true/);
  assert.match(src, /showRestoreLast && scanner\.canRestoreLast/);
});

test('decodeJwtClaims decodes UTF-8 Persian display names without mojibake', () => {
  const apiPath = path.join(rootDir, 'src', 'core', 'api.ts');
  const src = fs.readFileSync(apiPath, 'utf8');
  assert.match(src, /TextDecoder\('utf-8'\)/);
  const payload = { username: 'admin', name: 'اپراتور سورتینگ' };
  const b64url = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const base64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
  const binary = atob(base64 + pad);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const decoded = JSON.parse(new TextDecoder('utf-8').decode(bytes));
  assert.equal(decoded.name, 'اپراتور سورتینگ');
});

test('sortingHelpers.ts contains required pure helpers', () => {
  const src = fs.readFileSync(helpersPath, 'utf8');
  for (const name of [
    'isMixedGradeCode',
    'computeNetWeightKg',
    'groupBasketsByBatch',
    'validateSortingEntryAddition',
    'filterProductDimensions',
    'allocateParentContributions',
    'buildSortingEntryDraftKey',
    'readSortingEntryDraft',
    'writeSortingEntryDraft',
    'clearSortingEntryDraft',
    'pruneSortingEntryDraft',
  ]) {
    assert.match(src, new RegExp(`export function ${name}\\b`));
  }
});

test('SortingEntryStation persists draft, guards pruning with inventoryLoaded, shows row numbers, and removes session lock copy', () => {
  const src = fs.readFileSync(productionStationsPath, 'utf8');
  const entrySlice = src.slice(src.indexOf('export function SortingEntryStation()'), src.indexOf('/* ─── 03. خروج از سورتینگ ─── */'));
  assert.match(entrySlice, /readSortingEntryDraft\(/);
  assert.match(entrySlice, /writeSortingEntryDraft\(/);
  assert.match(entrySlice, /clearSortingEntryDraft\(/);
  assert.match(entrySlice, /pruneSortingEntryDraft\(/);
  assert.match(entrySlice, /inventoryLoaded/);
  assert.match(entrySlice, /rowNumber=\{index \+ 1\}/);
  assert.match(entrySlice, /ثبت ورود سبدها به سورتینگ/);
  assert.equal(/قفل نشست/.test(entrySlice), false, 'SortingEntryStation should not show session lock copy');

  const subflowsSrc = fs.readFileSync(subflowsPath, 'utf8');
  assert.match(subflowsSrc, /rowNumber\?: number/);
  assert.match(subflowsSrc, /data-row-number=\{rowNumber\}/);
  assert.match(subflowsSrc, /aria-label=\{`ردیف \$\{rowNumber\}`\}/);
});

test('sorting entry draft persistence helpers round-trip, update on delete, prune ineligible IDs, and clear', async () => {
  const {
    buildSortingEntryDraftKey,
    readSortingEntryDraft,
    writeSortingEntryDraft,
    clearSortingEntryDraft,
    pruneSortingEntryDraft,
    validateSortingEntryAddition,
  } = await import('../src/terminal/stations/sortingHelpers.ts');

  const map = new Map();
  const mockStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };

  const key = buildSortingEntryDraftKey({ site: 'LOCAL', userId: 'u1' });
  assert.equal(key, 'storemesh.sorting-entry.draft.v1:LOCAL:u1');
  assert.deepEqual(readSortingEntryDraft(key, mockStorage), {
    stagedIds: [],
    weightStates: {},
    capturedWeights: {},
    allowMixedGrades: false,
    lastScannedCode: '',
  });

  const draft = {
    stagedIds: ['b1', 'b2'],
    weightStates: { b1: 'PREVIOUS', b2: 'CAPTURED' },
    capturedWeights: { b2: { netWeightKg: 8.5, grossWeightKg: 10, measurementId: 'm-2' } },
    allowMixedGrades: true,
    lastScannedCode: 'C-000002',
  };
  writeSortingEntryDraft(key, draft, mockStorage);
  assert.deepEqual(readSortingEntryDraft(key, mockStorage), draft);

  // Deleting b2 removes it and its captured weight from the persisted draft.
  const pruned = pruneSortingEntryDraft(readSortingEntryDraft(key, mockStorage), new Set(['b1']));
  assert.deepEqual(pruned.stagedIds, ['b1']);
  assert.deepEqual(pruned.weightStates, { b1: 'PREVIOUS' });
  assert.deepEqual(pruned.capturedWeights, {});
  assert.equal(pruned.allowMixedGrades, true);
  writeSortingEntryDraft(key, pruned, mockStorage);
  assert.deepEqual(readSortingEntryDraft(key, mockStorage).stagedIds, ['b1']);

  clearSortingEntryDraft(key, mockStorage);
  assert.equal(mockStorage.getItem(key), null);

  // Validation wording no longer mentions session lock.
  const mismatch = validateSortingEntryAddition({
    candidate: { id: 'b3', product: 'Fruit', grade: 'A', containerCode: 'C-000003' },
    stagedItems: [{ id: 'b1', product: 'T', grade: 'A', containerCode: 'C-000001' }],
    allowMixedGrades: false,
  });
  assert.equal(mismatch.ok, false);
  assert.equal(/قفل/.test(mismatch.message), false);
});

test('scanner normalization maps Persian keyboard layout barcodes to ASCII', async () => {
  const { normalizeScannedCode, readScannerKeyChar } = await import('../src/core/scanner.ts');

  assert.equal(normalizeScannedCode('ژ-000001'), 'C-000001');
  assert.equal(normalizeScannedCode('ز-۰۰۰۰۰۲'), 'C-000002');
  assert.equal(normalizeScannedCode('  ژ-۰۱۲۳۴۵\u200c '), 'C-012345');
  assert.equal(normalizeScannedCode('بش-٠٩'), 'FA-09');

  assert.equal(readScannerKeyChar({ key: 'ژ', code: 'KeyC', shiftKey: true }), 'C');
  assert.equal(readScannerKeyChar({ key: '۰', code: 'Digit0' }), '0');
  assert.equal(readScannerKeyChar({ key: 'ژ' }), 'C');
  assert.equal(readScannerKeyChar({ key: 'Enter', code: 'Enter' }), '');
  assert.equal(readScannerKeyChar({ key: 'c', code: 'KeyC', ctrlKey: true }), '');

  const prod = fs.readFileSync(productionStationsPath, 'utf8');
  assert.match(prod, /normalizeScannedCode/);
  assert.match(prod, /readScannerKeyChar/);
});

test('auth.tsx completes stale same-device sessions on station switch and releases active session on logout', () => {
  const authPath = path.join(rootDir, 'src', 'core', 'auth.tsx');
  const src = fs.readFileSync(authPath, 'utf8');
  assert.match(src, /readStoredSessionId/);
  assert.match(src, /persistSessionId/);
  assert.match(src, /if \(desiredStation\)/);
  assert.match(src, /staleSameDeviceSessions/);
  assert.match(src, /s\.operatorId === operatorId/);
  assert.match(src, /s\.deviceId === resolvedDeviceId/);
  assert.match(src, /openDeliverySessionIds/);
  assert.match(src, /await api\.completeSession\(stale\.id\)/);
  assert.match(src, /const activeSessionId = sessionIdRef\.current/);
  assert.match(src, /claims\.deviceId, claims\.roles, claims\.sub, claims\.username, deviceId, persistSessionId, selectedRole/);
  const completeIdx = src.indexOf('/api/sessions/${encodeURIComponent(activeSessionId)}/complete');
  const fallbackIdx = src.indexOf("apiRequest<{ items?: any[] }>(apiBase, '/api/sessions', oldToken)");
  const revokeIdx = src.indexOf('/api/auth/sessions/${encodeURIComponent(jti)}/revoke');
  assert.ok(completeIdx > 0 && fallbackIdx > completeIdx && revokeIdx > fallbackIdx, 'Logout must complete operational session (with /api/sessions fallback) before revoking JWT');
});

test('scanner preserveCase protects SMB QR badge logins on Terminal and PDA while preserving uppercase basket normalization', async () => {
  const { normalizeScannedCode, readScannerKeyChar } = await import('../src/core/scanner.ts');

  assert.equal(normalizeScannedCode('ژ-۰۰۰۰۰۱'), 'C-000001');
  assert.equal(normalizeScannedCode('SMB-aBcDeF_123-xyz', { preserveCase: true }), 'SMB-aBcDeF_123-xyz');
  assert.equal(normalizeScannedCode('  ژش-۰۹\u200c ', { preserveCase: true }), 'Ca-09');
  assert.equal(readScannerKeyChar({ key: 'a', code: 'KeyA', shiftKey: false }, { preserveCase: true }), 'a');
  assert.equal(readScannerKeyChar({ key: 'A', code: 'KeyA', shiftKey: true }, { preserveCase: true }), 'A');
  assert.equal(readScannerKeyChar({ key: 'ش', code: 'KeyA', shiftKey: false }, { preserveCase: true }), 'a');
  assert.equal(readScannerKeyChar({ key: 'ژ', code: 'KeyC', shiftKey: true }, { preserveCase: true }), 'C');
  assert.equal(readScannerKeyChar({ key: 'a', code: 'KeyA', shiftKey: false }), 'A');

  const terminalLoginSrc = fs.readFileSync(path.join(rootDir, 'src', 'terminal', 'TerminalLogin.tsx'), 'utf8');
  assert.match(terminalLoginSrc, /useScannerField\('',\s*\{\s*preserveCase:\s*true\s*\}\)/);
  assert.match(terminalLoginSrc, /readScannerKeyChar\(event,\s*\{\s*preserveCase:\s*true\s*\}\)/);

  const pdaSrc = fs.readFileSync(path.join(rootDir, 'src', 'pda', 'PDAApp.tsx'), 'utf8');
  assert.match(pdaSrc, /useScannerField\('',\s*\{\s*preserveCase:\s*true\s*\}\)/);
});

test('SortingEntryStation tags capturedWeights with sessionId and SortingExitStation avoids 0.001 kg rounding trap', () => {
  const src = fs.readFileSync(productionStationsPath, 'utf8');
  const entrySlice = src.slice(src.indexOf('export function SortingEntryStation()'), src.indexOf('/* ─── 03. خروج از سورتینگ ─── */'));
  const exitSlice = src.slice(src.indexOf('/* ─── 03. خروج از سورتینگ ─── */'), src.indexOf('/* ─── 04. ورود به شست‌وشو ─── */'));

  assert.match(entrySlice, /ensureSession\(undefined,\s*'SORTING'\)/);
  assert.match(entrySlice, /sessionId:\s*\(m as \{ sessionId\?: string \}\)\.sessionId\s*\|\|\s*activeSessionId/);
  assert.match(entrySlice, /!cap\.sessionId\s*\|\|\s*cap\.sessionId\s*!==\s*sessionId/);
  assert.match(entrySlice, /hidden sm:grid sm:grid-cols-\[40px_1\.05fr_1\.15fr_1\.2fr_1\.1fr_auto\]/);

  assert.match(exitSlice, /ensureSession\(undefined,\s*'SORTING'\)/);
  assert.equal(/>\s*0\.001\b|<=\s*0\.001\b/.test(exitSlice), false, 'SortingExitStation must not use 0.001 kg tolerance mismatch');
  assert.match(exitSlice, /lossKg\s*>\s*0\s*&&\s*!lossReason/);

  const formatSrc = fs.readFileSync(path.join(rootDir, 'src', 'core', 'format.ts'), 'utf8');
  assert.match(formatSrc, /MEASUREMENT_SESSION_MISMATCH/);
  assert.match(formatSrc, /DELIVERY_ALREADY_MOVED/);
});

test('ModalDialog keeps onClose in a ref and does not steal focus on parent re-renders', () => {
  const uiPath = path.join(rootDir, 'src', 'shared', 'UIPrimitives.tsx');
  const src = fs.readFileSync(uiPath, 'utf8');
  const modalSlice = src.slice(src.indexOf('export function ModalDialog('), src.indexOf('if (!open) return null;'));
  assert.match(modalSlice, /const onCloseRef = useRef\(onClose\);/);
  assert.match(modalSlice, /onCloseRef\.current = onClose;/);
  assert.match(modalSlice, /onCloseRef\.current\(\);/);
  assert.match(modalSlice, /const rafId = requestAnimationFrame\(/);
  assert.match(modalSlice, /cancelAnimationFrame\(rafId\);/);
  assert.match(modalSlice, /!cardHostRef\.current\?\.contains\(document\.activeElement\)/);
  assert.equal(/\}\s*,\s*\[open,\s*onClose\]\);/.test(modalSlice), false, 'ModalDialog focus effect must not depend on onClose');
  assert.match(modalSlice, /\}\s*,\s*\[open\]\);/);
});
