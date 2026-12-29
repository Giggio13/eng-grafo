/** O conteúdo do menu: grupos fixos + o que o .devkit/config.json declarar. */
import fs from 'node:fs';
import { arquivoDeConfig, type ItemExtra, lerConfig } from '../../config.js';
import { listarLoops, statusEfetivo } from '../../loops/loops.js';
import type { Projeto } from '../../projeto.js';
import { branchAtual } from '../../util/git.js';
import type { Tela } from '../App.js';

export type Parte = { texto: string; cor?: string };

export interface ItemMenu {
  id: string;
  nome: string;
  descricao: string;
  palavras?: string[];
  indisponivel?: string;
  etiqueta?: Parte[];
  submenu?: boolean;
  /** Tela que o item abre (ou 'sair'). */
  destino: Tela | 'sair' | 'init';
}

export interface Grupo {
  id: string;
  titulo: string;
  palavras?: string[];
  itens: ItemMenu[];
}

export interface Menu {
  titulo: string;
  grupos: Grupo[];
  soltos: ItemMenu[];
}

/** "▶ 1 executando · ⚑ 1 aguardando" */
export function resumoDosLoops(projeto: Projeto): Parte[] | undefined {
  const status = listarLoops(projeto).map((l) => statusEfetivo(projeto, l));
  const partes: Parte[] = [];
  const exec = status.filter((s) => s === 'executando').length;
  const agu = status.filter((s) => s === 'aguardando').length;
  const fal = status.filter((s) => s === 'falhou').length;
  if (exec) partes.push({ texto: `▶ ${exec} executando`, cor: 'cyan' });
  if (agu) partes.push({ texto: `⚑ ${agu} aguardando`, cor: 'magenta' });
  if (fal) partes.push({ texto: `✖ ${fal} falhou`, cor: 'red' });
  return partes.length ? partes : undefined;
}

const SEM_CONFIG = 'configure em .devkit/config.json';

function itemExtra(item: ItemExtra, trilha: string[]): ItemMenu {
  const temItens = !!item.itens?.length;
  return {
    id: item.id,
    nome: item.nome,
    descricao: item.descricao,
    palavras: item.palavras,
    indisponivel: item.indisponivel ?? (!item.comando && !temItens ? 'sem comando no config' : undefined),
    etiqueta: item.etiqueta ? [{ texto: item.etiqueta.texto, cor: item.etiqueta.cor }] : undefined,
    submenu: temItens,
    destino: temItens
      ? { tipo: 'menu', submenu: [...trilha.slice(1), item.id].join('/') }
      : { tipo: 'comando', titulo: item.nome, comando: item.comando ?? '', trilha: [...trilha, item.nome] },
  };
}

/** Itens de config.menu por caminho de ids ("migracoes" ou "grupo/item"). */
function acharSubmenu(projeto: Projeto, caminho: string): { item: ItemExtra; trilha: string[] } | undefined {
  const ids = caminho.split('/');
  let itens = (lerConfig(projeto).menu ?? []).flatMap((g) => g.itens);
  let atual: ItemExtra | undefined;
  const trilha = ['Menu principal'];
  for (const id of ids) {
    atual = itens.find((i) => i.id === id);
    if (!atual) return undefined;
    trilha.push(atual.nome);
    itens = atual.itens ?? [];
  }
  return atual ? { item: atual, trilha } : undefined;
}

