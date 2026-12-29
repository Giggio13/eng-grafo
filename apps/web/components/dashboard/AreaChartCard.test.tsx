import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AreaChartCard } from './AreaChartCard';

/** O jsdom não tem `ResizeObserver`, que o `ResponsiveContainer` do recharts usa. */
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

/** `matchMedia` falso: casam só as media queries listadas. */
function mockMatchMedia(matchingQueries: string[]) {
  const matchMedia = vi.fn((query: string) => ({
    matches: matchingQueries.includes(query),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.stubGlobal('matchMedia', matchMedia);
  return matchMedia;
}

const DATA = [
  { date: '2026-10-25', value: 428 },
  { date: '2026-10-26', value: 441 },
  { date: '2026-10-27', value: 332 },
];

const SUMMARY = 'Total de 1.201 visitas entre 25/10/2026 e 27/10/2026.';

function renderCard(data = DATA) {
  return render(
    <AreaChartCard
      title="Visitas nos últimos 30 dias"
      titleId="visits-chart-title"
      description="Total diário de visitas."
      data={data}
      seriesLabel="Visitas"
      summary={SUMMARY}
    />,
  );
}

function getChartContainer(container: HTMLElement) {
  return container.querySelector<HTMLElement>('[data-animation]');
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('AreaChartCard', () => {
  it('é uma seção nomeada pelo h2, com a descrição e o resumo oculto logo depois', () => {
    mockMatchMedia([]);
    renderCard();

    const section = screen.getByRole('region', { name: 'Visitas nos últimos 30 dias' });
    const heading = screen.getByRole('heading', { level: 2, name: 'Visitas nos últimos 30 dias' });
    expect(heading.id).toBe('visits-chart-title');
    expect(section.getAttribute('aria-labelledby')).toBe('visits-chart-title');

    const description = screen.getByText('Total diário de visitas.');
    const summary = screen.getByText(SUMMARY);
    expect(summary.classList.contains('visually-hidden')).toBe(true);
    expect(description.parentElement?.nextElementSibling).toBe(summary);
  });

  it('o contêiner do gráfico é aria-hidden e vem depois do resumo', () => {
    mockMatchMedia([]);
    const { container } = renderCard();

    const chart = getChartContainer(container);
    expect(chart?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText(SUMMARY).nextElementSibling).toBe(chart);
  });

  it('consulta o breakpoint lg para os rótulos do eixo X', () => {
    const matchMedia = mockMatchMedia(['(min-width: 1024px)']);
    renderCard();

    expect(matchMedia).toHaveBeenCalledWith('(min-width: 1024px)');
  });

  it('anima a entrada por padrão e desliga a animação com reduced motion', () => {
    mockMatchMedia([]);
    const { container, unmount } = renderCard();
    expect(getChartContainer(container)?.dataset.animation).toBe('on');
    unmount();

    mockMatchMedia(['(prefers-reduced-motion: reduce)']);
    const reduced = renderCard();
    expect(getChartContainer(reduced.container)?.dataset.animation).toBe('off');
  });

  it('com a série vazia, mostra "Sem dados no período." no lugar do gráfico e do resumo', () => {
    mockMatchMedia([]);
    const { container } = renderCard([]);

    const empty = screen.getByText('Sem dados no período.');
    expect(empty.classList.contains('caption')).toBe(true);
    expect(getChartContainer(container)).toBeNull();
    expect(screen.queryByText(SUMMARY)).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Visitas nos últimos 30 dias' })).toBeTruthy();
  });
});
