import { spawnSync } from 'node:child_process';

export interface Saida {
  ok: boolean;
  saida: string;
  erro: string;
}

export function git(raiz: string, args: string[]): Saida {
  const r = spawnSync('git', args, { cwd: raiz, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  return { ok: r.status === 0, saida: (r.stdout ?? '').trim(), erro: (r.stderr ?? '').trim() || String(r.error ?? '') };
}

export const ehRepositorio = (pasta: string) => git(pasta, ['rev-parse', '--is-inside-work-tree']).saida === 'true';

export function raizDoRepositorio(pasta: string): string | undefined {
  const r = git(pasta, ['rev-parse', '--show-toplevel']);
  return r.ok && r.saida ? r.saida : undefined;
}

export const branchAtual = (raiz: string) => git(raiz, ['rev-parse', '--abbrev-ref', 'HEAD']).saida || '–';
export const head = (raiz: string) => git(raiz, ['rev-parse', 'HEAD']).saida;
export const curto = (hash: string | undefined) => (hash ?? '').slice(0, 7);
export const usuario = (raiz: string) => git(raiz, ['config', 'user.name']).saida || process.env.USER || 'alguém';

/** Linhas do `git status --short` restritas aos caminhos. */
export function status(raiz: string, caminhos: string[] = []): string[] {
  const r = git(raiz, ['status', '--short', '--', ...caminhos]);
  return r.saida ? r.saida.split('\n') : [];
}

/**
 * `git add -A` + `git commit` só com estes caminhos. Devolve o hash e os
 * arquivos, ou null quando não há nada para commitar.
 */
export function commitarCaminhos(
  raiz: string,
  mensagem: string,
  caminhos: string[],
): { hash: string; arquivos: string[] } | null {
  const add = git(raiz, ['add', '-A', '--', ...caminhos]);
  if (!add.ok) throw new Error(`git add falhou: ${add.erro}`);
  const preparados = git(raiz, ['diff', '--cached', '--name-only', '--', ...caminhos]).saida;
  if (!preparados) return null;
  const commit = git(raiz, ['commit', '-q', '-m', mensagem, '--', ...caminhos]);
  if (!commit.ok) throw new Error(`git commit falhou: ${commit.erro || commit.saida}`);
  return { hash: head(raiz), arquivos: preparados.split('\n') };
}

/** Commits desde `base` (ou os últimos `max`), uma linha cada: hash curto + assunto. */
export function commitsDesde(raiz: string, base: string | undefined, max = 20): string[] {
  const intervalo = base ? [`${base}..HEAD`] : [`-${max}`];
  const r = git(raiz, ['log', '--format=%h %s', ...intervalo, `-n${max}`]);
  return r.ok && r.saida ? r.saida.split('\n') : [];
}
