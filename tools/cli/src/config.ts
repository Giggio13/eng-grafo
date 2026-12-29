import fs from 'node:fs';
import path from 'node:path';
import type { Projeto } from './projeto.js';
import { gravarJson, lerJson } from './util/arquivos.js';

export interface EtapaDeDeploy {
  id: string;
  nome: string;
  comando: string;
  /** Falha vira aviso e o deploy segue. */
  opcional?: boolean;
}

export interface MarcoDeDeploy {
  id: string;
  nome: string;
  paralelo?: boolean;
  etapas: EtapaDeDeploy[];
}

export interface Ambiente {
  id: string;
  nome: string;
  confirmacao: 'simnao' | 'codigo';
  exigeBranch?: string;
}

export interface ItemExtra {
  id: string;
  nome: string;
  descricao: string;
  /** Linha de comando (roda na raiz, no shell). Sem comando e sem itens, o item fica indisponível. */
  comando?: string;
  palavras?: string[];
  /** Itens de um submenu (o item abre outra tela com a trilha "Menu principal › nome"). */
  itens?: ItemExtra[];
  /** Etiqueta à direita: "✔ executado" (green), "pendente: produção" (yellow). */
  etiqueta?: { texto: string; cor?: string };
  /** Motivo de o item estar indisponível. */
  indisponivel?: string;
}

export interface ConfigDevkit {
  testes?: { comando: string; pasta?: string };
  deploy?: { ambientes: Ambiente[]; marcos: MarcoDeDeploy[] };
  menu?: { grupo: string; itens: ItemExtra[] }[];
}

export const arquivoDeConfig = (projeto: Projeto) => path.join(projeto.devkit, 'config.json');

export function lerConfig(projeto: Projeto): ConfigDevkit {
  return lerJson<ConfigDevkit>(arquivoDeConfig(projeto)) ?? {};
}

/** Um config.json de exemplo, com comandos inofensivos, para experimentar o deploy. */
export const CONFIG_EXEMPLO: ConfigDevkit = {
  testes: { comando: 'node -e "console.log(\'12 testes · 12 ok\')"', pasta: '.' },
  deploy: {
    ambientes: [
      { id: 'homologacao', nome: 'homologação', confirmacao: 'simnao' },
      { id: 'producao', nome: 'produção', confirmacao: 'codigo', exigeBranch: 'main' },
    ],
    marcos: [
      {
        id: 'preparacao',
        nome: 'Preparação',
        etapas: [
          { id: 'versao', nome: 'Versão', comando: 'echo "versão conferida para {ambiente}"; sleep 1' },
          { id: 'conferencia', nome: 'Conferência', comando: 'git status --short | head -5; sleep 1' },
        ],
      },
      {
        id: 'builds',
        nome: 'Builds',
        paralelo: true,
        etapas: [
          { id: 'web', nome: 'web', comando: 'for i in 1 2 3; do echo "web: compilando $i/3"; sleep 1; done' },
          { id: 'admin', nome: 'admin', comando: 'for i in 1 2; do echo "admin: compilando $i/2"; sleep 1; done' },
        ],
      },
      {
        id: 'testes',
        nome: 'Testes',
        etapas: [{ id: 'testes', nome: 'Testes', comando: 'echo "warning: 1 teste lento"; sleep 2; echo "ok"' }],
      },
      { id: 'publicacao', nome: 'Publicação', etapas: [{ id: 'publicar', nome: 'Publicar', comando: 'sleep 1; echo publicado' }] },
    ],
  },
  menu: [
    {
      grupo: 'Dados',
      itens: [
        {
          id: 'migracoes',
          nome: 'migrações',
          descricao: 'Migrações e ajustes de dados por ambiente',
          palavras: ['banco', 'db'],
          etiqueta: { texto: '1 pendente', cor: 'yellow' },
          itens: [
            {
              id: 'mig-001',
              nome: '001 categorias',
              descricao: 'Cria as categorias padrão',
              comando: 'echo "001 já executada"',
              etiqueta: { texto: '✔ executado', cor: 'green' },
            },
            {
              id: 'mig-002',
              nome: '002 saldo inicial',
              descricao: 'Recalcula o saldo inicial das contas',
              comando: 'for i in 1 2 3; do echo "recalculando lote $i/3"; sleep 1; done',
              etiqueta: { texto: 'pendente: produção', cor: 'yellow' },
            },
          ],
        },
      ],
    },
  ],
};

export function criarConfigExemplo(projeto: Projeto): boolean {
  const arquivo = arquivoDeConfig(projeto);
  if (fs.existsSync(arquivo)) return false;
  gravarJson(arquivo, CONFIG_EXEMPLO);
  return true;
}
