import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CaminhosDoLoop } from './loops.js';
import type { Loop } from './tipos.js';

const PASTA = path.join(path.dirname(fileURLToPath(import.meta.url)), 'prompts');

export type TipoDePrompt = 'sistema' | 'planejar' | 'propor' | 'tarefas' | 'antecipar' | 'aplicar' | 'corrigir' | 'recuperar';

/** Preenche os marcadores {{NOME}} de um prompt. Marcador sem valor vira vazio. */
export function preencher(modelo: string, valores: Record<string, string | number | undefined>): string {
  return modelo.replace(/\{\{([A-Z_]+)\}\}/g, (_, chave: string) => String(valores[chave] ?? ''));
}

export function montarPrompt(tipo: TipoDePrompt, valores: Record<string, string | number | undefined>): string {
  return preencher(fs.readFileSync(path.join(PASTA, `${tipo}.md`), 'utf8'), valores).trim();
}

export function textoDasVerificacoes(loop: Loop): string {
  return loop.config.verificacoes.length
    ? loop.config.verificacoes.map((v) => `- ${v.rotulo}: \`${v.comando}\` (na pasta \`${v.pasta}\`)`).join('\n')
    : '- (este loop não tem verificações configuradas)';
}

export const textoDoEscopo = (loop: Loop) =>
  loop.config.escopo.length ? loop.config.escopo.map((p) => `\`${p}\``).join(', ') : 'qualquer pasta do repositório';

/** Prompt de sistema de todas as sessões do loop. */
export function sistema(loop: Loop, c: CaminhosDoLoop): string {
  return montarPrompt('sistema', {
    LOOP: loop.nome,
    TITULO: loop.titulo,
    PASTA_LOOP: path.relative(c.raiz, c.pasta),
    ESCOPO: textoDoEscopo(loop),
    REGRAS: loop.config.regras.trim() || '(nenhuma regra específica)',
    FORA_DO_ESCOPO: loop.config.foraDoEscopo.trim() || '(nada declarado)',
    VERIFICACOES: textoDasVerificacoes(loop),
  });
}

const texto = { type: 'string' } as const;

export const ESQUEMA_PLANO = {
  type: 'object',
  required: ['titulo', 'fases', 'escopo', 'prefixoCommit', 'verificacoes'],
  properties: {
    titulo: texto,
    regras: texto,
    foraDoEscopo: texto,
    escopo: { type: 'array', items: texto },
    prefixoCommit: texto,
    verificacoes: {
      type: 'array',
      items: { type: 'object', required: ['rotulo', 'comando'], properties: { rotulo: texto, comando: texto, pasta: texto } },
    },
    fases: {
      type: 'array',
      items: {
        type: 'object',
        required: ['nome', 'etapas'],
        properties: {
          nome: texto,
          etapas: {
            type: 'array',
            items: {
              type: 'object',
              required: ['titulo', 'assunto', 'descricao'],
              properties: { titulo: texto, assunto: texto, descricao: texto },
            },
          },
        },
      },
    },
  },
};

export const ESQUEMA_PROPOSTA = {
  type: 'object',
  required: ['titulo', 'comparacao'],
  properties: { titulo: texto, comparacao: texto },
};

export const ESQUEMA_RECUPERACAO = {
  type: 'object',
  required: ['resolvido', 'causa', 'oQueFez', 'precisaPessoa', 'oQueFazer'],
  properties: {
    resolvido: { type: 'boolean' },
    causa: texto,
    oQueFez: texto,
    precisaPessoa: { type: 'boolean' },
    oQueFazer: texto,
  },
};