export function montarMenu(projeto: Projeto, submenu?: string): Menu {
  if (submenu) {
    const achado = acharSubmenu(projeto, submenu);
    const itens = (achado?.item.itens ?? []).map((i) => itemExtra(i, achado?.trilha ?? []));
    return {
      titulo: achado?.trilha.slice(1).join(' › ') ?? submenu,
      grupos: [{ id: submenu, titulo: achado?.item.nome ?? submenu, itens }],
      soltos: [{ id: 'voltar', nome: '‹ voltar', descricao: 'Volta ao menu anterior', destino: 'sair' }],
    };
  }
  const config = lerConfig(projeto);
  const temConfig = fs.existsSync(arquivoDeConfig(projeto));
  const branch = projeto.git ? branchAtual(projeto.raiz) : '';
  const grupos: Grupo[] = [
    {
      id: 'desenvolvimento',
      titulo: 'Desenvolvimento',
      palavras: ['dev', 'ia', 'claude', 'grafo'],
      itens: [
        {
          id: 'novo-loop',
          nome: 'novo loop',
          descricao: 'Cria um loop a partir de um objetivo ou de specs prontas',
          palavras: ['criar', 'plano', 'specs', 'objetivo'],
          destino: { tipo: 'novoLoop' },
        },
        {
          id: 'loops',
          nome: 'loops',
          descricao: 'Acompanha, retoma e inspeciona loops',
          palavras: ['grafo', 'fases', 'etapas', 'executando'],
          etiqueta: resumoDosLoops(projeto),
          destino: { tipo: 'loops' },
        },
        {
          id: 'testes',
          nome: 'testes integrados',
          descricao: config.testes ? `Roda ${config.testes.comando}` : 'Roda a suíte de testes integrados',
          palavras: ['teste', 'suite', 'integracao'],
          indisponivel: config.testes ? undefined : SEM_CONFIG,
          destino: { tipo: 'comando', titulo: 'testes integrados', comando: config.testes?.comando ?? '' },
        },
      ],
    },
  ];
  const extras = config.menu ?? [];
  if (!extras.some((g) => /dados/i.test(g.grupo)))
    grupos.push({
      id: 'dados',
      titulo: 'Dados',
      palavras: ['banco', 'db'],
      itens: [{ id: 'migracoes', nome: 'migrações', descricao: 'Migrações e ajustes de dados por ambiente', indisponivel: SEM_CONFIG, destino: 'sair' }],
    });
  for (const g of extras.filter((g) => !/infra/i.test(g.grupo)))
    grupos.push({ id: g.grupo, titulo: g.grupo, itens: g.itens.map((i) => itemExtra(i, ['Menu principal'])) });

  const infra: ItemMenu[] = [];
  if (config.deploy?.ambientes.length) {
    for (const a of config.deploy.ambientes)
      infra.push({
        id: `deploy-${a.id}`,
        nome: `deploy ${a.nome}`,
        descricao: `Publica a branch atual em ${a.nome}`,
        palavras: ['publicar', 'deploy', a.id],
        indisponivel: a.exigeBranch && branch !== a.exigeBranch ? `requer branch ${a.exigeBranch}` : undefined,
        destino: { tipo: 'deploy', ambiente: a.id },
      });
    infra.push({ id: 'deploys', nome: 'histórico de deploys', descricao: 'Últimos deploys por ambiente', palavras: ['deploy', 'historico'], destino: { tipo: 'deploys' } });
  } else infra.push({ id: 'deploy', nome: 'deploy', descricao: 'Publica a aplicação em homologação ou produção', palavras: ['publicar'], indisponivel: SEM_CONFIG, destino: 'sair' });
  for (const g of extras.filter((g) => /infra/i.test(g.grupo))) infra.push(...g.itens.map((i) => itemExtra(i, ['Menu principal'])));
  grupos.push({ id: 'infra', titulo: 'Infraestrutura', palavras: ['infra', 'publicacao'], itens: infra });

  grupos.push({
    id: 'config',
    titulo: 'Configuração',
    palavras: ['config'],
    itens: [
      { id: 'status', nome: 'status', descricao: 'Confere ferramentas, repositório e configuração', palavras: ['doctor', 'saude'], destino: { tipo: 'status' } },
      ...(temConfig
        ? []
        : [{ id: 'init', nome: 'criar config', descricao: 'Cria .devkit/config.json de exemplo (testes, deploy, menu)', palavras: ['init', 'exemplo'], destino: 'init' as const }]),
    ],
  });
  return {
    titulo: 'Menu principal',
    grupos,
    soltos: [{ id: 'sair', nome: 'sair', descricao: 'Fecha a ferramenta', destino: 'sair' }],
  };
}
