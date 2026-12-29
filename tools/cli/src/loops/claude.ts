/**
 * Uma sessão do Claude Code sem interação (`claude -p`, stream-json), sempre
 * nova, com o stream completo guardado em arquivo. Tenta de novo quando a sessão
 * termina com erro e espera mais quando é limite de uso.
 */
import path from 'node:path';
import { carimbo, umaLinha } from '../util/formato.js';
import { esperar, executar } from '../util/processo.js';
import type { Atividade, Sessao } from './tipos.js';

export interface ResultadoClaude {
  is_error: boolean;
  result?: string;
  total_cost_usd?: number;
  num_turns?: number;
  api_error_status?: number | null;
  structured_output?: unknown;
}

type Json = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Json => typeof v === 'object' && v !== null;

/** Converte uma linha do stream-json em atividades (ou no resultado final). */
export function lerEvento(linha: string, raiz: string): { atividades: Atividade[]; resultado?: ResultadoClaude } {
  let evento: unknown;
  try {
    evento = JSON.parse(linha);
  } catch {
    return { atividades: [] };
  }
  if (!ehObjeto(evento)) return { atividades: [] };
  if (evento.type === 'result') return { atividades: [], resultado: evento as unknown as ResultadoClaude };
  const mensagem = evento.message;
  if (evento.type !== 'assistant' || !ehObjeto(mensagem) || !Array.isArray(mensagem.content)) return { atividades: [] };
  const semRaiz = (t: unknown) => String(t ?? '').split(`${raiz}${path.sep}`).join('');
  const atividades: Atividade[] = [];
  for (const c of mensagem.content.filter(ehObjeto)) {
    if (c.type === 'tool_use') {
      if (c.name === 'TodoWrite' || c.name === 'StructuredOutput') continue;
      const e = ehObjeto(c.input) ? c.input : {};
      const alvo = e.command ?? e.file_path ?? e.pattern ?? e.path ?? e.description ?? e.url ?? '';
      atividades.push({ em: Date.now(), tipo: 'ferramenta', ferramenta: String(c.name), texto: umaLinha(semRaiz(alvo), 160) });
    } else if (c.type === 'text' && typeof c.text === 'string' && c.text.trim()) {
      atividades.push({ em: Date.now(), tipo: 'texto', texto: umaLinha(semRaiz(c.text), 400) });
    }
  }
  return { atividades };
}

/** Resposta estruturada: o structured_output, ou o último bloco {...} do texto. */
export function respostaEstruturada<T>(resultado: ResultadoClaude | undefined): T | undefined {
  if (!resultado) return undefined;
  if (ehObjeto(resultado.structured_output)) return resultado.structured_output as T;
  const texto = resultado.result ?? '';
  const cerca = /```(?:json)?\s*(\{[\s\S]*?\})\s*```/g;
  let ultimo: string | undefined;
  for (let m = cerca.exec(texto); m; m = cerca.exec(texto)) ultimo = m[1];
  const candidato = ultimo ?? texto.slice(texto.indexOf('{'), texto.lastIndexOf('}') + 1);
  try {
    return candidato ? (JSON.parse(candidato) as T) : undefined;
  } catch {
    return undefined;
  }
}

export const ehLimiteDeUso = (texto: string) => /rate.?limit|usage limit|overloaded|\b429\b|\b529\b|temporarily unavailable/i.test(texto);

export const FERRAMENTAS_PROIBIDAS = [
  'Bash(git commit:*)',
  'Bash(git push:*)',
  'Bash(git reset:*)',
  'Bash(git checkout:*)',
  'Bash(git stash:*)',
  'Bash(git clean:*)',
  'Bash(npm install:*)',
];

export const ESPERAS_MS = () => {
  const base = Number(process.env.DEVKIT_ESPERA_MS);
  return Number.isFinite(base) && base >= 0 && process.env.DEVKIT_ESPERA_MS ? [base, base] : [30_000, 120_000];
};
const ESPERA_LIMITE_MS = 10 * 60_000;

/** O executável do Claude (DEVKIT_CLAUDE; .js/.mjs roda com node). */
export function comandoDoClaude(args: string[]): [string, string[]] {
  const bin = process.env.DEVKIT_CLAUDE || 'claude';
  return /\.(m?js)$/.test(bin) ? [process.execPath, [bin, ...args]] : [bin, args];
}

