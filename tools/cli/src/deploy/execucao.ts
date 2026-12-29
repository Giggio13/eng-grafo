/**
 * O deploy: marcos em sequência; dentro de um marco, etapas em sequência ou em
 * paralelo. Grava o registro (.devkit/deploys/<id>.json) e o log completo.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Ambiente, ConfigDevkit } from '../config.js';
import type { Projeto } from '../projeto.js';
import { anexarLinha, gravarJson, lerJson } from '../util/arquivos.js';
import { carimboLongo, hora, mensagemDeErro, umaLinha } from '../util/formato.js';
import { branchAtual, curto, head, usuario } from '../util/git.js';
import { executarNoShell } from '../util/processo.js';

export type SituacaoDeDeploy = 'pendente' | 'rodando' | 'ok' | 'aviso' | 'falhou' | 'pulado';
export type Desfecho = 'executando' | 'sucesso' | 'avisos' | 'falha';

export interface EtapaExecutada {
  id: string;
  nome: string;
  comando: string;
  opcional?: boolean;
  situacao: SituacaoDeDeploy;
  inicio?: number;
  fim?: number;
  duracaoMs?: number;
  detalhe?: string;
  saida: string[];
}

export interface MarcoExecutado {
  id: string;
  nome: string;
  paralelo?: boolean;
  etapas: EtapaExecutada[];
}

export interface RegistroDeDeploy {
  id: string;
  ambiente: string;
  nomeAmbiente: string;
  inicio: string;
  fim?: string;
  branch: string;
  commit: string;
  quem: string;
  desfecho: Desfecho;
  mensagem?: string;
  avisos: string[];
  log: string;
  marcos: MarcoExecutado[];
}

const MAX_SAIDA = 40;
const AVISO = /\b(warn(ing)?|aviso)\b/i;

export const pastaDeDeploys = (projeto: Projeto) => path.join(projeto.devkit, 'deploys');

export function listarDeploys(projeto: Projeto): RegistroDeDeploy[] {
  const pasta = pastaDeDeploys(projeto);
  let arquivos: string[] = [];
  try {
    arquivos = fs.readdirSync(pasta).filter((f) => f.endsWith('.json'));
  } catch {
    return [];
  }
  return arquivos
    .map((f) => lerJson<RegistroDeDeploy>(path.join(pasta, f)))
    .filter((r): r is RegistroDeDeploy => !!r?.marcos)
    .sort((a, b) => b.inicio.localeCompare(a.inicio));
}

export const ultimoDeploy = (projeto: Projeto, ambiente: string) => listarDeploys(projeto).find((d) => d.ambiente === ambiente);

export const todasAsEtapas = (r: RegistroDeDeploy) => r.marcos.flatMap((m) => m.etapas);

export function situacaoDoMarco(m: MarcoExecutado): SituacaoDeDeploy {
  const s = m.etapas.map((e) => e.situacao);
  if (s.includes('falhou')) return 'falhou';
  if (s.includes('rodando')) return 'rodando';
  if (s.every((x) => x === 'pulado')) return 'pulado';
  if (s.every((x) => x === 'pendente')) return 'pendente';
  if (s.some((x) => x === 'pendente')) return 'rodando';
  return s.includes('aviso') ? 'aviso' : 'ok';
}

/** Código de 4 caracteres para confirmar um deploy em produção. */
export function codigoDeConfirmacao(): string {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 4 }, () => letras[Math.floor(Math.random() * letras.length)]).join('');
}

export interface OpcoesDeDeploy {
  aoMudar?: (r: RegistroDeDeploy) => void;
  aoLog?: (linha: string) => void;
  sinal?: AbortSignal;
}

export function novoRegistro(projeto: Projeto, config: NonNullable<ConfigDevkit['deploy']>, ambiente: Ambiente): RegistroDeDeploy {
  const id = `${carimboLongo()}-${ambiente.id}`;
  return {
    id,
    ambiente: ambiente.id,
    nomeAmbiente: ambiente.nome,
    inicio: new Date().toISOString(),
    branch: projeto.git ? branchAtual(projeto.raiz) : '–',
    commit: projeto.git ? curto(head(projeto.raiz)) : '–',
    quem: usuario(projeto.raiz),
    desfecho: 'executando',
    avisos: [],
    log: path.relative(projeto.raiz, path.join(pastaDeDeploys(projeto), `${id}.log`)),
    marcos: config.marcos.map((m) => ({
      id: m.id,
      nome: m.nome,
      paralelo: m.paralelo,
      etapas: m.etapas.map((e) => ({ id: e.id, nome: e.nome, comando: e.comando, opcional: e.opcional, situacao: 'pendente', saida: [] })),
    })),
  };
}

