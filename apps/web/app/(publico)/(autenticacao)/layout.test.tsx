import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AuthLayout from './layout';

const { getSessionMock, redirectMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  redirectMock: vi.fn((url: string) => {
    // Como o `redirect()` do Next: lança e interrompe a renderização.
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

vi.mock('../../../lib/api/session', () => ({ getSession: getSessionMock }));
vi.mock('next/navigation', () => ({ redirect: redirectMock }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function renderLayout() {
  const ui = await AuthLayout({ children: <p>Conteúdo da tela</p> });
  return render(ui);
}

function expectFrame() {
  const main = screen.getByRole('main');
  const logoLink = within(main).getByRole('link', { name: 'Projeto Web' });
  expect(logoLink.getAttribute('href')).toBe('/');
  expect(within(main).getByText('Conteúdo da tela')).toBeDefined();
}

describe('AuthLayout', () => {
  it('redireciona para /dashboard quem já tem sessão', async () => {
    getSessionMock.mockResolvedValue({ id: 'u1', email: 'ana@exemplo.com' });

    await expect(renderLayout()).rejects.toThrow('NEXT_REDIRECT:/dashboard');
    expect(redirectMock).toHaveBeenCalledWith('/dashboard');
  });

  it('sem sessão, mostra o main com o logo e a tela', async () => {
    getSessionMock.mockResolvedValue(null);

    await renderLayout();

    expect(redirectMock).not.toHaveBeenCalled();
    expectFrame();
  });

  it('com a api fora do ar, mostra a tela em vez de quebrar', async () => {
    getSessionMock.mockRejectedValue(new Error('fetch failed'));

    await renderLayout();

    expect(redirectMock).not.toHaveBeenCalled();
    expectFrame();
  });
});
