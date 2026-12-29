import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import { baseConfig } from './base.js';

/**
 * Configuração para apps Next.js: base + regras do Next (core-web-vitals e TypeScript).
 * @type {import('eslint').Linter.Config[]}
 */
export const nextConfig = [
  ...baseConfig,
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    ignores: ['next-env.d.ts'],
  },
];

export default nextConfig;
