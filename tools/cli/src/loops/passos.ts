/**
 * Os passos fixos de uma iteração (as arestas do grafo de cada etapa). Cada
 * passo declara o que faz e, quando dá para conferir de fora, a pós-condição
 * que decide se uma recuperação resolveu a falha.
 */
import fs from 'node:fs';
import path from 'node:path';
import { commitarCaminhos, curto } from '../util/git.js';
import { umaLinha } from '../util/formato.js';
import { respostaEstruturada } from './claude.js';
import {
  claude,
  type Contexto,
  FalhaDoPasso,
  pasta,
  pastaDoLoopRelativa,
  relativo,
  salvar,
  valoresBase,
} from './contexto.js';
import { etapas, pastaArquivada, pastaDaSpec } from './loops.js';
import { ESQUEMA_PROPOSTA, montarPrompt, textoDasVerificacoes, textoDoEscopo } from './prompts.js';
import { lerTarefas, progresso } from './tarefas.js';
import type { IdPasso, Situacao } from './tipos.js';
import { rodarVerificacoes, verificarComCorrecoes } from './verificacoes.js';

export interface ResultadoDoPasso {
  situacao?: Extract<Situacao, 'ok' | 'aviso' | 'pulado'>;
  detalhe?: string;
}

export interface DefinicaoDoPasso {
  executar(ctx: Contexto): Promise<ResultadoDoPasso>;
  /** Texto da checagem, para o prompt de recuperação. */
  sucesso(ctx: Contexto): string;
  /** Sem pós-condição, uma recuperação é seguida de uma nova execução do passo. */
  posCondicao?(ctx: Contexto): Promise<boolean>;
}

const TRAILER = (ctx: Contexto) => `\n\nLoop: ${ctx.loop.nome}`;

function commit(ctx: Contexto, mensagem: string, caminhos: string[]): ResultadoDoPasso {
  if (!ctx.projeto.git) return { situacao: 'pulado', detalhe: 'a pasta não é um repositório git' };
  ctx.monitor.log('comando', `git commit -- ${caminhos.join(' ')}`);
  const r = commitarCaminhos(ctx.projeto.raiz, mensagem + TRAILER(ctx), caminhos);
  if (!r) return { situacao: 'pulado', detalhe: 'nada para commitar' };
  ctx.loop.totais.commits++;
  ctx.monitor.log('ok', `${curto(r.hash)} · ${r.arquivos.length} arquivo(s) · ${umaLinha(mensagem, 70)}`);
  for (const arquivo of r.arquivos.slice(0, 30)) ctx.monitor.log('saida', `  ${arquivo}`);
  return { detalhe: `${curto(r.hash)} · ${r.arquivos.length} arquivo(s)` };
}

const temSpec = (dir: string) => fs.existsSync(path.join(dir, 'proposta.md')) && lerTarefas(dir).length > 0;

const propor: DefinicaoDoPasso = {
  async executar(ctx) {
    const dir = pasta(ctx);
    const tarefasExistem = lerTarefas(dir).length > 0;
    if (ctx.etapa.specPronta && tarefasExistem) {
      ctx.iteracao.titulo ??= ctx.etapa.titulo.toLowerCase();
      return { detalhe: `spec pronta · ${lerTarefas(dir).length} tarefas` };
    }
    const tipo = ctx.etapa.specPronta ? 'tarefas' : 'propor';
    if (!ctx.etapa.specPronta && fs.existsSync(dir)) ctx.monitor.log('info', 'a spec já existe (proposta antecipada ou execução anterior): revisando');
    fs.mkdirSync(dir, { recursive: true });
    const fim = await claude(ctx, `${tipo}-${String(ctx.etapa.numero).padStart(2, '0')}`, tipo, montarPrompt(tipo, valoresBase(ctx)), {
      esquema: ESQUEMA_PROPOSTA,
    });
    const resposta = respostaEstruturada<{ titulo?: string; comparacao?: string }>(fim.resultado);
    ctx.iteracao.titulo = umaLinha(resposta?.titulo || ctx.etapa.titulo.toLowerCase(), 90).replace(/\.$/, '');
    ctx.iteracao.comparacao = resposta?.comparacao;
    if (!temSpec(dir)) throw new FalhaDoPasso(`a sessão terminou sem criar proposta.md e tarefas.md em ${relativo(ctx, dir)}`);
    return { detalhe: `${lerTarefas(dir).length} tarefas` };
  },
  sucesso: (ctx) => `a pasta \`${relativo(ctx, pasta(ctx))}\` tem \`proposta.md\` e um \`tarefas.md\` com ao menos uma tarefa \`- [ ]\``,
  posCondicao: async (ctx) => temSpec(pasta(ctx)),
};

