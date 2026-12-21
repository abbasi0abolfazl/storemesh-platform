import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

const target = (process.env.BUILD_TARGET || 'terminal').trim().toLowerCase();
const validTargets = new Set(['terminal', 'web', 'pda', 'sender']);
if (!validTargets.has(target)) {
  throw new Error(`Invalid BUILD_TARGET "${target}". Expected terminal | web | pda | sender.`);
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), {
    name: 'storemesh-dev-api-proxy',
    apply: 'serve',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'storemesh-api-proxy', content: 'same-origin' }, injectTo: 'head' }],
  }],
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
    host: '127.0.0.1',
    proxy: Object.fromEntries(['/api', '/health', '/ready'].map(prefix => [prefix, {
      target: `http://127.0.0.1:${process.env.SITE_PORT || process.env.STOREMESH_API_PORT || 3000}`,
      changeOrigin: true,
    }])),
    port: target === 'web' ? 8080 : target === 'pda' ? 8082 : target === 'sender' ? 8083 : 8081,
    strictPort: true,
  },
});
