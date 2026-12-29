import { describe, expect, it } from 'vitest';
import { isActivePath, isPrivatePath, LOGIN_PATH, PRIVATE_ROUTES } from './private-routes';

describe('private-routes', () => {
  it('lista as rotas privadas e o caminho do login', () => {
    expect(PRIVATE_ROUTES).toEqual(['/dashboard', '/perfil']);
    expect(LOGIN_PATH).toBe('/login');
  });

  it.each(['/dashboard', '/perfil', '/dashboard/relatorio', '/perfil/algo'])('%s é privada', (pathname) => {
    expect(isPrivatePath(pathname)).toBe(true);
  });

  it.each(['/', '/login', '/registro', '/dashboards', '/perfil-publico'])('%s não é privada', (pathname) => {
    expect(isPrivatePath(pathname)).toBe(false);
  });

  it('isActivePath aceita o caminho exato e os subcaminhos', () => {
    expect(isActivePath('/dashboard', '/dashboard')).toBe(true);
    expect(isActivePath('/perfil', '/perfil')).toBe(true);
    expect(isActivePath('/perfil/algo', '/perfil')).toBe(true);
  });

  it('isActivePath recusa outras rotas e prefixos sem barra', () => {
    expect(isActivePath('/perfil', '/dashboard')).toBe(false);
    expect(isActivePath('/dashboards', '/dashboard')).toBe(false);
    expect(isActivePath('/', '/dashboard')).toBe(false);
  });
});
