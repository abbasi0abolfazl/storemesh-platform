import { build } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const arg = (process.argv[2] || process.env.BUILD_TARGET || 'terminal').trim().toLowerCase();
const targets = arg === 'all' ? ['terminal', 'web', 'pda', 'sender'] : [arg];

for (const target of targets) {
  if (!['terminal', 'web', 'pda', 'sender'].includes(target)) {
    console.error(`Unsupported build target: ${target}`);
    process.exit(1);
  }
}

for (const target of targets) {
  process.env.BUILD_TARGET = target;
  await build({
    configFile: path.join(rootDir, 'vite.config.ts'),
  });

  const outDir = path.join(rootDir, 'dist', target);
  const targetHtml = path.join(outDir, `${target}.html`);
  const indexHtml = path.join(outDir, 'index.html');

  if (fs.existsSync(targetHtml)) {
    fs.copyFileSync(targetHtml, indexHtml);
    fs.unlinkSync(targetHtml);
  }

  if (target === 'pda') {
    const manifestSrc = path.join(rootDir, 'pda-manifest.json');
    if (fs.existsSync(manifestSrc)) {
      fs.copyFileSync(manifestSrc, path.join(outDir, 'manifest.json'));
    }
  }

  console.log(`[build-target] Built ${target} -> ${outDir}`);
}
