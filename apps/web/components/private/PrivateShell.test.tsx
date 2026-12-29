import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../../lib/api/session-context';
import { PrivateShell } from './PrivateShell';

const { logoutMock, pathnameMock, pushMock, replaceMock, refreshMock } = vi.hoisted(() => ({
  logoutMock: vi.fn(),
  pathnameMock: vi.fn(() => '/dashboard'),
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock('../../lib/api/auth', () => ({ logout: logoutMock, getSessionUser: vi.fn() }));
vi.mock('next/navigation', () => ({
  usePathname: pathnameMock,
  useRouter: () => ({ push: pushMock, replace: replaceMock, refresh: refreshMock }),
}));

const ERROR_TEXT = 'Não foi possível sair agora. Tente novamente em instantes.';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  pathnameMock.mockImplementation(() => '/dashboard');
});

function shell() {
  return (
    <SessionProvider initialUser={{ id: 'u1', email: 'maria.silva@exemplo.com' }}>
      <PrivateShell>
        <h1>Conteúdo da página</h1>
      </PrivateShell>
    </SessionProvider>
  );
}

function clickSignOut() {
  fireEvent.click(screen.getByRole('button', { name: 'Menu do usuário' }));
  fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Sair' }));
}

async function failSignOut() {
  logoutMock.mockRejectedValueOnce(new Error('fetch failed'));
  clickSignOut();
  return screen.findByRole('alert');
}

describe('PrivateShell', () => {
  it('renderiza a top bar e o main com a página, sem Alert', () => {
    render(shell());

    expect(screen.getByRole('banner')).toBeDefined();
    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { name: 'Conteúdo da página' })).toBeDefined();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('erro ao sair mostra o Alert do design no topo do main, antes do conteúdo', async () => {
    render(shell());

    const alert = await failSignOut();

    expect(alert.textContent).toBe(ERROR_TEXT);
    const main = screen.getByRole('main');
    expect(main.contains(alert)).toBe(true);
    expect(main.firstElementChild).toBe(alert);
    const heading = within(main).getByRole('heading', { name: 'Conteúdo da página' });
    expect(alert.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('o Alert some ao mudar de rota', async () => {
    const { rerender } = render(shell());
    await failSignOut();

    pathnameMock.mockImplementation(() => '/perfil');
    rerender(shell());

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('o Alert some numa nova tentativa de sair', async () => {
    render(shell());
    await failSignOut();

    logoutMock.mockReturnValue(new Promise(() => {}));
    clickSignOut();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Saindo…');
  });

  it('a nova tentativa que também falha mostra o Alert de novo', async () => {
    render(shell());
    await failSignOut();

    const alert = await failSignOut();

    expect(alert.textContent).toBe(ERROR_TEXT);
    await waitFor(() => expect(logoutMock).toHaveBeenCalledTimes(2));
  });
});
