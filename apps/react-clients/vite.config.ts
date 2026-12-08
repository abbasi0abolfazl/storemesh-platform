import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

const target = (process.env.BUILD_TARGET || 'terminal').trim().toLowerCase();
const validTargets = new Set(['terminal', 'web', 'pda']);
if (!validTargets.has(target)) {
  throw new Error(`Invalid BUILD_TARGET "${target}". Expected terminal | web | pda.`);
}

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: path.resolve(__dirname, `dist/${target}`),
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(__dirname, `${target}.html`),
    },
  },
  server: {
    host: '0.0.0.0',
    port: target === 'web' ? 8080 : target === 'pda' ? 8082 : 8081,
    strictPort: true,
    proxy: { '/api': process.env.SITE_API_PROXY || 'http://localhost:3000', '/health': process.env.SITE_API_PROXY || 'http://localhost:3000', '/ready': process.env.SITE_API_PROXY || 'http://localhost:3000' },
  },
});