const verificacoesPassam = async (ctx: Contexto) => !(await rodarVerificacoes(ctx, 'pós-condição', true));

const partida: DefinicaoDoPasso = {
  executar: (ctx) => verificarComCorrecoes(ctx, 'partida'),
  sucesso: () => 'todas as verificações do loop passam',
  posCondicao: verificacoesPassam,
};

const commitProposta: DefinicaoDoPasso = {
  executar: async (ctx) =>
    commit(ctx, `docs(${ctx.loop.nome}): proposta da etapa ${ctx.etapa.numero} · ${ctx.etapa.titulo}`, [pastaDoLoopRelativa(ctx)]),
  sucesso: () => 'a proposta foi commitada',
};

/** Escreve a spec da próxima etapa em paralelo ao apply desta. */
function antecipar(ctx: Contexto) {
  if (!ctx.loop.config.antecipar || ctx.paralelo) return;
  const todas = etapas(ctx.loop);
  const proxima = todas.find((e) => e.numero === ctx.etapa.numero + 1);
  if (!proxima || proxima.specPronta || proxima.status === 'entregue') return;
  const dir = pastaDaSpec(ctx.c, proxima);
  if (fs.existsSync(dir)) return;
  const fase = ctx.loop.fases.find((f) => f.etapas.includes(proxima)) ?? ctx.fase;
  ctx.monitor.atualizar({ paralelo: `proposta antecipada da etapa ${proxima.numero}` });
  ctx.monitor.log('info', `proposta antecipada da etapa ${proxima.numero} em paralelo`);
  fs.mkdirSync(dir, { recursive: true });
  ctx.paralelo = claude(
    ctx,
    `antecipar-${String(proxima.numero).padStart(2, '0')}`,
    'antecipar',
    montarPrompt('antecipar', { ...valoresBase(ctx, proxima, fase), ATUAL: ctx.etapa.numero }),
    { esquema: ESQUEMA_PROPOSTA, spec: dir, paralela: true },
  )
    .then(() => {
      if (!temSpec(dir)) throw new Error('a proposta antecipada terminou incompleta');
      ctx.monitor.log('ok', `proposta antecipada da etapa ${proxima.numero} pronta`);
    })
    .catch((erro: unknown) => {
      fs.rmSync(dir, { recursive: true, force: true });
      ctx.monitor.log('aviso', `proposta antecipada da etapa ${proxima.numero} descartada: ${String((erro as Error).message ?? erro)}`);
    })
    .finally(() => ctx.monitor.atualizar({ paralelo: undefined }));
}

const aplicar: DefinicaoDoPasso = {
  async executar(ctx) {
    const dir = pasta(ctx);
    const vivo = () => {
      const p = progresso(dir);
      ctx.monitor.atualizar({ tarefas: { feitas: p.feitas, total: p.total, atual: p.atual } });
      return p;
    };
    antecipar(ctx);
    let semProgresso = 0;
    let lote = 0;
    try {
      for (;;) {
        const antes = vivo();
        if (!antes.total) throw new FalhaDoPasso(`${relativo(ctx, dir)}/tarefas.md não tem tarefas`);
        if (!antes.abertas.length) break;
        lote++;
        const tarefas = antes.abertas.slice(0, ctx.limites.tarefasPorSessao);
        const timer = setInterval(vivo, 2000);
        try {
          await claude(
            ctx,
            `aplicar-${String(ctx.etapa.numero).padStart(2, '0')}-${lote}`,
            'aplicar',
            montarPrompt('aplicar', {
              ...valoresBase(ctx),
              LOTE: lote,
              TAREFAS: tarefas.map((t) => `- ${t.texto}${t.grupo ? `  (grupo "${t.grupo}")` : ''}`).join('\n'),
              VERIFICACOES: textoDasVerificacoes(ctx.loop),
              ESCOPO: textoDoEscopo(ctx.loop),
            }),
          );
        } finally {
          clearInterval(timer);
        }
        const depois = vivo();
        if (depois.feitas > antes.feitas) {
          semProgresso = 0;
          continue;
        }
        semProgresso++;
        ctx.monitor.aviso(`a sessão terminou sem marcar tarefas (${semProgresso} de ${ctx.limites.continuacoes} continuações)`);
        if (semProgresso > ctx.limites.continuacoes)
          throw new FalhaDoPasso(`${depois.total - depois.feitas} tarefa(s) continuam abertas depois de ${semProgresso} sessões sem progresso`);
      }
    } finally {
      if (ctx.paralelo) await ctx.paralelo;
      ctx.paralelo = undefined;
    }
    const p = progresso(dir);
    return { detalhe: `${p.feitas}/${p.total} tarefas · ${lote} sessão(ões)` };
  },
  sucesso: (ctx) => `todas as tarefas de \`${relativo(ctx, pasta(ctx))}/tarefas.md\` estão marcadas \`- [x]\``,
  posCondicao: async (ctx) => {
    const p = progresso(pasta(ctx));
    return p.total > 0 && p.feitas === p.total;
  },
};

