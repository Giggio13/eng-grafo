/** Os comandos sem tela: para scripts, CI e para o próprio vigia. */
import path from 'node:path';
import { type Argumentos, texto } from './args.js';
import { criarConfigExemplo, lerConfig } from './config.js';
import { executarDeploy } from './deploy/execucao.js';
import { aprovar, alternarPausa, descartar, iniciar, parar } from './loops/controle.js';
import { caminhos, criarDeSpecs, entregues, etapas, lerEventos, lerLoop, listarLoops, ordenarPorStatus, statusEfetivo } from './loops/loops.js';
import { planejarLoop } from './loops/planejador.js';
import { executarVigia } from './loops/vigia.js';
import { abrirProjeto, VERSAO } from './projeto.js';
import { checarAmbiente } from './status.js';
import { duracao, hora, usd } from './util/formato.js';
import { esperar } from './util/processo.js';

const AJUDA = `devkit ${VERSAO} · loops de IA em grafo, deploy e ferramentas do projeto

Sem argumentos abre a interface (Ink). Comandos sem tela:

  devkit init                                  cria .devkit/config.json de exemplo
  devkit status                                confere ferramentas e configuração
  devkit loops                                 lista os loops
  devkit loops:new --nome=x --objetivo="…"     planeja um loop novo (rascunho)
  devkit loops:new --nome=x --specs=pasta      cria um loop de specs prontas
  devkit loops:approve --loop=x                aprova o rascunho
  devkit loops:start --loop=x                  inicia/continua em segundo plano
  devkit loops:status --loop=x                 resumo do loop
  devkit loops:log --loop=x [--seguir]         log do loop
  devkit loops:pause --loop=x                  pausa ao fim do passo (de novo: cancela)
  devkit loops:stop --loop=x                   para agora
  devkit loops:discard --loop=x                descarta um rascunho
  devkit deploy --ambiente=id --yes            deploy sem tela
  devkit vigia <nome>                          (interno) executa o loop

Variáveis: DEVKIT_RAIZ (raiz do projeto), DEVKIT_CLAUDE (executável do Claude).`;

function escolherLoop(a: Argumentos): string {
  const projeto = abrirProjeto();
  const nome = texto(a.opcoes.loop) ?? a.posicionais[0];
  if (nome) return nome;
  const loops = listarLoops(projeto);
  if (loops.length === 1) return loops[0].nome;
  throw new Error(loops.length ? `qual loop? use --loop=<nome> (${loops.map((l) => l.nome).join(', ')})` : 'nenhum loop criado');
}

