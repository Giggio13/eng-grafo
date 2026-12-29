import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MetricCard } from './MetricCard';

afterEach(() => {
  cleanup();
});

function getTrend(container: HTMLElement) {
  const trend = container.querySelector('[data-trend]');
  if (!trend) throw new Error('variação não encontrada');
  return trend as HTMLElement;
}

describe('MetricCard', () => {
  it('mostra o rótulo como h3 caption e o valor em estilo metric logo abaixo', () => {
    render(<MetricCard label="Visitas" value="12.480" change={8.2} />);

    const heading = screen.getByRole('heading', { level: 3, name: 'Visitas' });
    expect(heading.classList.contains('caption')).toBe(true);
    const value = screen.getByText('12.480');
    expect(value.tagName).toBe('P');
    expect(value.classList.contains('metric')).toBe(true);
    expect(heading.nextElementSibling).toBe(value);
  });

  it('variação positiva: seta ▲ oculta, prefixo "Aumento de" e sentido de aumento', () => {
    const { container } = render(<MetricCard label="Visitas" value="12.480" change={8.2} />);

    const trend = getTrend(container);
    expect(trend.dataset.trend).toBe('up');
    const arrow = trend.querySelector('[aria-hidden="true"]');
    expect(arrow?.textContent).toBe('▲');
    const prefix = trend.querySelector('.visually-hidden');
    expect(prefix?.textContent?.trim()).toBe('Aumento de');
    expect(trend.textContent).toBe('▲ Aumento de 8,2%');
    expect(trend.parentElement?.textContent).toBe(
      '▲ Aumento de 8,2% em relação aos 30 dias anteriores',
    );
  });

  it('variação negativa: seta ▼, prefixo "Queda de" e o percentual sem sinal', () => {
    const { container } = render(
      <MetricCard label="Taxa de conversão" value="2,74%" change={-0.4} />,
    );

    const trend = getTrend(container);
    expect(trend.dataset.trend).toBe('down');
    expect(trend.querySelector('[aria-hidden="true"]')?.textContent).toBe('▼');
    expect(trend.querySelector('.visually-hidden')?.textContent?.trim()).toBe('Queda de');
    expect(trend.textContent).toBe('▼ Queda de 0,4%');
  });

  it('aceita outro complemento da variação', () => {
    render(
      <MetricCard
        label="Visitas"
        value="12.480"
        change={1}
        comparisonLabel="em relação à semana anterior"
      />,
    );

    expect(screen.getByText('em relação à semana anterior')).toBeTruthy();
    expect(screen.queryByText('em relação aos 30 dias anteriores')).toBeNull();
  });
});
