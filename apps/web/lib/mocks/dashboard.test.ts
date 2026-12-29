import { describe, expect, it } from 'vitest';
import {
  DASHBOARD_METRICS,
  RECENT_ACTIVITIES,
  RECENT_SIGNUPS,
  VISITS_SERIES,
  getDashboardData,
} from './dashboard';

describe('mocks do dashboard', () => {
  it('tem as 4 métricas da tela 06, na ordem', () => {
    expect(DASHBOARD_METRICS.map(({ label, value, change }) => [label, value, change])).toEqual([
      ['Visitas', 12480, 8.2],
      ['Novos cadastros', 342, 12.5],
      ['Taxa de conversão', 2.74, -0.4],
      ['Sessões ativas', 87, 3.1],
    ]);
    expect(DASHBOARD_METRICS.find((metric) => metric.id === 'conversion')?.format).toBe('percent');
  });

  it('a série tem 30 dias consecutivos, de 28/09/2026 a 27/10/2026', () => {
    expect(VISITS_SERIES).toHaveLength(30);
    expect(VISITS_SERIES[0]?.date).toBe('2026-09-28');
    expect(VISITS_SERIES.at(-1)?.date).toBe('2026-10-27');

    const oneDay = 24 * 60 * 60 * 1000;
    VISITS_SERIES.slice(1).forEach((point, index) => {
      const previous = VISITS_SERIES[index]!;
      const gap = Date.parse(`${point.date}T00:00:00Z`) - Date.parse(`${previous.date}T00:00:00Z`);
      expect(gap).toBe(oneDay);
    });
  });

  it('a soma da série é o valor da métrica "Visitas" (12.480)', () => {
    const total = VISITS_SERIES.reduce((sum, point) => sum + point.visits, 0);

    expect(total).toBe(12480);
    expect(DASHBOARD_METRICS.find((metric) => metric.id === 'visits')?.value).toBe(total);
  });

  it('o mínimo é 321 em 11/10 e o máximo é 509 em 21/10', () => {
    const sorted = [...VISITS_SERIES].sort((a, b) => a.visits - b.visits);

    expect(sorted[0]).toEqual({ date: '2026-10-11', visits: 321 });
    expect(sorted.at(-1)).toEqual({ date: '2026-10-21', visits: 509 });
    expect(sorted[1]!.visits).toBeGreaterThan(321);
    expect(sorted.at(-2)!.visits).toBeLessThan(509);
  });

  it('os 5 registros vêm do mais recente para o mais antigo', () => {
    const rows = RECENT_SIGNUPS.map(({ email, createdAt, status, visits }) => [
      email,
      createdAt,
      status,
      visits,
    ]);
    expect(rows).toEqual([
      ['ana.costa@exemplo.com', '2026-10-27', 'active', 18],
      ['bruno.lima@exemplo.com', '2026-10-26', 'pending', 3],
      ['carla.mendes@exemplo.com', '2026-10-25', 'active', 27],
      ['diego.alves@exemplo.com', '2026-10-24', 'inactive', 0],
      ['elisa.rocha@exemplo.com', '2026-10-23', 'active', 12],
    ]);
  });

  it('as 5 atividades vêm da mais recente para a mais antiga, com ids únicos', () => {
    const items = RECENT_ACTIVITIES.map(({ email, action, occurredAt }) => [
      email,
      action,
      occurredAt,
    ]);
    expect(items).toEqual([
      ['ana.costa@exemplo.com', 'criou uma conta.', '2026-10-27T09:42'],
      ['carla.mendes@exemplo.com', 'atualizou o e-mail.', '2026-10-26T18:15'],
      ['bruno.lima@exemplo.com', 'criou uma conta.', '2026-10-26T14:03'],
      ['elisa.rocha@exemplo.com', 'alterou a senha.', '2026-10-25T11:27'],
      ['carla.mendes@exemplo.com', 'criou uma conta.', '2026-10-25T08:50'],
    ]);
    const ids = new Set(RECENT_ACTIVITIES.map((activity) => activity.id));
    expect(ids.size).toBe(RECENT_ACTIVITIES.length);
  });

  it('getDashboardData() devolve todos os mocks de uma vez', () => {
    expect(getDashboardData()).toEqual({
      metrics: DASHBOARD_METRICS,
      visits: VISITS_SERIES,
      signups: RECENT_SIGNUPS,
      activities: RECENT_ACTIVITIES,
    });
  });
});
