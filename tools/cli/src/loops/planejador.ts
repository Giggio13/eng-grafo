/** Planejamento de um loop novo a partir de um objetivo: uma sessão do Claude, só de leitura. */
import fs from 'node:fs';
import { garantirDevkit, type Projeto } from '../projeto.js';
import { respostaEstruturada, sessaoClaude } from './claude.js';
import { caminhos, criarLoop, montarLoop, NOME_VALIDO, type PlanoNovo } from './loops.js';
import { ESQUEMA_PLANO, montarPrompt } from './prompts.js';
import type { Atividade, Loop } from './tipos.js';

export interface OpcoesDoPlanejamento {
  modelo?: string;
  sinal?: AbortSignal;
  aoAtividade?: (a: Atividade) => void;
  aoLog?: (texto: string) => void;
}

export async function planejarLoop(projeto: Projeto, nome: string, objetivo: string, o: OpcoesDoPlanejamento = {}): Promise<Loop> {
  if (!NOME_VALIDO.test(nome)) throw new Error('o nome precisa ser kebab-case (ex.: app-mobile)');
  if (!objetivo.trim()) throw new Error('descreva o objetivo do loop');
  const c = caminhos(projeto, nome);
  if (fs.existsSync(c.json)) throw new Error(`já existe um loop chamado "${nome}"`);
  garantirDevkit(projeto);
  const fim = await sessaoClaude({
    rotulo: 'planejar',
    passo: 'planejar',
    tarefa: 'planejar',
    prompt: montarPrompt('planejar', { NOME: nome, OBJETIVO: objetivo.trim() }),
    raiz: projeto.raiz,
    pasta: c.sessoes,
    modelo: o.modelo,
    esquema: ESQUEMA_PLANO,
    timeoutMs: 30 * 60_000,
    ociosoMs: 10 * 60_000,
    sinal: o.sinal,
    aoAtividade: o.aoAtividade,
    aoLog: o.aoLog,
  });
  if (!fim.ok) {
    fs.rmSync(c.pasta, { recursive: true, force: true });
    throw new Error(`o planejamento falhou: ${fim.erro}`);
  }
  const plano = respostaEstruturada<PlanoNovo>(fim.resultado);
  if (!plano?.fases?.some((f) => f.etapas?.length)) throw new Error('o Claude não devolveu fases e etapas');
  const loop = montarLoop(nome, plano, 'objetivo', objetivo.trim());
  if (o.modelo) loop.config.modelo = o.modelo;
  loop.totais.custo = fim.resultado?.total_cost_usd ?? 0;
  loop.totais.sessoes = 1;
  loop.totais.turnos = fim.resultado?.num_turns ?? 0;
  criarLoop(projeto, loop);
  return loop;
}
