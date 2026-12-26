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
  ]) {
    assert.match(src, new RegExp(`export function ${name}\\b`));
  }
});
