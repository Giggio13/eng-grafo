import fs from 'node:fs';
import { arquivoDeConfig } from './config.js';
import type { Projeto } from './projeto.js';
import { branchAtual } from './util/git.js';
import { noPath } from './util/processo.js';

export interface Checagem {
  nome: string;
  ok: boolean;
  aviso?: boolean;
  detalhe: string;
}

export function checarAmbiente(projeto: Projeto): Checagem[] {
  const ferramenta = (cmd: string, obrigatoria: boolean, para: string): Checagem => {
    const onde = noPath(cmd);
    return { nome: cmd, ok: !!onde, aviso: !onde && !obrigatoria, detalhe: onde ?? `não encontrado no PATH (${para})` };
  };
  const claude = process.env.DEVKIT_CLAUDE
    ? { nome: 'claude', ok: true, detalhe: `DEVKIT_CLAUDE=${process.env.DEVKIT_CLAUDE}` }
    : ferramenta('claude', true, 'necessário para os loops');
  return [
    claude,
    ferramenta('git', true, 'commits dos loops e deploy'),
    { nome: 'node', ok: true, detalhe: `${process.version} · ${process.execPath}` },
    ferramenta('dotnet', false, 'só para a versão desktop'),
    {
      nome: 'repositório git',
      ok: projeto.git,
      aviso: !projeto.git,
      detalhe: projeto.git ? `${projeto.raiz} · ${branchAtual(projeto.raiz)}` : `${projeto.raiz} não é um repositório (os loops entregam sem commit)`,
    },
    {
      nome: '.devkit/config.json',
      ok: fs.existsSync(arquivoDeConfig(projeto)),
      aviso: !fs.existsSync(arquivoDeConfig(projeto)),
      detalhe: fs.existsSync(arquivoDeConfig(projeto)) ? 'testes, deploy e menu configurados' : 'ausente (devkit init cria um de exemplo)',
    },
  ];
}