/** Devolve o código de saída, ou undefined se o comando não é sem tela. */
export async function executarSemTela(a: Argumentos): Promise<number | undefined> {
  const projeto = abrirProjeto();
  const saida = (t: string) => process.stdout.write(`${t}\n`);
  if (a.opcoes.help) return saida(AJUDA), 0;
  if (a.opcoes.version) return saida(VERSAO), 0;
  switch (a.comando) {
    case undefined:
      return undefined;
    case 'vigia': {
      const final = await executarVigia(projeto, a.posicionais[0] ?? '');
      return final === 'falhou' ? 1 : 0;
    }
    case 'init':
      saida(criarConfigExemplo(projeto) ? 'criado .devkit/config.json de exemplo' : '.devkit/config.json já existe');
      return 0;
    case 'status': {
      for (const c of checarAmbiente(projeto)) saida(`${c.ok ? '✔' : c.aviso ? '!' : '✖'} ${c.nome.padEnd(22)} ${c.detalhe}`);
      return 0;
    }
    case 'loops': {
      const loops = ordenarPorStatus(projeto, listarLoops(projeto));
      if (!loops.length) saida('nenhum loop. Crie um com: devkit loops:new --nome=x --objetivo="…"');
      for (const l of loops)
        saida(
          `${l.nome.padEnd(24)} ${statusEfetivo(projeto, l).padEnd(13)} ${`${entregues(l)}/${etapas(l).length}`.padEnd(7)} ${duracao(l.totais.duracaoMs).padEnd(10)} ${usd(l.totais.custo)}`,
        );
      return 0;
    }
    case 'loops:new': {
      const nome = texto(a.opcoes.nome);
      if (!nome) throw new Error('informe --nome=<kebab-case>');
      const specs = texto(a.opcoes.specs);
      if (specs) {
        const loop = criarDeSpecs(projeto, nome, path.resolve(specs));
        saida(`loop "${nome}" criado com ${etapas(loop).length} etapa(s) de specs prontas (já aprovado)`);
        return 0;
      }
      const objetivo = texto(a.opcoes.objetivo);
      if (!objetivo) throw new Error('informe --objetivo="…" ou --specs=<pasta>');
      saida('planejando com o Claude (só leitura)…');
      const loop = await planejarLoop(projeto, nome, objetivo, {
        modelo: texto(a.opcoes.modelo),
        aoAtividade: (x) => saida(`  ${x.ferramenta ?? '·'} ${x.texto}`),
      });
      saida(`rascunho "${nome}": ${loop.fases.length} fase(s), ${etapas(loop).length} etapa(s). Revise ${path.relative(projeto.raiz, caminhos(projeto, nome).plano)} e aprove com: devkit loops:approve --loop=${nome}`);
      return 0;
    }
    case 'loops:approve':
      aprovar(projeto, escolherLoop(a));
      saida('aprovado');
      return 0;
    case 'loops:discard':
      descartar(projeto, escolherLoop(a));
      saida('descartado');
      return 0;
    case 'loops:start': {
      const pid = await iniciar(projeto, escolherLoop(a));
      saida(`vigia em segundo plano (pid ${pid})`);
      return 0;
    }
    case 'loops:pause':
      saida(alternarPausa(projeto, escolherLoop(a)) ? 'pausa pedida (ao fim do passo atual)' : 'pedido de pausa cancelado');
      return 0;
    case 'loops:stop':
      parar(projeto, escolherLoop(a));
      saida('parada pedida');
      return 0;
    case 'loops:status': {
      const nome = escolherLoop(a);
      const loop = lerLoop(projeto, nome);
      if (!loop) throw new Error(`loop "${nome}" não encontrado`);
      saida(`${loop.nome} · ${loop.titulo} · ${statusEfetivo(projeto, loop)} · ${entregues(loop)}/${etapas(loop).length} etapas · ${duracao(loop.totais.duracaoMs)} · ${usd(loop.totais.custo)}`);
      for (const f of loop.fases) {
        saida(`  ${f.nome}`);
        for (const e of f.etapas) saida(`    ${e.status === 'entregue' ? '✔' : loop.iteracao?.etapa === e.numero ? '▶' : '·'} ${String(e.numero).padStart(2)} ${e.titulo}${e.commit ? `  (${e.commit})` : ''}`);
      }
      if (loop.ultimaExecucao?.motivo) saida(`último desfecho: ${loop.ultimaExecucao.desfecho} · ${loop.ultimaExecucao.motivo}`);
      if (loop.ultimaExecucao?.oQueFazer) saida(`o que fazer: ${loop.ultimaExecucao.oQueFazer}`);
      return 0;
    }
    case 'loops:log': {
      const c = caminhos(projeto, escolherLoop(a));
      let vistos = 0;
      do {
        const eventos = lerEventos(c);
        for (const e of eventos.slice(vistos)) saida(`${hora(e.em)} ${e.nivel.toUpperCase().padEnd(8)} ${e.texto}`);
        vistos = eventos.length;
        if (a.opcoes.seguir) await esperar(1000);
      } while (a.opcoes.seguir);
      return 0;
    }
    case 'deploy': {
      const config = lerConfig(projeto).deploy;
      if (!config) throw new Error('sem deploy em .devkit/config.json (crie um exemplo com: devkit init)');
      const id = texto(a.opcoes.ambiente);
      const ambiente = config.ambientes.find((x) => x.id === id);
      if (!ambiente) throw new Error(`informe --ambiente (${config.ambientes.map((x) => x.id).join(', ')})`);
      if (!a.opcoes.yes) throw new Error('sem tela o deploy exige --yes');
      const r = await executarDeploy(projeto, config, ambiente, { aoLog: (l) => saida(l) });
      saida(`desfecho: ${r.desfecho}${r.mensagem ? ` · ${r.mensagem}` : ''}`);
      return r.desfecho === 'falha' ? 1 : 0;
    }
    default:
      process.stderr.write(`comando desconhecido: ${a.comando}\n\n${AJUDA}\n`);
      return 2;
  }
}
