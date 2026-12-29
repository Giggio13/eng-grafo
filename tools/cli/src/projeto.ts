import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lerJson } from './util/arquivos.js';
import { ehRepositorio, raizDoRepositorio } from './util/git.js';

export interface Projeto {
  /** Raiz do repositório git (ou a pasta atual, sem git). */
  raiz: string;
  /** <raiz>/.devkit */
  devkit: string;
  git: boolean;
}

/** Pasta do pacote do CLI (onde ficam bin/, src/ e dist/). */
export const PASTA_CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const VERSAO = lerJson<{ version: string }>(path.join(PASTA_CLI, 'package.json'))?.version ?? '0.0.0';

/** Sem git: a pasta mais próxima (ela mesma ou acima) que já tem .devkit/. */
function pastaComDevkit(inicio: string): string | undefined {
  for (let atual = inicio; ; atual = path.dirname(atual)) {
    if (fs.existsSync(path.join(atual, '.devkit'))) return atual;
    if (path.dirname(atual) === atual) return undefined;
  }
}

/** A raiz é o topo do repositório git; sem git, a pasta acima que tem .devkit/; senão, a própria pasta. */
export function abrirProjeto(pasta = process.env.DEVKIT_RAIZ ?? process.cwd()): Projeto {
  const absoluta = path.resolve(pasta);
  const raiz = raizDoRepositorio(absoluta) ?? pastaComDevkit(absoluta) ?? absoluta;
  return { raiz, devkit: path.join(raiz, '.devkit'), git: ehRepositorio(raiz) };
}

/** Cria .devkit/ com o .gitignore da parte que não é versionada. */
export function garantirDevkit(projeto: Projeto) {
  fs.mkdirSync(path.join(projeto.devkit, 'loops'), { recursive: true });
  const ignore = path.join(projeto.devkit, '.gitignore');
  if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, 'loops/*/.execucao/\ndeploys/\n');
}
