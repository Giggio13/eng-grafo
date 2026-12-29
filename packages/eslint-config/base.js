import js from '@eslint/js';
import tseslint from 'typescript-eslint';

/**
 * Configuração base (flat config do ESLint 9) para TypeScript.
 * @type {import('eslint').Linter.Config[]}
 */
export const baseConfig = [
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/.next/**', '**/.turbo/**', '**/coverage/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
];

export default baseConfig;
