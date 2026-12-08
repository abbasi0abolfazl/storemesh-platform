import { build } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const target = (process.argv[2] || process.env.BUILD_TARGET || 'terminal').trim().toLowerCase();
if (!['terminal', 'web', 'pda'].includes(target)) {
  console.error(`Unsupported build target: ${target}`);
  process.exit(1);
}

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

console.log(`[build-target] Built ${target} -> ${outDir}`);
