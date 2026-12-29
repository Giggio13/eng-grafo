import path from 'node:path';
import { carimbo } from '../util/formato.js';
import { esperar, executarNoShell } from '../util/processo.js';
import { Cancelado, claude, type Contexto, FalhaDoPasso, relativo, salvar, valoresBase } from './contexto.js';
import { montarPrompt, textoDasVerificacoes, textoDoEscopo } from './prompts.js';

export interface FalhaDeVerificacao {
  rotulo: string;
  comando: string;
  pasta: string;
  cauda: string[];
  arquivo: string;
}

/** Roda todas as verificações, na ordem; devolve a primeira que falhar. */
export async function rodarVerificacoes(ctx: Contexto, rodada: string, silencioso = false): Promise<FalhaDeVerificacao | undefined> {
  for (const v of ctx.loop.config.verificacoes) {
    const arquivo = path.join(ctx.c.verificacoes, `${carimbo()}-${v.id}.log`);
    if (!silencioso) ctx.monitor.log('comando', `${v.comando}   (${v.rotulo} · ${rodada})`);
    const r = await executarNoShell(v.comando, {
      cwd: path.join(ctx.projeto.raiz, v.pasta),
      timeoutMs: ctx.limites.comandoMin * 60_000,
      arquivo,
      sinal: ctx.sinal,
    });
    ctx.loop.totais.verificacoes++;
    if (ctx.sinal.aborted) throw new Cancelado();
    if (r.codigo !== 0) {
      const cauda = r.cauda.slice(-60);
      if (!silencioso) {
        ctx.monitor.log('erro', `${v.rotulo} falhou (${r.estourou ? 'passou do tempo' : `código ${r.codigo}`}) · ${relativo(ctx, arquivo)}`);
        for (const linha of cauda.slice(-8)) ctx.monitor.log('saida', linha);
      }
      return { rotulo: v.rotulo, comando: v.comando, pasta: v.pasta, cauda, arquivo };
    }
    if (!silencioso) ctx.monitor.log('ok', `${v.rotulo} passou (${Math.round(r.duracaoMs / 100) / 10}s)`);
  }
  return undefined;
}

/**
 * Verificações com correção automática: repete uma vez para descartar falha
 * intermitente e, se continuar falhando, pede uma correção ao Claude, até o limite.
 */
export async function verificarComCorrecoes(ctx: Contexto, momento: 'partida' | 'entrega') {
  if (!ctx.loop.config.verificacoes.length) return { situacao: 'pulado' as const, detalhe: 'sem verificações configuradas' };
  const orientacao =
    momento === 'partida'
      ? {
          MOMENTO: `no ponto de partida, antes de aplicar a spec da etapa ${ctx.etapa.numero}`,
          ORIENTACAO: 'O problema já existia antes desta etapa: corrija a causa sem implementar nada da spec.',
        }
      : {
          MOMENTO: `depois de aplicar a spec da etapa ${ctx.etapa.numero}`,
          ORIENTACAO: 'A correção deve manter tudo o que a spec da etapa pede.',
        };
  for (let correcao = 0; ; correcao++) {
    const rodada = correcao === 0 ? '1ª rodada' : `após correção ${correcao}`;
    let falha = await rodarVerificacoes(ctx, rodada);
    if (!falha) {
      const n = ctx.loop.config.verificacoes.length;
      return { situacao: 'ok' as const, detalhe: correcao ? `${n} ok após ${correcao} correção(ões)` : `${n} verificação(ões) ok` };
    }
    ctx.monitor.aviso('verificação falhou; repetindo uma vez para descartar falha intermitente');
    await esperar(1000, ctx.sinal);
    falha = await rodarVerificacoes(ctx, `${rodada} · repetição`);
    ctx.monitor.atualizar({ aviso: undefined });
    if (!falha) return { situacao: 'ok' as const, detalhe: 'ok na repetição' };
    if (correcao >= ctx.limites.correcoes)
      throw new FalhaDoPasso(`${falha.rotulo} continua falhando depois de ${ctx.limites.correcoes} correção(ões)`, {
        cauda: falha.cauda,
        arquivo: falha.arquivo,
      });
    ctx.loop.totais.correcoes++;
    salvar(ctx);
    ctx.monitor.log('info', `correção ${correcao + 1} de ${ctx.limites.correcoes} pelo Claude`);
    await claude(
      ctx,
      `corrigir-${momento}-${correcao + 1}`,
      'corrigir',
      montarPrompt('corrigir', {
        ...valoresBase(ctx),
        ...orientacao,
        TENTATIVA: correcao + 1,
        MAX: ctx.limites.correcoes,
        COMANDO: falha.comando,
        PASTA: falha.pasta,
        ERRO: falha.cauda.join('\n'),
        ESCOPO: textoDoEscopo(ctx.loop),
        VERIFICACOES: textoDasVerificacoes(ctx.loop),
      }),
    );
  }
}
