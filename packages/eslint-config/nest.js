import { baseConfig } from './base.js';

/**
 * Configuração para apps NestJS: base para Node/TypeScript, aceitando decorators
 * e classes vazias de módulo (`@Module({...}) export class AppModule {}`).
 * @type {import('eslint').Linter.Config[]}
 */
export const nestConfig = [
  ...baseConfig,
  {
    rules: {
      '@typescript-eslint/no-extraneous-class': 'off',
      '@typescript-eslint/no-empty-function': 'off',
    },
  },
];

export default nestConfig;
