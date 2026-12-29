import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Spinner } from './Spinner';

afterEach(() => {
  cleanup();
});

describe('Spinner', () => {
  it('isolado, anuncia o carregamento com o texto padrão', () => {
    render(<Spinner />);

    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Carregando…');
    expect(status.querySelector('.visually-hidden')?.textContent).toBe('Carregando…');
  });

  it('usa o texto passado pela tela', () => {
    render(<Spinner label="Salvando…" />);

    expect(screen.getByRole('status').textContent).toBe('Salvando…');
  });

  it('aplica o tamanho padrão md e aceita sm', () => {
    const { container, rerender } = render(<Spinner decorative />);
    const circle = () => container.firstElementChild as HTMLElement;

    expect(circle().classList.contains('md')).toBe(true);

    rerender(<Spinner decorative size="sm" />);
    expect(circle().classList.contains('sm')).toBe(true);
    expect(circle().classList.contains('md')).toBe(false);
  });

  it('decorativo fica aria-hidden e sem role="status"', () => {
    const { container } = render(<Spinner decorative />);

    expect(screen.queryByRole('status')).toBeNull();
    expect((container.firstElementChild as HTMLElement).getAttribute('aria-hidden')).toBe('true');
    expect(container.textContent).toBe('');
  });
});
