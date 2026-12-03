import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const orderExperiment = process.env['OUTPUT_ORDER_EXPERIMENT'] === '1';

export default defineConfig({
  base: process.env['PAGES_BASE_PATH'] ?? '/',
  plugins: [react({ compiler: { logDiagnostics: true } })],
  define: { global: 'globalThis' },
  build: {
    target: 'es2023',
    ...(orderExperiment
      ? {
          rolldownOptions: {
            input: { main: 'index.html', order: 'experiments/output-order/index.html' },
          },
        }
      : {}),
  },
  resolve: {
    alias: {
      stream: 'stream-browserify',
      util: 'util',
      buffer: 'buffer',
    },
  },
});
