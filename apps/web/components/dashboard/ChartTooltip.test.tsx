import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ChartTooltip } from './ChartTooltip';

afterEach(() => {
  cleanup();
});

describe('ChartTooltip', () => {
  it('mostra a data dd/mm/aaaa e o valor formatado com o nome da série', () => {
    render(<ChartTooltip date="2026-10-21" value={1234} seriesLabel="Visitas" />);

    const date = screen.getByText('21/10/2026');
    const value = screen.getByText('Visitas: 1.234');
    expect(date.nextElementSibling).toBe(value);
  });
});