export async function executarDeploy(
  projeto: Projeto,
  config: NonNullable<ConfigDevkit['deploy']>,
  ambiente: Ambiente,
  o: OpcoesDeDeploy = {},
  registro = novoRegistro(projeto, config, ambiente),
): Promise<RegistroDeDeploy> {
  const r = registro;
  const arquivo = path.join(pastaDeDeploys(projeto), `${r.id}.json`);
  const log = path.join(projeto.raiz, r.log);
  let timer: NodeJS.Timeout | undefined;
  const gravar = (agora = false) => {
    o.aoMudar?.(r);
    if (agora) {
      clearTimeout(timer);
      timer = undefined;
      gravarJson(arquivo, r);
    } else
      timer ??= setTimeout(() => {
        timer = undefined;
        gravarJson(arquivo, r);
      }, 250);
  };
  const escrever = (origem: string, texto: string) => {
    const linha = `[${hora(Date.now())}] [${origem}] ${texto}`;
    anexarLinha(log, linha);
    o.aoLog?.(linha);
  };
  escrever('deploy', `${ambiente.nome} · ${r.branch} @ ${r.commit} · por ${r.quem}`);
  gravar(true);

  const rodar = async (marco: MarcoExecutado, etapa: EtapaExecutada) => {
    const origem = marco.etapas.length > 1 ? `${marco.nome} › ${etapa.nome}` : marco.nome;
    etapa.situacao = 'rodando';
    etapa.inicio = Date.now();
    gravar();
    const comando = etapa.comando.replaceAll('{ambiente}', ambiente.id);
    escrever(origem, `$ ${comando}`);
    let resultado;
    try {
      resultado = await executarNoShell(comando, {
        cwd: projeto.raiz,
        env: { DEVKIT_AMBIENTE: ambiente.id },
        sinal: o.sinal,
        aoLer: (linha) => {
          escrever(origem, linha);
          etapa.saida.push(linha);
          if (etapa.saida.length > MAX_SAIDA) etapa.saida.shift();
          if (linha.trim()) etapa.detalhe = umaLinha(linha, 60);
          if (AVISO.test(linha) && r.avisos.length < 20) r.avisos.push(`${origem}: ${umaLinha(linha, 140)}`);
          gravar();
        },
      });
    } catch (erro) {
      resultado = { codigo: 1, cauda: [mensagemDeErro(erro)], duracaoMs: 0, estourou: false, cancelado: false };
    }
    etapa.fim = Date.now();
    etapa.duracaoMs = etapa.fim - etapa.inicio;
    if (resultado.codigo === 0) {
      etapa.situacao = 'ok';
      etapa.detalhe = undefined;
    } else if (etapa.opcional && !resultado.cancelado) {
      etapa.situacao = 'aviso';
      etapa.detalhe = `falhou (código ${resultado.codigo}), opcional`;
      r.avisos.push(`${origem}: etapa opcional falhou (código ${resultado.codigo})`);
    } else {
      etapa.situacao = 'falhou';
      etapa.detalhe = resultado.cancelado ? 'cancelada' : `código ${resultado.codigo}`;
    }
    escrever(origem, `${etapa.situacao} em ${Math.round((etapa.duracaoMs ?? 0) / 100) / 10}s`);
    gravar();
    return etapa.situacao !== 'falhou';
  };

  let falhou: { marco: MarcoExecutado; etapa: EtapaExecutada } | undefined;
  for (const marco of r.marcos) {
    if (falhou) break;
    if (marco.paralelo) {
      const oks = await Promise.all(marco.etapas.map((e) => rodar(marco, e)));
      const i = oks.indexOf(false);
      if (i >= 0) falhou = { marco, etapa: marco.etapas[i] };
    } else
      for (const etapa of marco.etapas) {
        if (!(await rodar(marco, etapa))) {
          falhou = { marco, etapa };
          break;
        }
      }
  }
  for (const e of todasAsEtapas(r)) if (e.situacao === 'pendente') e.situacao = 'pulado';
  r.fim = new Date().toISOString();
  if (falhou) {
    r.desfecho = 'falha';
    const nome = falhou.marco.etapas.length > 1 ? `${falhou.marco.nome} › ${falhou.etapa.nome}` : falhou.marco.nome;
    const ultima = [...falhou.etapa.saida].reverse().find((l) => l.trim());
    r.mensagem = `${nome} falhou (${falhou.etapa.detalhe})${ultima ? `: ${umaLinha(ultima, 120)}` : ''}`;
  } else r.desfecho = r.avisos.length ? 'avisos' : 'sucesso';
  escrever('deploy', `desfecho: ${r.desfecho}${r.mensagem ? ` · ${r.mensagem}` : ''}`);
  gravar(true);
  return r;
}
