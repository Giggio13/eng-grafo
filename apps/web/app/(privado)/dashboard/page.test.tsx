import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardPage, { metadata } from './page';

/** O jsdom não tem `ResizeObserver`, que o `ResponsiveContainer` do recharts usa. */
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })),
  );
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

function region(name: string) {
  return screen.getByRole('region', { name });
}

describe('DashboardPage', () => {
  it('define o título do documento', () => {
    expect(metadata.title).toBe('Dashboard · Projeto Web');
  });

  it('tem o h1 "Dashboard", a descrição e as seções com h2 na ordem da tela', () => {
    render(<DashboardPage />);

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      'Dashboard',
    ]);
    expect(screen.getByText('Resumo de exemplo com dados ilustrativos.')).toBeDefined();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Métricas do período',
      'Visitas nos últimos 30 dias',
      'Atividades recentes',
      'Registros recentes',
    ]);
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Visitas',
      'Novos cadastros',
      'Taxa de conversão',
      'Sessões ativas',
    ]);
  });

  it('mostra os valores dos mocks formatados em pt-BR', () => {
    render(<DashboardPage />);

    const metrics = region('Métricas do período');
    for (const value of ['12.480', '342', '2,74%', '87']) {
      expect(within(metrics).getByText(value)).toBeDefined();
    }
    expect(metrics.textContent).toContain('Aumento de 8,2%');
    expect(metrics.textContent).toContain('Queda de 0,4%');

    expect(
      within(region('Visitas nos últimos 30 dias')).getByText(
        'Total de 12.480 visitas entre 28/09/2026 e 27/10/2026. ' +
          'Mínimo de 321 em 11/10/2026 e máximo de 509 em 21/10/2026.',
      ),
    ).toBeDefined();

    const activities = within(region('Atividades recentes')).getAllByRole('listitem');
    expect(activities).toHaveLength(5);
    expect(activities[0]?.textContent).toContain('ana.costa@exemplo.com criou uma conta.');
    expect(activities[0]?.querySelector('time')?.getAttribute('dateTime')).toBe('2026-10-27T09:42');

    const table = screen.getByRole('table', { name: 'Registros recentes' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((row) => row.querySelector('td')?.textContent)).toEqual([
      'ana.costa@exemplo.com',
      'bruno.lima@exemplo.com',
      'carla.mendes@exemplo.com',
      'diego.alves@exemplo.com',
      'elisa.rocha@exemplo.com',
    ]);
    expect(rows[0]?.textContent).toContain('27/10/2026');
    expect(rows[1]?.textContent).toContain('Pendente');
  });

  it('o contêiner de rolagem da tabela é o único elemento focável do conteúdo', () => {
    const { container } = render(<DashboardPage />);

    const focusable = container.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    expect(focusable).toHaveLength(1);
    expect(focusable[0]?.getAttribute('role')).toBe('region');
    expect(focusable[0]?.getAttribute('aria-labelledby')).toBe('signups-card-title');
  });

  it('não chama a api', () => {
    render(<DashboardPage />);

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
