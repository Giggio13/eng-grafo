import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Alert, type AlertVariant } from './Alert';

afterEach(() => {
  cleanup();
});

describe('Alert', () => {
  it.each<[AlertVariant, 'alert' | 'status']>([
    ['success', 'status'],
    ['error', 'alert'],
    ['warning', 'alert'],
    ['info', 'status'],
  ])('%s usa role="%s"', (variant, role) => {
    render(<Alert variant={variant}>Mensagem</Alert>);

    const alert = screen.getByRole(role);
    expect(alert.textContent).toBe('Mensagem');
    expect(alert.classList.contains(variant)).toBe(true);
  });

  it('mostra o título opcional antes da mensagem', () => {
    render(
      <Alert variant="error" title="Não foi possível entrar">
        Confira o e-mail e a senha.
      </Alert>,
    );

    const alert = screen.getByRole('alert');
    expect(alert.querySelector('.title')?.textContent).toBe('Não foi possível entrar');
    expect(alert.querySelector('.message')?.textContent).toBe('Confira o e-mail e a senha.');
  });

  it('sem título, renderiza só a mensagem', () => {
    render(<Alert variant="success">Perfil salvo.</Alert>);

    expect(screen.getByRole('status').querySelector('.title')).toBeNull();
  });
});