export interface OpcoesDeSessao {
  rotulo: string;
  /** Passo da iteração (ou "planejar"), para agrupar as sessões. */
  passo: string;
  tarefa: string;
  /** Pasta absoluta da spec (vai na linha [devkit] para o Claude falso). */
  spec?: string;
  prompt: string;
  sistema?: string;
  raiz: string;
  /** Pasta que recebe o stream (<HHmmss>-<rotulo>.jsonl). */
  pasta: string;
  modelo?: string;
  esquema?: object;
  timeoutMs: number;
  ociosoMs?: number;
  sinal?: AbortSignal;
  aoAtividade?: (a: Atividade) => void;
  aoLog?: (texto: string) => void;
  aoEsperar?: (texto: string | undefined) => void;
  aoComecar?: (rotulo: string) => void;
  aoTerminar?: (s: Sessao) => void;
}

export interface FimDeSessao {
  ok: boolean;
  resultado?: ResultadoClaude;
  arquivo: string;
  erro?: string;
  cancelada: boolean;
}

export function argumentos(o: Pick<OpcoesDeSessao, 'prompt' | 'tarefa' | 'spec' | 'sistema' | 'modelo' | 'esquema'>): string[] {
  const args = [
    '-p',
    `${o.prompt}\n\n(Escreva todas as mensagens em português.)\n\n[devkit] tarefa=${o.tarefa} spec=${o.spec ?? ''}`,
    '--output-format',
    'stream-json',
    '--verbose',
    '--dangerously-skip-permissions',
  ];
  if (o.sistema) args.push('--append-system-prompt', o.sistema);
  args.push('--disallowedTools', ...FERRAMENTAS_PROIBIDAS);
  if (o.modelo) args.push('--model', o.modelo);
  if (o.esquema) args.push('--json-schema', JSON.stringify(o.esquema));
  return args;
}

export async function sessaoClaude(o: OpcoesDeSessao): Promise<FimDeSessao> {
  const esperas = ESPERAS_MS();
  let ultimo: FimDeSessao = { ok: false, arquivo: '', cancelada: false };
  for (let tentativa = 1; tentativa <= esperas.length + 1; tentativa++) {
    const rotulo = tentativa > 1 ? `${o.rotulo}#${tentativa}` : o.rotulo;
    const arquivo = path.join(o.pasta, `${carimbo()}-${rotulo.replace(/[^\w.-]+/g, '_')}.jsonl`);
    const erros: string[] = [];
    let resultado: ResultadoClaude | undefined;
    const inicio = Date.now();
    o.aoComecar?.(rotulo);
    o.aoLog?.(`claude -p (${rotulo}) → ${path.relative(o.raiz, arquivo)}`);
    const [bin, args] = comandoDoClaude(argumentos(o));
    const saida = await executar(bin, args, {
      cwd: o.raiz,
      timeoutMs: o.timeoutMs,
      ociosoMs: o.ociosoMs,
      arquivo,
      sinal: o.sinal,
      aoLer: (linha, fluxo) => {
        if (fluxo === 'err') {
          if (erros.length < 100) erros.push(linha);
          return;
        }
        const evento = lerEvento(linha, o.raiz);
        evento.atividades.forEach((a) => o.aoAtividade?.(a));
        if (evento.resultado) resultado = evento.resultado;
      },
    });
    const cancelada = saida.cancelado;
    const ok = !!resultado && !resultado.is_error && saida.codigo === 0;
    const erro = ok
      ? undefined
      : cancelada
        ? 'cancelada'
        : saida.estourou
          ? 'a sessão passou do limite de tempo (ou ficou sem nenhum sinal) e foi encerrada'
          : umaLinha(resultado?.result || erros.slice(-3).join(' ') || `claude saiu com código ${saida.codigo}`, 300);
    o.aoTerminar?.({
      rotulo,
      passo: o.passo,
      tentativa,
      ok,
      erro,
      custo: resultado?.total_cost_usd ?? 0,
      turnos: resultado?.num_turns ?? 0,
      duracaoMs: saida.duracaoMs,
      inicio,
      fim: Date.now(),
    });
    ultimo = { ok, resultado, arquivo, erro, cancelada };
    if (ok || cancelada || o.sinal?.aborted) return ultimo;
    if (/not logged in|invalid api key|\b401\b|authentication failed/i.test(`${erro} ${erros.join(' ')}`)) return ultimo;
    if (tentativa > esperas.length) break;
    const limite = ehLimiteDeUso(`${resultado?.result ?? ''} ${erros.join(' ')} ${resultado?.api_error_status ?? ''}`);
    const espera = limite ? ESPERA_LIMITE_MS : esperas[tentativa - 1];
    o.aoEsperar?.(`${limite ? 'aguardando o limite de uso' : 'a sessão do Claude falhou'}; nova tentativa em ${Math.round(espera / 1000)}s`);
    await esperar(espera, o.sinal);
    o.aoEsperar?.(undefined);
    if (o.sinal?.aborted) return { ...ultimo, cancelada: true };
  }
  return ultimo;
}
