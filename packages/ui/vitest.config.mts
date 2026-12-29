import { defineConfig } from 'vitest/config';

export default defineConfig({
  oxc: {
    jsx: { runtime: 'automatic' },
  },
  test: {
    // Classes dos CSS Modules com o nome original, para os testes conferirem variantes e tamanhos.
    css: { modules: { classNameStrategy: 'non-scoped' } },
    environment: 'jsdom',
    include: ['**/*.test.{ts,tsx}'],
    exclude: ['**/node_modules/**'],
  },
});
