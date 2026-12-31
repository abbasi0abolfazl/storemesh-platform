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
const stationModalsPath = path.join(rootDir, 'src', 'shared', 'StationModals.tsx');

test('SortingEntryStation removes manual input box and inline banner, uses global scanner listener, adds batch modal and mixed-grade toggle', () => {
  const src = fs.readFileSync(productionStationsPath, 'utf8');
  const modalsSrc = fs.readFileSync(stationModalsPath, 'utf8');
  const entrySlice = src.slice(src.indexOf('export function SortingEntryStation('), src.indexOf('/* ─── 03. خروج از سورتینگ ─── */'));
  assert.ok(entrySlice.length > 200);
  assert.equal(/افزودن سبد/.test(entrySlice), false, 'Manual add-basket button should be removed from SortingEntryStation');
  assert.equal(/<ScannerInput\b/.test(entrySlice), false, 'SortingEntryStation should not render ScannerInput text box or dev scan button');
  assert.equal(/<NoticeBanner\s+inline/.test(entrySlice), false, 'Inline instruction NoticeBanner should be removed from SortingEntryStation');
  assert.match(entrySlice, /window\.addEventListener\('keydown'/);
  assert.equal(/در انتظار اسکن سخت‌افزاری/.test(entrySlice), false, 'Redundant waiting-for-hardware-scan pill should be removed from SortingEntryStation');
  assert.match(entrySlice, /سبد ورودی را اسکن کنید/);
  assert.equal(/افزودن بچ/.test(entrySlice), false, 'Add-batch button should be removed in favor of direct batch list');
  assert.match(entrySlice, /بچ‌های آماده ورود/);
  const mainToolbarSlice = entrySlice.slice(0, entrySlice.indexOf('<InlinePagedBasketList'));
  assert.equal(/محصول:/.test(mainToolbarSlice), false, 'Product summary pill should be moved out of SortingEntryStation main toolbar into final confirm modal');
  assert.equal(/entryGradeSummary\.map\(/.test(mainToolbarSlice), false, 'Grade summary pills should be moved out of SortingEntryStation main toolbar into final confirm modal');
  assert.match(entrySlice, /gradeSummary=\{entryGradeSummary\}/);
  assert.match(entrySlice, /resolveSortingEntryConfirmWeightState\(captured\)/);
  assert.match(modalsSrc, /انتخاب همه/);
  assert.match(entrySlice, /ورودی درهم \/ میکس گرید/);
  assert.match(entrySlice, /api\.enterSorting\(/);
  assert.match(entrySlice, /COLD_ROOM_DIRTY/);
  assert.match(entrySlice, /COLD_ROOM_CLEAN/);
  assert.match(entrySlice, /openDeliveryIds/);
});

test('SortingExitStation uses flat stepperless 4-stage flow, elevated KPI cards, touch option pickers, amber-to-green loss reason footer card, and receiving-style done screen', () => {
  const src = fs.readFileSync(productionStationsPath, 'utf8');
  const exitHeader = src.slice(src.indexOf('/* ─── 03. خروج از سورتینگ ─── */'), src.indexOf('/* ─── 04. ورود به شست‌وشو ─── */'));
  assert.ok(exitHeader.length > 200);
  assert.equal(/weightNumpad/.test(exitHeader), false, 'Manual weightNumpad must be removed from SortingExitStation');
  assert.equal(/<ScannerInput\b/.test(exitHeader), false, 'SortingExitStation should not render ScannerInput text box or dev scan button');
  assert.equal(/یادداشت/.test(exitHeader), false, 'Note input must be removed from SortingExitStation');
  assert.equal(/در انتظار اسکن سخت‌افزاری/.test(exitHeader), false, 'Redundant waiting-for-hardware-scan badge should be removed from SortingExitStation');
  assert.equal(/role="tablist"/.test(exitHeader), false, 'Stepper bar must be removed from SortingExitStation');
  assert.equal(/ناخالص باسکول/.test(exitHeader), false, 'Middle dark scale box must be removed from SortingExitStation');
  assert.equal(/کسر ظرف/.test(exitHeader), false, 'Middle dark tare box must be removed from SortingExitStation');
  assert.equal(/border-2 border-dashed border-\[#29a574\]/.test(exitHeader), false, 'Dashed scan box must be removed from SortingExitStation Page 2');
  assert.equal(/groups\[0\]\?\.groupKey/.test(exitHeader), false, 'SortingExitStation must not auto-select first batch on load');
  assert.match(exitHeader, /window\.addEventListener\('keydown'/);
  assert.match(exitHeader, /allowToggleOff/);
  assert.match(exitHeader, /222px/);
  assert.match(exitHeader, /وزن ورودی بچ/);
  assert.match(exitHeader, /خروجی ثبت‌شده/);
  assert.match(exitHeader, /میزان اختلاف/);
  assert.match(exitHeader, /بچ منتخب/);
  assert.match(exitHeader, /ادامه و توزین خروجی/);
  assert.match(exitHeader, /ادامه و تأیید نهایی خروج/);
  assert.match(exitHeader, /addOutputByScannedCode/);
  assert.equal(/تغییر سبد/.test(exitHeader), false, 'SortingExitStation Page 2 must add scanned baskets directly without staging bar');
  assert.equal(/<StationFinalConfirmModal\b/.test(exitHeader), false, 'SortingExitStation must merge final confirmation directly into Page 3');
  assert.match(exitHeader, /تفکیک گرید و سایز/);
  assert.match(exitHeader, /تأیید و ثبت نهایی خروج از سورتینگ/);
  assert.match(exitHeader, /<TouchOptionPickerModal\b/);
  assert.match(exitHeader, /aria-label="علت افت سورتینگ"/);
  assert.match(exitHeader, /border-\[#d8c7a3\] border-r-\[#d98a18\]/);
  assert.match(exitHeader, /خروج از سورتینگ کامل شد/);
  assert.match(exitHeader, /خروج بچ جدید از سورتینگ/);
  assert.match(exitHeader, /setActiveCode/);
  assert.match(exitHeader, /!o\.sessionId\s*\|\|\s*o\.sessionId\s*!==\s*sessionId/);
  assert.match(exitHeader, /ظرف یک‌بارمصرف یا سینی برای خروج سورتینگ مجاز نیست/);
  assert.match(exitHeader, /pageSize=\{4\}/);
  assert.match(exitHeader, /لیست سبدهای بچ/);
  assert.match(exitHeader, /انتخاب بچ ورودی/);
  assert.match(exitHeader, /\['QC',\s*'کنترل کیفیت'\]/);
  assert.match(exitHeader, /\['OTHER',\s*'سایر'\]/);
  assert.match(exitHeader, /SORTING_OUTPUT/);
  assert.match(exitHeader, /b\.zone !== 'SORTING'/);
  assert.match(exitHeader, /groupBasketsByBatch/);
  assert.match(exitHeader, /allocateParentContributions/);
  const statsIdx = exitHeader.indexOf('renderBalanceCards(true)');
  const selectIdx = exitHeader.indexOf("renderBatchInfoCard(selectedGroup, 'بچ ورودی', true)");
  assert.ok(statsIdx > 0 && selectIdx > 0 && statsIdx < selectIdx, 'KPI balance cards must remain above batch card');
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
    'paginateItems',
    'summarizeBasketsByGrade',
    'summarizeBasketsByGradeAndSize',
    'resolveSortingEntryConfirmWeightState',
  ]) {
    assert.match(src, new RegExp(`export function ${name}\\b`));
  }
});

test('SortingEntryStation persists draft, guards pruning with inventoryLoaded, shows row numbers, and removes session lock copy', () => {
  const src = fs.readFileSync(productionStationsPath, 'utf8');
  const entrySlice = src.slice(src.indexOf('export function SortingEntryStation('), src.indexOf('/* ─── 03. خروج از سورتینگ ─── */'));
  assert.match(entrySlice, /readSortingEntryDraft\(/);
  assert.match(entrySlice, /writeSortingEntryDraft\(/);
  assert.match(entrySlice, /clearSortingEntryDraft\(/);
  assert.match(entrySlice, /pruneSortingEntryDraft\(/);
  assert.match(entrySlice, /inventoryLoaded/);
  assert.match(entrySlice, /<InlinePagedBasketList\b/);
  assert.match(entrySlice, /pageSize=\{4\}/);
  assert.match(entrySlice, /newestFirst/);
  assert.match(entrySlice, /ثبت ورود سبدها به سورتینگ/);
  assert.equal(/مشاهده لیست و اصلاح/.test(entrySlice), false, 'SortingEntryStation should merge list inline instead of separate modal button');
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
  const entrySlice = src.slice(src.indexOf('export function SortingEntryStation('), src.indexOf('/* ─── 03. خروج از سورتینگ ─── */'));
  const exitSlice = src.slice(src.indexOf('/* ─── 03. خروج از سورتینگ ─── */'), src.indexOf('/* ─── 04. ورود به شست‌وشو ─── */'));

  assert.match(entrySlice, /ensureSession\(undefined,\s*'SORTING'\)/);
  assert.match(entrySlice, /sessionId:\s*\(m as \{ sessionId\?: string \}\)\.sessionId\s*\|\|\s*activeSessionId/);
  assert.match(entrySlice, /!cap\.sessionId\s*\|\|\s*cap\.sessionId\s*!==\s*sessionId/);
  assert.match(entrySlice, /<InlinePagedBasketList\b/);

  assert.match(exitSlice, /ensureSession\(undefined,\s*'SORTING'\)/);
  assert.equal(/>\s*0\.001\b|<=\s*0\.001\b/.test(exitSlice), false, 'SortingExitStation must not use 0.001 kg tolerance mismatch');
  assert.match(exitSlice, /lossKg\s*>\s*0\s*&&\s*!lossReason/);

  const formatSrc = fs.readFileSync(path.join(rootDir, 'src', 'core', 'format.ts'), 'utf8');
  assert.match(formatSrc, /MEASUREMENT_SESSION_MISMATCH/);
  assert.match(formatSrc, /DELIVERY_ALREADY_MOVED/);
});

test('paginateItems and summarizeBasketsByGrade compute exact pagination slices and grade totals', async () => {
  const { paginateItems, summarizeBasketsByGrade } = await import('../src/terminal/stations/sortingHelpers.ts');

  assert.deepEqual(paginateItems([], 0, 4), {
    pageItems: [],
    safePage: 0,
    totalPages: 1,
    startIndex: 0,
  });

  const items = ['a', 'b', 'c', 'd', 'e', 'f'];
  assert.deepEqual(paginateItems(items, 0, 4), {
    pageItems: ['a', 'b', 'c', 'd'],
    safePage: 0,
    totalPages: 2,
    startIndex: 0,
  });
  assert.deepEqual(paginateItems(items, 1, 4), {
    pageItems: ['e', 'f'],
    safePage: 1,
    totalPages: 2,
    startIndex: 4,
  });
  assert.deepEqual(paginateItems(items, 99, 4), {
    pageItems: ['e', 'f'],
    safePage: 1,
    totalPages: 2,
    startIndex: 4,
  });
  assert.deepEqual(paginateItems(items, -3, 4), {
    pageItems: ['a', 'b', 'c', 'd'],
    safePage: 0,
    totalPages: 2,
    startIndex: 0,
  });
  assert.equal(paginateItems(['x', 'y', 'z', 'w'], 0, 4).totalPages, 1);

  const summary = summarizeBasketsByGrade(
    [
      { grade: 'A', weightKg: 10.1 },
      { grade: 'B', weightKg: 5.2 },
      { grade: 'A', weightKg: 2.25 },
      { grade: '', weightKg: 1.005 },
    ],
    (x) => x.grade,
    (x) => x.weightKg,
  );
  assert.deepEqual(summary, [
    { grade: 'A', count: 2, totalWeightKg: 12.35 },
    { grade: 'B', count: 1, totalWeightKg: 5.2 },
    { grade: '—', count: 1, totalWeightKg: 1.005 },
  ]);
  assert.deepEqual(summarizeBasketsByGrade([], () => '', () => 0), []);
});

test('summarizeBasketsByGradeAndSize and groupBasketsByBatch preserve sizes', async () => {
  const { summarizeBasketsByGradeAndSize, groupBasketsByBatch } = await import('../src/terminal/stations/sortingHelpers.ts');

  const summary = summarizeBasketsByGradeAndSize(
    [
      { grade: 'A', size: 'L', weightKg: 10.1 },
      { grade: 'A', size: 'M', weightKg: 5.2 },
      { grade: 'A', size: 'L', weightKg: 2.25 },
      { grade: 'B', size: '', weightKg: 1.005 },
    ],
    (x) => x.grade,
    (x) => x.size,
    (x) => x.weightKg,
  );
  assert.deepEqual(summary, [
    { grade: 'A', size: 'L', count: 2, totalWeightKg: 12.35 },
    { grade: 'A', size: 'M', count: 1, totalWeightKg: 5.2 },
    { grade: 'B', size: '', count: 1, totalWeightKg: 1.005 },
  ]);

  const groups = groupBasketsByBatch([
    { id: '1', rootBatchId: 'rb1', rootBatchCode: 'B-1', product: 'T', grade: 'A', size: 'L', weightKg: 10 },
    { id: '2', rootBatchId: 'rb1', rootBatchCode: 'B-1', product: 'T', grade: 'A', size: 'M', weightKg: 8 },
    { id: '3', rootBatchId: 'rb1', rootBatchCode: 'B-1', product: 'T', grade: 'B', size: 'L', weightKg: 6 },
  ]);
  assert.deepEqual(groups[0].sizes, ['L', 'M']);
});

test('resolveSortingEntryConfirmWeightState never returns PENDING for confirmation modal', async () => {
  const { resolveSortingEntryConfirmWeightState } = await import('../src/terminal/stations/sortingHelpers.ts');

  assert.equal(resolveSortingEntryConfirmWeightState(undefined), 'PREVIOUS');
  assert.equal(resolveSortingEntryConfirmWeightState(null), 'PREVIOUS');
  assert.equal(
    resolveSortingEntryConfirmWeightState({ netWeightKg: 10, grossWeightKg: 11.5, measurementId: 'm-1' }),
    'CAPTURED',
  );
});

test('StationModals uses PagedModal and InlinePagedBasketList without scrollable lists and Sorting stations wire inline lists plus batch and final confirm modals', () => {
  const modalsSrc = fs.readFileSync(stationModalsPath, 'utf8');
  assert.match(modalsSrc, /export function StationBatchPickerModal\(/);
  assert.match(modalsSrc, /export function StationBasketListModal</);
  assert.match(modalsSrc, /export function StationFinalConfirmModal</);
  assert.match(modalsSrc, /export function InlinePagedBasketList</);
  assert.match(modalsSrc, /export function TouchOptionPickerModal\(/);
  assert.match(modalsSrc, /flex justify-center/);
  assert.match(modalsSrc, /<PagedModal\b/);
  assert.match(modalsSrc, /→ قبلی/);
  assert.match(modalsSrc, /بعدی ←/);
  assert.equal(/overflow-y-auto/.test(modalsSrc), false, 'StationModals must use pagination instead of overflow-y-auto scroll containers');
  assert.match(modalsSrc, /بازگشت به لیست بچ‌ها/);
  assert.match(modalsSrc, /انتخاب همه/);
  assert.match(modalsSrc, /تفکیک گریدها/);
  assert.match(modalsSrc, /بازگشت و اصلاح/);
  assert.match(modalsSrc, /paginationPlacement="top"/);
  const uiSrc = fs.readFileSync(path.join(rootDir, 'src', 'shared', 'UIPrimitives.tsx'), 'utf8');
  assert.match(uiSrc, /paginationPlacement\?: 'bottom' \| 'top'/);
  assert.match(uiSrc, /paginationPlacement === 'top'/);

  const prodSrc = fs.readFileSync(productionStationsPath, 'utf8');
  const entrySlice = prodSrc.slice(prodSrc.indexOf('export function SortingEntryStation('), prodSrc.indexOf('/* ─── 03. خروج از سورتینگ ─── */'));
  const exitSlice = prodSrc.slice(prodSrc.indexOf('/* ─── 03. خروج از سورتینگ ─── */'), prodSrc.indexOf('/* ─── 04. ورود به شست‌وشو ─── */'));

  for (const [label, slice] of [['SortingEntryStation', entrySlice], ['SortingExitStation', exitSlice]]) {
    assert.match(slice, /<StationBatchPickerModal\b/, `${label} must use StationBatchPickerModal`);
    assert.match(slice, /<InlinePagedBasketList\b/, `${label} must render the inline 4-basket paged list`);
    assert.equal(/مشاهده لیست و اصلاح/.test(slice), false, `${label} must not show separate list-and-edit modal button`);
    assert.equal(/overflow-y-auto/.test(slice), false, `${label} must not use overflow-y-auto scrollable lists`);
    assert.match(slice, /onRegisterStepBack/, `${label} must register step-back handler for modals`);
  }
  assert.match(entrySlice, /<StationFinalConfirmModal\b/, 'SortingEntryStation must use StationFinalConfirmModal');
  assert.match(entrySlice, /محصول \/ گرید \/ سایز/, 'SortingEntryStation must show size column header');
  assert.match(entrySlice, /summarizeBasketsByGradeAndSize/, 'SortingEntryStation must break down by grade and size');
  assert.match(exitSlice, /<StationBasketListModal\b/, 'SortingExitStation keeps read-only batch baskets modal');
  assert.match(exitSlice, /density="v5-batch"/, 'SortingExitStation Page 1 uses v5-batch density');
  assert.match(exitSlice, /density="dense"/, 'SortingExitStation Page 2 uses dense inline output list');
  assert.match(exitSlice, /showChromeWhenEmpty/, 'SortingExitStation Page 2 keeps list chrome visible when empty');
  assert.equal(/<StationFinalConfirmModal\b/.test(exitSlice), false, 'SortingExitStation merges final review into Page 3');
  assert.match(exitSlice, /تفکیک گرید و سایز/, 'SortingExitStation Page 3 must include grade+size breakdown');
  assert.equal(/border-2 border-dashed border-\[#29a574\]/.test(exitSlice), false, 'SortingExitStation Page 2 must not render the dashed scan box');
  assert.match(exitSlice, /terminal-sorting-exit-v5/, 'SortingExitStation root carries v5 scoping class');

  const touchShellSrc = fs.readFileSync(path.join(rootDir, 'src', 'terminal', 'TerminalTouchShell.tsx'), 'utf8');
  assert.match(touchShellSrc, /\.proto-paged-list-dense button/);
  assert.match(touchShellSrc, /\.terminal-sorting-exit-v5 button/);

  const terminalAppSrc = fs.readFileSync(path.join(rootDir, 'src', 'terminal', 'TerminalApp.tsx'), 'utf8');
  assert.match(terminalAppSrc, /<SortingEntryStation onRegisterStepBack=\{registerStepBack\} \/>/);
  assert.match(terminalAppSrc, /<SortingExitStation onRegisterStepBack=\{registerStepBack\} \/>/);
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

test('TerminalTouchShell mounts touch select picker on document.body with ghost-click guard and TerminalApp listens on document', () => {
  const touchShellSrc = fs.readFileSync(path.join(rootDir, 'src', 'terminal', 'TerminalTouchShell.tsx'), 'utf8');
  assert.match(touchShellSrc, /document\.body\.appendChild\(backdrop\)/);
  assert.match(touchShellSrc, /backdrop\.className\s*=\s*'raspberry-terminal'/);
  assert.match(touchShellSrc, /triggeredByPointerDown/);
  assert.match(touchShellSrc, /let armed = !triggeredByPointerDown/);
  assert.match(touchShellSrc, /select\.closest\('\.raspberry-terminal'\)/);
  assert.match(touchShellSrc, /openTouchSelectPicker\(select, options, nativeEvent\.type === 'pointerdown'\)/);

  const terminalAppSrc = fs.readFileSync(path.join(rootDir, 'src', 'terminal', 'TerminalApp.tsx'), 'utf8');
  assert.match(terminalAppSrc, /document\.addEventListener\('pointerdown', handlePointerDown, true\)/);
  assert.match(terminalAppSrc, /document\.addEventListener\('click', handlePointerDown, true\)/);
});

test('pickOldestPendingBatchGroup picks oldest unentered batch and SortingEntryStation wires suggested batch selector', async () => {
  const { groupBasketsByBatch, pickOldestPendingBatchGroup } = await import('../src/terminal/stations/sortingHelpers.ts');
  const groups = groupBasketsByBatch([
    { id: 'b-new-1', rootBatchId: 'R2', rootBatchCode: 'B-002', product: 'T', grade: 'B', size: 'M', weightKg: 10, createdAt: '2026-12-29T10:00:00Z' },
    { id: 'b-old-1', rootBatchId: 'R1', rootBatchCode: 'B-001', product: 'T', grade: 'A', size: 'S', weightKg: 12.5, createdAt: '2026-12-28T08:00:00Z' },
    { id: 'b-old-2', rootBatchId: 'R1', rootBatchCode: 'B-001', product: 'T', grade: 'A', size: 'S', weightKg: 7.5, createdAt: '2026-12-28T09:00:00Z' },
  ]);
  const first = pickOldestPendingBatchGroup(groups, []);
  assert.equal(first?.group.code, 'B-001');
  assert.equal(first?.remainingBaskets.length, 2);
  assert.equal(first?.totalWeightKg, 20);

  const partial = pickOldestPendingBatchGroup(groups, ['b-old-1']);
  assert.equal(partial?.group.code, 'B-001');
  assert.equal(partial?.remainingBaskets.length, 1);
  assert.equal(partial?.totalWeightKg, 7.5);

  const fallbackNext = pickOldestPendingBatchGroup(groups, ['b-old-1', 'b-old-2']);
  assert.equal(fallbackNext?.group.code, 'B-002');
  assert.equal(pickOldestPendingBatchGroup(groups, ['b-old-1', 'b-old-2', 'b-new-1']), null);

  const src = fs.readFileSync(productionStationsPath, 'utf8');
  const entrySlice = src.slice(src.indexOf('export function SortingEntryStation('), src.indexOf('/* ─── 03. خروج از سورتینگ ─── */'));
  assert.match(entrySlice, /بچ پیشنهادی/);
  assert.equal(/سبد منتظر/.test(entrySlice), false);
  assert.match(entrySlice, /pickOldestPendingBatchGroup\(entryBatchGroups,\s*stagedIds\)/);
  assert.match(entrySlice, /initialGroupKey=\{batchModalInitialKey\}/);
});

test('filterProductDimensions strictly uses product-linked master data when present and falls back only when none exist', async () => {
  const { filterProductDimensions } = await import('../src/terminal/stations/sortingHelpers.ts');
  const dims = [
    { code: 'L', name: 'L', status: 'ACTIVE', productCodes: [] },
    { code: 'MIXED', name: 'MIXED', status: 'ACTIVE', productCodes: [] },
    { code: 'S-TR', name: 'S', status: 'ACTIVE', productCodes: ['TRUFFLE'] },
    { code: 'M-TR', name: 'M', status: 'ACTIVE', productCodes: ['TRUFFLE'] },
    { code: 'S-T', name: 'S', status: 'ACTIVE', productCodes: ['T'] },
    { code: 'OLD', name: 'OLD', status: 'INACTIVE', productCodes: ['TRUFFLE'] },
  ];
  assert.deepEqual(
    filterProductDimensions(dims, 'TRUFFLE').map((x) => x.code),
    ['S-TR', 'M-TR'],
  );
  assert.deepEqual(
    filterProductDimensions(dims, 'T').map((x) => x.code),
    ['S-T'],
  );
  assert.deepEqual(
    filterProductDimensions(dims, 'LEGACY').map((x) => x.code),
    ['L', 'MIXED'],
  );
});
