import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, 'src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/sim': {
        target: 'http://127.0.0.1:8314',
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: path.resolve(rootDir, '../src/main/resources/public'),
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: false,
    target: 'es2022',
    rollupOptions: {
      output: {
        entryFileNames: 'sim.js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const names = assetInfo.names ?? [];
          if (names.some((n) => n.endsWith('.css')) || assetInfo.name?.endsWith('.css')) {
            return 'sim.css';
          }
          return 'assets/[name]-[hash][extname]';
        },
        manualChunks(id) {
          if (id.includes('maplibre-gl') || id.includes('pmtiles')) {
            return 'map';
          }
          if (id.includes('@codemirror') || id.includes('@lezer')) {
            return 'codemirror';
          }
          if (id.includes('framer-motion')) {
            return 'motion';
          }
          return undefined;
        },
      },
    },
  },
});
