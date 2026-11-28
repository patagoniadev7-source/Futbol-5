import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      'server-only': path.resolve(import.meta.dirname, 'src/pruebas/vacio.ts'),
    },
  },
  test: { testTimeout: 20_000, hookTimeout: 30_000 },
});
