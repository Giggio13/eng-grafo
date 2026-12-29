import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirProjeto } from '../src/projeto.js';

export const CLAUDE_FALSO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'claude-falso.mjs');

/** Repositório git temporário com um commit inicial. */
export function repositorio(comGit = true) {
  const raiz = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'devkit-teste-')));
  if (comGit) {
    const git = (...a: string[]) => execFileSync('git', a, { cwd: raiz, stdio: 'pipe' }).toString();
    git('init', '-q', '-b', 'main');
    git('config', 'user.name', 'Teste');
    git('config', 'user.email', 'teste@exemplo.dev');
    fs.writeFileSync(path.join(raiz, 'README.md'), '# teste\n');
    git('add', '.');
    git('commit', '-qm', 'início');
  }
  process.env.DEVKIT_CLAUDE = CLAUDE_FALSO;
  process.env.DEVKIT_FALSO_ATRASO = '5';
  process.env.DEVKIT_ESPERA_MS = '10';
  return { raiz, projeto: abrirProjeto(raiz), log: (...a: string[]) => execFileSync('git', a, { cwd: raiz }).toString() };
}
