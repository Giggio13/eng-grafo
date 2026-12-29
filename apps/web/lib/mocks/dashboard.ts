// Dados ilustrativos do dashboard (design/telas/06-dashboard.md, "Valores
// ilustrativos"). Não vêm da api nem representam regra de negócio; as datas são
// fixas para que telas e testes sejam determinísticos.

export interface Metric {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly format: 'integer' | 'percent';
  /** Variação em pontos percentuais em relação ao período anterior; positivo = aumento. */
  readonly change: number;
}

export interface VisitsPoint {
  /** `AAAA-MM-DD`. */
  readonly date: string;
  readonly visits: number;
}

export type SignupStatus = 'active' | 'pending' | 'inactive';

export interface SignupRow {
  readonly email: string;
  /** `AAAA-MM-DD`. */
  readonly createdAt: string;
  readonly status: SignupStatus;
  readonly visits: number;
}

export interface Activity {
  readonly id: string;
  readonly email: string;
  /** Texto que segue o e-mail, ex.: "criou uma conta.". */
  readonly action: string;
  /** `AAAA-MM-DDTHH:mm`. */
  readonly occurredAt: string;
}

export interface DashboardData {
  readonly metrics: readonly Metric[];
  readonly visits: readonly VisitsPoint[];
  readonly signups: readonly SignupRow[];
  readonly activities: readonly Activity[];
}

export const DASHBOARD_METRICS: readonly Metric[] = [
  { id: 'visits', label: 'Visitas', value: 12480, format: 'integer', change: 8.2 },
  { id: 'signups', label: 'Novos cadastros', value: 342, format: 'integer', change: 12.5 },
  { id: 'conversion', label: 'Taxa de conversão', value: 2.74, format: 'percent', change: -0.4 },
  { id: 'active-sessions', label: 'Sessões ativas', value: 87, format: 'integer', change: 3.1 },
];

/** Visitas diárias de 28/09/2026 a 27/10/2026 (30 dias, soma 12.480). */
export const VISITS_SERIES: readonly VisitsPoint[] = [
  { date: '2026-09-28', visits: 380 },
  { date: '2026-09-29', visits: 426 },
  { date: '2026-09-30', visits: 446 },
  { date: '2026-10-01', visits: 436 },
  { date: '2026-10-02', visits: 446 },
  { date: '2026-10-03', visits: 419 },
  { date: '2026-10-04', visits: 416 },
  { date: '2026-10-05', visits: 437 },
  { date: '2026-10-06', visits: 448 },
  { date: '2026-10-07', visits: 431 },
  { date: '2026-10-08', visits: 389 },
  { date: '2026-10-09', visits: 372 },
  { date: '2026-10-10', visits: 329 },
  { date: '2026-10-11', visits: 321 },
  { date: '2026-10-12', visits: 349 },
  { date: '2026-10-13', visits: 378 },
  { date: '2026-10-14', visits: 389 },
  { date: '2026-10-15', visits: 380 },
  { date: '2026-10-16', visits: 400 },
  { date: '2026-10-17', visits: 391 },
  { date: '2026-10-18', visits: 412 },
  { date: '2026-10-19', visits: 461 },
  { date: '2026-10-20', visits: 501 },
  { date: '2026-10-21', visits: 509 },
  { date: '2026-10-22', visits: 487 },
  { date: '2026-10-23', visits: 483 },
  { date: '2026-10-24', visits: 443 },
  { date: '2026-10-25', visits: 428 },
  { date: '2026-10-26', visits: 441 },
  { date: '2026-10-27', visits: 332 },
];

/** Cadastros recentes, do mais recente para o mais antigo. */
export const RECENT_SIGNUPS: readonly SignupRow[] = [
  { email: 'ana.costa@exemplo.com', createdAt: '2026-10-27', status: 'active', visits: 18 },
  { email: 'bruno.lima@exemplo.com', createdAt: '2026-10-26', status: 'pending', visits: 3 },
  { email: 'carla.mendes@exemplo.com', createdAt: '2026-10-25', status: 'active', visits: 27 },
  { email: 'diego.alves@exemplo.com', createdAt: '2026-10-24', status: 'inactive', visits: 0 },
  { email: 'elisa.rocha@exemplo.com', createdAt: '2026-10-23', status: 'active', visits: 12 },
];

/** Atividades recentes, da mais recente para a mais antiga. */
export const RECENT_ACTIVITIES: readonly Activity[] = [
  {
    id: 'activity-1',
    email: 'ana.costa@exemplo.com',
    action: 'criou uma conta.',
    occurredAt: '2026-10-27T09:42',
  },
  {
    id: 'activity-2',
    email: 'carla.mendes@exemplo.com',
    action: 'atualizou o e-mail.',
    occurredAt: '2026-10-26T18:15',
  },
  {
    id: 'activity-3',
    email: 'bruno.lima@exemplo.com',
    action: 'criou uma conta.',
    occurredAt: '2026-10-26T14:03',
  },
  {
    id: 'activity-4',
    email: 'elisa.rocha@exemplo.com',
    action: 'alterou a senha.',
    occurredAt: '2026-10-25T11:27',
  },
  {
    id: 'activity-5',
    email: 'carla.mendes@exemplo.com',
    action: 'criou uma conta.',
    occurredAt: '2026-10-25T08:50',
  },
];

/**
 * Tudo o que o dashboard mostra, de uma vez. Ponto único para trocar os mocks
 * por dados reais num projeto derivado.
 */
export function getDashboardData(): DashboardData {
  return {
    metrics: DASHBOARD_METRICS,
    visits: VISITS_SERIES,
    signups: RECENT_SIGNUPS,
    activities: RECENT_ACTIVITIES,
  };
}
