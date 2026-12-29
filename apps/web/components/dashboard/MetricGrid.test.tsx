import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MetricGrid, type MetricGridItem } from './MetricGrid';

afterEach(() => {
  cleanup();
});

const METRICS: MetricGridItem[] = [
  { id: 'visits', label: 'Visitas', value: '12.480', change: 8.2 },
  { id: 'signups', label: 'Novos cadastros', value: '342', change: 12.5 },
  { id: 'conversion', label: 'Taxa de conversão', value: '2,74%', change: -0.4 },
  { id: 'active-sessions', label: 'Sessões ativas', value: '87', change: 3.1 },
];

describe('MetricGrid', () => {
  it('é uma seção nomeada pelo h2 oculto "Métricas do período"', () => {
    render(<MetricGrid metrics={METRICS} />);

    const section = screen.getByRole('region', { name: 'Métricas do período' });
    const heading = within(section).getByRole('heading', {
      level: 2,
      name: 'Métricas do período',
    });
    expect(heading.classList.contains('visually-hidden')).toBe(true);
    expect(section.getAttribute('aria-labelledby')).toBe(heading.id);
  });

  it('mostra os cards na ordem recebida, com valor e variação', () => {
    render(<MetricGrid metrics={METRICS} />);

    const labels = screen
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent);
    expect(labels).toEqual(['Visitas', 'Novos cadastros', 'Taxa de conversão', 'Sessões ativas']);
    expect(screen.getByText('2,74%')).toBeTruthy();
    expect(screen.getByText('Queda de', { exact: false })).toBeTruthy();
    expect(screen.getAllByText('Aumento de', { exact: false })).toHaveLength(3);
  });

  it('aceita outro título acessível', () => {
    render(<MetricGrid metrics={METRICS.slice(0, 1)} title="Indicadores" />);

    expect(screen.getByRole('region', { name: 'Indicadores' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(1);
  });
});
