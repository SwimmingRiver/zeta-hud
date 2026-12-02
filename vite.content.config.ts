import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// MV3 정적 content script는 ES module을 쓸 수 없어 단일 IIFE 파일로 번들한다.
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(import.meta.dirname, 'src/content/index.ts'),
      formats: ['iife'],
      name: 'zetaHudContent',
      fileName: () => 'content.js',
    },
  },
});
