import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

const APP_ZONES = new Set(['web', 'terminal', 'pda']);
const SHARED_ZONES = new Set(['core', 'shared']);

// Exact pre-UAT baseline exceptions (Phase B removal targets; no new exceptions allowed).
const BASELINE_EXCEPTIONS = new Map([
  [
    'web/screens/OperationsScreens.tsx -> terminal/stations/PackagingShippingStations.tsx',
    { owner: 'frontend/integration', target: 'Phase B: extract packaging/shipping feature' },
  ],
  [
    'web/screens/OperationsScreens.tsx -> terminal/stations/ProductionStations.tsx',
    { owner: 'frontend/integration', target: 'Phase B: extract production feature' },
  ],
  [
    'web/screens/OperationsScreens.tsx -> terminal/stations/ReceivingStation.tsx',
    { owner: 'frontend/integration', target: 'Phase B: extract receiving feature' },
  ],
  [
    'web/screens/QualityAndResourcesScreens.tsx -> terminal/stations/QualityTransferConsumablesStations.tsx',
    { owner: 'frontend/integration', target: 'Phase B: extract quality/transfer feature' },
  ],
]);

function walkSourceFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkSourceFiles(full));
    } else if (/\.(ts|tsx|js|jsx|mts|mjs)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

function resolveImportTarget(fromFile, specifier) {
  let candidateBase;
  if (specifier.startsWith('@/')) {
    candidateBase = path.join(SRC, specifier.slice(2));
  } else if (specifier.startsWith('.')) {
    candidateBase = path.resolve(path.dirname(fromFile), specifier);
  } else {
    return null;
  }

  const candidates = [
    candidateBase,
    `${candidateBase}.ts`,
    `${candidateBase}.tsx`,
    `${candidateBase}.js`,
    `${candidateBase}.jsx`,
    path.join(candidateBase, 'index.ts'),
    path.join(candidateBase, 'index.tsx'),
    path.join(candidateBase, 'index.js'),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return path.relative(SRC, candidate).split(path.sep).join('/');
    }
  }
  return null;
}

function collectSpecifiers(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const scriptKind = filePath.endsWith('.tsx') || filePath.endsWith('.jsx')
    ? ts.ScriptKind.TSX
    : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, scriptKind);
  const specifiers = [];

  function visit(node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      specifiers.push(node.moduleSpecifier.text);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      specifiers.push(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length === 1 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      specifiers.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  return specifiers;
}

test('enforces frontend module boundaries with exact 4 baseline exceptions only (TypeScript AST)', () => {
  const files = walkSourceFiles(SRC);
  const unexpectedViolations = [];
  const observedExceptions = new Set();

  for (const filePath of files) {
    const relSource = path.relative(SRC, filePath).split(path.sep).join('/');
    const sourceZone = relSource.split('/')[0];

    for (const specifier of collectSpecifiers(filePath)) {
      const relTarget = resolveImportTarget(filePath, specifier);
      if (!relTarget) continue;
      const targetZone = relTarget.split('/')[0];

      const isCrossApp = APP_ZONES.has(sourceZone) && APP_ZONES.has(targetZone) && sourceZone !== targetZone;
      const isReverseSharedToApp = SHARED_ZONES.has(sourceZone) && APP_ZONES.has(targetZone);

      if (isCrossApp || isReverseSharedToApp) {
        const edge = `${relSource} -> ${relTarget}`;
        if (BASELINE_EXCEPTIONS.has(edge)) {
          observedExceptions.add(edge);
        } else {
          unexpectedViolations.push(`${edge} (specifier: "${specifier}")`);
        }
      }
    }
  }

  assert.deepEqual(
    unexpectedViolations,
    [],
    `Unexpected cross-app or reverse shared->app imports detected:\n${unexpectedViolations.join('\n')}`,
  );

  // Ratchet check: ensure removed baseline exceptions are cleaned up from BASELINE_EXCEPTIONS.
  const staleExceptions = [...BASELINE_EXCEPTIONS.keys()].filter((edge) => !observedExceptions.has(edge));
  assert.deepEqual(
    staleExceptions,
    [],
    `Stale baseline exceptions must be removed from BASELINE_EXCEPTIONS:\n${staleExceptions.join('\n')}`,
  );
});
