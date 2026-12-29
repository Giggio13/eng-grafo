import { cleanup, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

afterEach(cleanup);

/**
 * Regressão: enviado antes da hidratação, o formulário fazia um GET nativo para
 * a própria página (com a senha na URL) e o cadastro/login não acontecia.
 */
describe.each([
  ['RegisterForm', RegisterForm, 'Criar conta'],
  ['LoginForm', LoginForm, 'Entrar'],
])('%s antes e depois da hidratação', (_, Form, rotulo) => {
  it('no HTML do servidor o envio usa POST e o botão fica desabilitado', () => {
    const html = renderToString(<Form />);
    const form = /<form[^>]*>/.exec(html)?.[0] ?? '';
    const botao = /<button[^>]*type="submit"[^>]*>/.exec(html)?.[0] ?? '';
    expect(form).toContain('method="post"');
    expect(botao).toMatch(/\sdisabled(="")?/);
  });

  it('depois de hidratado o botão fica habilitado', () => {
    render(<Form />);
    expect((screen.getByRole('button', { name: rotulo }) as HTMLButtonElement).disabled).toBe(false);
  });
});
