import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../../lib/api/session-context';
import { UserMenu, type UserMenuProps } from './UserMenu';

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

const EMAIL = 'maria.silva@exemplo.com';

/** `matchMedia` falso: `desktop` diz se `(min-width: 768px)` casa. */
function mockViewport(desktop: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: desktop,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

beforeEach(() => {
  mockViewport(true);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

function renderMenu(props: UserMenuProps = {}) {
  return render(
    <SessionProvider initialUser={{ id: 'u1', email: EMAIL }}>
      <UserMenu {...props} />
    </SessionProvider>,
  );
}

function getTrigger() {
  return screen.getByRole('button', { name: 'Menu do usuário' }) as HTMLButtonElement;
}

function openMenu() {
  fireEvent.click(getTrigger());
  return screen.getByRole('menu');
}

describe('UserMenu', () => {
  it('o gatilho "Menu do usuário" mostra as iniciais e começa fechado', () => {
    renderMenu();

    const trigger = getTrigger();
    expect(trigger.textContent).toContain('MS');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.disabled).toBe(false);
  });

  it('aberto, mostra "Conectado como", o e-mail com title, Perfil e Sair', () => {
    renderMenu();

    const menu = openMenu();

    expect(within(menu).getByText('Conectado como')).toBeDefined();
    const email = within(menu).getByText(EMAIL);
    expect(email.getAttribute('title')).toBe(EMAIL);
    const profile = within(menu).getByRole('menuitem', { name: 'Perfil' });
    expect(profile.getAttribute('href')).toBe('/perfil');
    const signOut = within(menu).getByRole('menuitem', { name: 'Sair' });
    expect(signOut.tagName).toBe('BUTTON');
    const items = within(menu).getAllByRole('menuitem').map((item) => item.textContent);
    expect(items).toEqual(['Perfil', 'Sair']);
  });

  it('abaixo de 768 px, o menu também tem Dashboard antes de Perfil', () => {
    mockViewport(false);
    renderMenu();

    const menu = openMenu();

    const items = within(menu).getAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual(['Dashboard', 'Perfil', 'Sair']);
    expect(items[0]?.getAttribute('href')).toBe('/dashboard');
  });

  it('o item da rota atual tem aria-current="page"', () => {
    mockViewport(false);
    pathnameMock.mockReturnValue('/perfil/algo');
    renderMenu();

    const menu = openMenu();

    const profile = within(menu).getByRole('menuitem', { name: 'Perfil' });
    const dashboard = within(menu).getByRole('menuitem', { name: 'Dashboard' });
    expect(profile.getAttribute('aria-current')).toBe('page');
    expect(dashboard.hasAttribute('aria-current')).toBe(false);
  });

  it('escolher Perfil navega com router.push e fecha o menu', () => {
    renderMenu();

    const menu = openMenu();
    const profile = within(menu).getByRole('menuitem', { name: 'Perfil' });
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    fireEvent(profile, event);

    expect(event.defaultPrevented).toBe(true);
    expect(pushMock).toHaveBeenCalledWith('/perfil');
    expect(getTrigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('clique com Ctrl/Meta fica com o navegador, sem router.push', () => {
    renderMenu();

    const menu = openMenu();
    const profile = within(menu).getByRole('menuitem', { name: 'Perfil' });
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true });
    fireEvent(profile, event);

    expect(pushMock).not.toHaveBeenCalled();
    // O jsdom não navega; o importante é a tela não cancelar a ação nativa.
    expect(event.defaultPrevented).toBe(false);
  });

  it('Sair chama o logout, mostra "Saindo…", ocupa o gatilho e, no sucesso, vai para /login', async () => {
    let resolveLogout: () => void = () => {};
    logoutMock.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveLogout = resolve;
      }),
    );
    const onSignOutStart = vi.fn();
    renderMenu({ onSignOutStart });

    const menu = openMenu();
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Sair' }));

    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(onSignOutStart).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toBe('Saindo…');
    const trigger = getTrigger();
    expect(trigger.disabled).toBe(true);
    expect(trigger.getAttribute('aria-busy')).toBe('true');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('menu', { hidden: true }).hidden).toBe(true);

    await act(async () => {
      resolveLogout();
    });

    expect(replaceMock).toHaveBeenCalledWith('/login');
    expect(refreshMock).toHaveBeenCalled();
    // Até a navegação, o gatilho segue ocupado e com as iniciais.
    expect(getTrigger().disabled).toBe(true);
    expect(getTrigger().textContent).toContain('MS');
  });

  it('novo "Sair" durante a saída é ignorado', () => {
    logoutMock.mockReturnValue(new Promise(() => {}));
    renderMenu();

    const menu = openMenu();
    const signOut = within(menu).getByRole('menuitem', { name: 'Sair' });
    fireEvent.click(signOut);
    fireEvent.click(signOut);

    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it('no erro, o gatilho volta ao normal e o erro vai para quem mostra o Alert', async () => {
    const failure = new Error('fetch failed');
    logoutMock.mockRejectedValue(failure);
    const onSignOutError = vi.fn();
    renderMenu({ onSignOutError });

    const menu = openMenu();
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Sair' }));

    await waitFor(() => expect(onSignOutError).toHaveBeenCalledWith(failure));
    const trigger = getTrigger();
    expect(trigger.disabled).toBe(false);
    expect(trigger.hasAttribute('aria-busy')).toBe(false);
    expect(screen.getByRole('status').textContent).toBe('');
    expect(replaceMock).not.toHaveBeenCalled();
    expect(trigger.textContent).toContain('MS');
  });
});
