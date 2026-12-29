#!/usr/bin/env node
// Usa o build (dist/) quando existe; senão roda o fonte com tsx.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(raiz, 'dist', 'main.js');
if (fs.existsSync(dist)) {
  await import(pathToFileURL(dist).href);
} else {
  // o tsx procura o tsconfig.json na pasta atual; o do CLI define o JSX automático
  const tsconfig = path.join(raiz, 'tsconfig.json');
  process.env.TSX_TSCONFIG_PATH = tsconfig;
  const { register } = await import('tsx/esm/api');
  register({ tsconfig });
  await import(pathToFileURL(path.join(raiz, 'src', 'main.tsx')).href);
}
