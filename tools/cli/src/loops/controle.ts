/** O que a interface (ou o modo sem tela) pode pedir a um loop. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PASTA_CLI, type Projeto } from '../projeto.js';
import { esperar, noPath } from '../util/processo.js';
import {
  apagarLoop,
  caminhos,
  gravarControle,
  gravarLoop,
  lerControle,
  lerLoop,
  lerPid,
  proximaEtapa,
  statusEfetivo,
  vigiaVivo,
} from './loops.js';
import type { Loop } from './tipos.js';

/** Motivos que impedem iniciar (vazio = pode iniciar). */
export function conferir(projeto: Projeto, loop: Loop): string[] {
  const problemas: string[] = [];
  const status = statusEfetivo(projeto, loop);
  if (status === 'rascunho') problemas.push('o plano é um rascunho: aprove antes de iniciar');
  if (status === 'executando') problemas.push('o loop já está executando');
  if (!proximaEtapa(loop) && !loop.iteracao) problemas.push('todas as etapas já foram entregues');
  if (!process.env.DEVKIT_CLAUDE && !noPath('claude')) problemas.push('o comando `claude` (Claude Code) não está no PATH');
  return problemas;
}

/** Sobe o vigia em segundo plano, destacado do terminal. Devolve o pid. */
export async function iniciar(projeto: Projeto, nome: string): Promise<number> {
  const loop = lerLoop(projeto, nome);
  if (!loop) throw new Error(`loop "${nome}" não encontrado`);
  const problemas = conferir(projeto, loop);
  if (problemas.length) throw new Error(problemas.join('; '));
  const c = caminhos(projeto, nome);
  fs.mkdirSync(c.execucao, { recursive: true });
  const log = fs.openSync(path.join(c.execucao, 'vigia.log'), 'a');
  const filho = spawn(process.execPath, [path.join(PASTA_CLI, 'bin', 'devkit.js'), 'vigia', nome], {
    cwd: projeto.raiz,
    detached: true,
    stdio: ['ignore', log, log],
    env: { ...process.env, DEVKIT_RAIZ: projeto.raiz },
  });
  filho.unref();
  fs.closeSync(log);
  for (let i = 0; i < 40; i++) {
    if (lerPid(c) === filho.pid) break;
    await esperar(100);
  }
  return filho.pid ?? 0;
}

/** Pausa ao fim do passo atual; de novo, cancela o pedido. Devolve o novo estado do pedido. */
export function alternarPausa(projeto: Projeto, nome: string): boolean {
  const c = caminhos(projeto, nome);
  const atual = lerControle(c);
  gravarControle(c, { ...atual, pausar: !atual.pausar });
  return !atual.pausar;
}

/** Para agora: o passo em andamento é encerrado e retomado ao continuar. */
export function parar(projeto: Projeto, nome: string) {
  const c = caminhos(projeto, nome);
  if (vigiaVivo(c)) {
    gravarControle(c, { ...lerControle(c), parar: true });
    return;
  }
  const loop = lerLoop(projeto, nome);
  if (loop?.status === 'executando') {
    loop.status = 'interrompido';
    gravarLoop(projeto, loop);
  }
}

export function aprovar(projeto: Projeto, nome: string) {
  const loop = lerLoop(projeto, nome);
  if (!loop) throw new Error(`loop "${nome}" não encontrado`);
  if (loop.status !== 'rascunho') throw new Error(`o loop está ${loop.status}, não é um rascunho`);
  loop.status = 'pendente';
  gravarLoop(projeto, loop);
}

export function descartar(projeto: Projeto, nome: string) {
  const loop = lerLoop(projeto, nome);
  if (!loop) throw new Error(`loop "${nome}" não encontrado`);
  if (vigiaVivo(caminhos(projeto, nome))) throw new Error('pare o loop antes de descartar');
  apagarLoop(projeto, nome);
}
