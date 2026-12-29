import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MainNav } from './MainNav';

const { pathnameMock } = vi.hoisted(() => ({ pathnameMock: vi.fn(() => '/dashboard') }));

vi.mock('next/navigation', () => ({ usePathname: pathnameMock }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderAt(pathname: string) {
  pathnameMock.mockReturnValue(pathname);
  render(<MainNav />);
  const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
  return {
    nav,
    dashboard: within(nav).getByRole('link', { name: 'Dashboard' }),
    profile: within(nav).getByRole('link', { name: 'Perfil' }),
  };
}

describe('MainNav', () => {
  it('é o landmark "Navegação principal" com a lista de links Dashboard e Perfil', () => {
    const { nav, dashboard, profile } = renderAt('/dashboard');

    const items = within(nav).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toBe('Dashboard');
    expect(items[1]?.textContent).toBe('Perfil');
    expect(dashboard.getAttribute('href')).toBe('/dashboard');
    expect(profile.getAttribute('href')).toBe('/perfil');
  });

  it('em /dashboard, só o Dashboard tem aria-current="page"', () => {
    const { dashboard, profile } = renderAt('/dashboard');

    expect(dashboard.getAttribute('aria-current')).toBe('page');
    expect(profile.hasAttribute('aria-current')).toBe(false);
  });

  it('em /perfil, só o Perfil tem aria-current="page"', () => {
    const { dashboard, profile } = renderAt('/perfil');

    expect(profile.getAttribute('aria-current')).toBe('page');
    expect(dashboard.hasAttribute('aria-current')).toBe(false);
  });

  it('em um subcaminho (/perfil/algo), o Perfil continua ativo', () => {
    const { dashboard, profile } = renderAt('/perfil/algo');

    expect(profile.getAttribute('aria-current')).toBe('page');
    expect(dashboard.hasAttribute('aria-current')).toBe(false);
  });

  it('em /perfilx, nenhum link fica ativo', () => {
    const { dashboard, profile } = renderAt('/perfilx');

    expect(dashboard.hasAttribute('aria-current')).toBe(false);
    expect(profile.hasAttribute('aria-current')).toBe(false);
  });
});