const verificar: DefinicaoDoPasso = {
  executar: (ctx) => verificarComCorrecoes(ctx, 'entrega'),
  sucesso: () => 'todas as verificações do loop passam',
  posCondicao: verificacoesPassam,
};

const arquivar: DefinicaoDoPasso = {
  async executar(ctx) {
    const origem = pasta(ctx);
    const destino = pastaArquivada(ctx.c, ctx.etapa);
    if (fs.existsSync(destino) && !fs.existsSync(origem)) return { detalhe: 'já estava arquivada' };
    if (!fs.existsSync(origem)) throw new FalhaDoPasso(`a spec ${relativo(ctx, origem)} não existe`);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.rmSync(destino, { recursive: true, force: true });
    fs.renameSync(origem, destino);
    ctx.monitor.log('ok', `${relativo(ctx, origem)} → ${relativo(ctx, destino)}`);
    return { detalhe: relativo(ctx, destino) };
  },
  sucesso: (ctx) => `a pasta \`${relativo(ctx, pastaArquivada(ctx.c, ctx.etapa))}\` existe`,
  posCondicao: async (ctx) => fs.existsSync(pastaArquivada(ctx.c, ctx.etapa)),
};

const commitEntrega: DefinicaoDoPasso = {
  async executar(ctx) {
    const { etapa, iteracao } = ctx;
    // a etapa entra como entregue no próprio commit; o hash é gravado depois
    const anterior = { ...etapa };
    etapa.status = 'entregue';
    etapa.entregueEm = new Date().toISOString();
    etapa.iteracao = iteracao.numero;
    etapa.duracaoMs = iteracao.passos.reduce((s, p) => s + p.duracaoMs, 0);
    etapa.custo = iteracao.passos.reduce((s, p) => s + p.custo, 0);
    etapa.passos = iteracao.passos.map(({ id, situacao, duracaoMs, custo, tentativas, detalhe, recuperacoes }) => ({
      id,
      situacao: id === 'commitEntrega' ? 'ok' : situacao,
      duracaoMs,
      custo,
      tentativas,
      detalhe,
      ...(recuperacoes?.length ? { recuperacoes } : {}),
    }));
    etapa.sessoes = ctx.monitor.agora.sessoes.filter((s) => s.passo !== 'planejar');
    salvar(ctx);
    const caminhos = [...(ctx.loop.config.escopo.length ? ctx.loop.config.escopo : ['.']), pastaDoLoopRelativa(ctx)];
    let r: ResultadoDoPasso;
    try {
      r = commit(ctx, `${ctx.loop.config.prefixoCommit}: ${iteracao.titulo || etapa.titulo.toLowerCase()}`, [...new Set(caminhos)]);
    } catch (erro) {
      Object.assign(etapa, anterior);
      salvar(ctx);
      throw erro;
    }
    if (r.situacao !== 'pulado') etapa.commit = r.detalhe?.split(' ')[0];
    return r.situacao === 'pulado' ? { situacao: 'ok', detalhe: `entregue sem commit (${r.detalhe})` } : r;
  },
  sucesso: () => 'a entrega foi commitada',
};

export const DEFINICOES: Record<IdPasso, DefinicaoDoPasso> = {
  propor,
  partida,
  commitProposta,
  aplicar,
  verificar,
  arquivar,
  commitEntrega,
};
