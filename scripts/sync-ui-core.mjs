import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const FILE_SYNC_MAP = [
  ['packages/ui-core/format.js', 'apps/web/ui-core-format.js'],
  ['packages/ui-core/http.js', 'apps/web/ui-core-http.js'],
  ['packages/ui-core/nav-history.js', 'apps/web/ui-core-nav.js'],
  ['packages/ui-core/scale-selector.js', 'apps/web/ui-core-scale.js'],
  ['packages/ui-core/dialog.js', 'apps/web/ui-core-dialog.js'],
  ['packages/ui-core/entity-select.js', 'apps/web/ui-core-select.js'],
  ['packages/ui-core/operations.js', 'apps/web/ui-core-operations.js'],
  ['packages/ui-core/dynamic-rows.js', 'apps/web/ui-core-rows.js'],
  ['packages/ui-core/widgets.js', 'apps/web/ui-core-widgets.js'],
  ['packages/ui-core/workflows.js', 'apps/web/ui-core-workflows.js'],
  ['packages/ui-core/scanner-capture.js', 'apps/web/scanner-capture.js'],
  ['packages/ui-core/format.js', 'apps/terminal/src/ui-core-format.js'],
  ['packages/ui-core/http.js', 'apps/terminal/src/ui-core-http.js'],
  ['packages/ui-core/nav-history.js', 'apps/terminal/src/ui-core-nav.js'],
  ['packages/ui-core/scale-selector.js', 'apps/terminal/src/ui-core-scale.js'],
  ['packages/ui-core/dialog.js', 'apps/terminal/src/ui-core-dialog.js'],
  ['packages/ui-core/entity-select.js', 'apps/terminal/src/ui-core-select.js'],
  ['packages/ui-core/operations.js', 'apps/terminal/src/ui-core-operations.js'],
  ['packages/ui-core/dynamic-rows.js', 'apps/terminal/src/ui-core-rows.js'],
  ['packages/ui-core/widgets.js', 'apps/terminal/src/ui-core-widgets.js'],
  ['packages/ui-core/workflows.js', 'apps/terminal/src/ui-core-workflows.js'],
  ['packages/ui-core/terminal-shell.js', 'apps/terminal/src/terminal-shell.js'],
  ['packages/ui-core/scanner-capture.js', 'apps/terminal/scanner-capture.js'],
  ['packages/ui-core/format.js', 'apps/pda/ui-core-format.js'],
  ['packages/ui-core/http.js', 'apps/pda/ui-core-http.js'],
  ['packages/ui-core/dialog.js', 'apps/pda/ui-core-dialog.js'],
  ['packages/ui-core/widgets.js', 'apps/pda/ui-core-widgets.js'],
  ['packages/ui-core/workflows.js', 'apps/pda/ui-core-workflows.js'],
  ['packages/ui-core/scanner-capture.js', 'apps/pda/scanner-capture.js'],
];

const CSS_TARGETS = [
  'apps/web/style.css',
  'apps/terminal/style.css',
  'apps/pda/style.css',
];

const START_MARKER = '/* BEGIN UI-CORE TOKENS */';
const END_MARKER = '/* END UI-CORE TOKENS */';

export async function syncUiCore({ checkOnly = false } = {}) {
const mismatches = [];

for (const [srcRel, destRel] of FILE_SYNC_MAP) {
  const srcPath = path.join(rootDir, srcRel);
  const destPath = path.join(rootDir, destRel);
  const expected = await readFile(srcPath, 'utf8');
  let actual = null;
  try {
    actual = await readFile(destPath, 'utf8');
  } catch {
    actual = null;
  }
  if (actual !== expected) {
    if (checkOnly) {
      mismatches.push(`${destRel} differs from ${srcRel}`);
    } else {
      await writeFile(destPath, expected, 'utf8');
    }
  }
}

const tokensCss = (await readFile(path.join(rootDir, 'packages/ui-core/tokens.css'), 'utf8')).trimEnd();
const tokenBlock = `${START_MARKER}\n${tokensCss}\n${END_MARKER}`;

for (const cssRel of CSS_TARGETS) {
  const cssPath = path.join(rootDir, cssRel);
  const original = await readFile(cssPath, 'utf8');
  const startIdx = original.indexOf(START_MARKER);
  const endIdx = original.indexOf(END_MARKER);
  let nextContent;
  if (startIdx >= 0 && endIdx > startIdx) {
    nextContent = `${original.slice(0, startIdx)}${tokenBlock}${original.slice(endIdx + END_MARKER.length)}`;
  } else {
    nextContent = `${original.trimEnd()}\n${tokenBlock}\n`;
  }
  if (original !== nextContent) {
    if (checkOnly) {
      mismatches.push(`${cssRel} tokens block out of sync with packages/ui-core/tokens.css`);
    } else {
      await writeFile(cssPath, nextContent, 'utf8');
    }
  }
}

return mismatches;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const checkOnly = process.argv.includes('--check');
  const mismatches = await syncUiCore({ checkOnly });
  if (mismatches.length) {
    console.error('UI core sync check failed:\n' + mismatches.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(checkOnly ? 'UI core sync check OK' : 'UI core files synced');
  }
}
