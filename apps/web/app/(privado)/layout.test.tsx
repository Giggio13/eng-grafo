import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PrivateLayout from './layout';

const { getSessionMock, redirectMock, pushMock, replaceMock, refreshMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  redirectMock: vi.fn((url: string) => {
    // Como o `redirect()` do Next: lança e interrompe a renderização.
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock('../../lib/api/session', () => ({ getSession: getSessionMock }));
vi.mock('next/navigation', () => ({
  redirect: redirectMock,
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: pushMock, replace: replaceMock, refresh: refreshMock }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function renderLayout() {
  const ui = await PrivateLayout({ children: <p>Conteúdo da página</p> });
  return render(ui);
}

describe('PrivateLayout', () => {
  it('sem sessão, redireciona para /login sem renderizar a top bar', async () => {
    getSessionMock.mockResolvedValue(null);

    await expect(renderLayout()).rejects.toThrow('NEXT_REDIRECT:/login');
    expect(redirectMock).toHaveBeenCalledWith('/login');
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.queryByText('Conteúdo da página')).toBeNull();
  });

  it('com sessão, renderiza a top bar com o e-mail no menu, o main e a página', async () => {
    getSessionMock.mockResolvedValue({ id: 'u1', email: 'ana@exemplo.com' });

    await renderLayout();

    expect(redirectMock).not.toHaveBeenCalled();
    const banner = screen.getByRole('banner');
    expect(within(banner).getByRole('button', { name: 'Menu do usuário' })).toBeDefined();
    expect(within(banner).getByText('ana@exemplo.com')).toBeDefined();
    const main = screen.getByRole('main');
    expect(within(main).getByText('Conteúdo da página')).toBeDefined();
  });

  it('com a api fora do ar, propaga o erro de getSession()', async () => {
    getSessionMock.mockRejectedValue(new Error('fetch failed'));

    await expect(renderLayout()).rejects.toThrow('fetch failed');
    expect(redirectMock).not.toHaveBeenCalled();
    expect(screen.queryByRole('banner')).toBeNull();
  });
});
