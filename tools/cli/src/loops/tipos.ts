/** Versão do formato do loop.json (veja tools/FORMATO.md). */
export const FORMATO = 1;

/**
 * - `rascunho`: plano gerado, ainda não aprovado;
 * - `pendente`: aprovado, nunca rodou;
 * - `executando`: com vigia vivo (sem vigia, vale como `interrompido`);
 * - `aguardando`: precisa de uma pessoa (`ultimaExecucao.oQueFazer` diz o quê);
 * - `pausado`, `falhou`, `interrompido`: parado no meio, continua do passo em que parou;
 * - `concluido`: todas as etapas entregues.
 */
export type StatusLoop =
  | 'rascunho'
  | 'pendente'
  | 'executando'
  | 'aguardando'
  | 'pausado'
  | 'falhou'
  | 'interrompido'
  | 'concluido';

export type Situacao = 'pendente' | 'rodando' | 'ok' | 'aviso' | 'falhou' | 'pulado';

export type IdPasso = 'propor' | 'partida' | 'commitProposta' | 'aplicar' | 'verificar' | 'arquivar' | 'commitEntrega';

export const PASSOS: { id: IdPasso; nome: string }[] = [
  { id: 'propor', nome: 'Propor a spec' },
  { id: 'partida', nome: 'Verificar ponto de partida' },
  { id: 'commitProposta', nome: 'Commit da proposta' },
  { id: 'aplicar', nome: 'Aplicar a spec' },
  { id: 'verificar', nome: 'Verificar a mudança' },
  { id: 'arquivar', nome: 'Arquivar a spec' },
  { id: 'commitEntrega', nome: 'Commit da entrega' },
];

export const nomeDoPasso = (id: string) => PASSOS.find((p) => p.id === id)?.nome ?? id;

export interface Verificacao {
  id: string;
  rotulo: string;
  /** Comando completo, rodado no shell. */
  comando: string;
  /** Pasta de trabalho, relativa à raiz. */
  pasta: string;
}

export interface Limites {
  tentativasPorPasso: number;
  recuperacoesPorIteracao: number;
  correcoes: number;
  continuacoes: number;
  tarefasPorSessao: number;
  sessaoMin: number;
  sessaoOciosaMin: number;
  comandoMin: number;
  /** Etapas entregues por execução do vigia (0 = sem limite). */
  iteracoesPorExecucao: number;
}

export const LIMITES_PADRAO: Limites = {
  tentativasPorPasso: 3,
  recuperacoesPorIteracao: 4,
  correcoes: 3,
  continuacoes: 2,
  tarefasPorSessao: 8,
  sessaoMin: 60,
  sessaoOciosaMin: 10,
  comandoMin: 15,
  iteracoesPorExecucao: 0,
};

export interface ConfigLoop {
  modelo?: string;
  escopo: string[];
  prefixoCommit: string;
  verificacoes: Verificacao[];
  regras: string;
  foraDoEscopo: string;
  antecipar: boolean;
  limites: Partial<Limites>;
}

export interface ResumoPasso {
  id: string;
  situacao: Situacao;
  duracaoMs: number;
  custo: number;
  tentativas: number;
  detalhe?: string;
  recuperacoes?: Recuperacao[];
}

export interface Etapa {
  numero: number;
  titulo: string;
  assunto: string;
  descricao: string;
  /** Pasta da spec dentro de specs/: `NN-assunto`. */
  spec: string;
  specPronta: boolean;
  status: 'pendente' | 'entregue';
  commit?: string;
  duracaoMs?: number;
  custo?: number;
  entregueEm?: string;
  iteracao?: number;
  passos?: ResumoPasso[];
  /** Sessões do Claude da iteração que entregou a etapa. */
  sessoes?: Sessao[];
}

export interface Fase {
  nome: string;
  etapas: Etapa[];
}

export interface Recuperacao {
  numero: number;
  erro: string;
  causa?: string;
  oQueFez?: string;
  resolvida: boolean;
  precisaPessoa?: boolean;
  custo: number;
  em: string;
}

export interface PassoIteracao {
  id: IdPasso;
  situacao: Situacao;
  duracaoMs: number;
  custo: number;
  tentativas: number;
  detalhe?: string;
  recuperacoes?: Recuperacao[];
}

export interface Iteracao {
  numero: number;
  etapa: number;
  inicio: string;
  commitInicial: string;
  passoAtual: number;
  /** Frase do commit da entrega, devolvida pelo propor. */
  titulo?: string;
  comparacao?: string;
  passos: PassoIteracao[];
}

export interface Totais {
  duracaoMs: number;
  custo: number;
  execucoes: number;
  iteracoes: number;
  entregues: number;
  sessoes: number;
  turnos: number;
  verificacoes: number;
  correcoes: number;
  recuperacoes: number;
  recuperacoesResolvidas: number;
  falhas: number;
  commits: number;
}

export const totaisZerados = (): Totais => ({
  duracaoMs: 0,
  custo: 0,
  execucoes: 0,
  iteracoes: 0,
  entregues: 0,
  sessoes: 0,
  turnos: 0,
  verificacoes: 0,
  correcoes: 0,
  recuperacoes: 0,
  recuperacoesResolvidas: 0,
  falhas: 0,
  commits: 0,
});

export interface UltimaExecucao {
  inicio: string;
  fim?: string;
  desfecho?: StatusLoop;
  motivo?: string;
  oQueFazer?: string;
}

export interface Loop {
  formato: number;
  nome: string;
  titulo: string;
  criadoEm: string;
  status: StatusLoop;
  origem: 'objetivo' | 'specs';
  objetivo?: string;
  config: ConfigLoop;
  fases: Fase[];
  iteracao: Iteracao | null;
  totais: Totais;
  ultimaExecucao?: UltimaExecucao;
}

// ─── retrato ao vivo (.execucao/agora.json) ──────────────────────────────────

export interface Atividade {
  em: number;
  tipo: 'ferramenta' | 'texto';
  ferramenta?: string;
  texto: string;
}

export interface Sessao {
  rotulo: string;
  passo: string;
  tentativa: number;
  ok: boolean;
  custo: number;
  turnos: number;
  duracaoMs: number;
  inicio: number;
  fim: number;
  erro?: string;
}

export interface Agora {
  pid: number;
  atualizadoEm: number;
  iteracao?: number;
  etapa?: number;
  passo?: number;
  passoDesde?: number;
  tarefas?: { feitas: number; total: number; atual?: string };
  atividades: Atividade[];
  sessoes: Sessao[];
  sessaoAtual?: { rotulo: string; passo: string; inicio: number; turnos: number };
  paralelo?: string;
  aviso?: string;
  espera?: string;
}

export type Nivel = 'info' | 'ok' | 'aviso' | 'erro' | 'passo' | 'claude' | 'comando' | 'saida';

export const NIVEIS: Nivel[] = ['info', 'ok', 'aviso', 'erro', 'passo', 'claude', 'comando', 'saida'];

export interface Evento {
  em: number;
  nivel: Nivel;
  texto: string;
  etapa?: number;
  passo?: string;
}

/** Pedidos da interface para o vigia (.execucao/controle.json). */
export interface Controle {
  pausar: boolean;
  parar: boolean;
  em?: number;
}
