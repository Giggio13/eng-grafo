// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { config, middleware } from './middleware';

const ORIGIN = 'http://localhost:3000';

function request(pathname: string, cookie?: string) {
  return new NextRequest(new URL(pathname, ORIGIN), {
    headers: cookie === undefined ? undefined : { cookie },
  });
}

function expectRedirectToLogin(response: Response) {
  expect(response.status).toBe(307);
  expect(response.headers.get('location')).toBe(`${ORIGIN}/login`);
}

function expectNext(response: Response) {
  expect(response.status).toBe(200);
  expect(response.headers.get('location')).toBeNull();
  expect(response.headers.get('x-middleware-next')).toBe('1');
}

describe('middleware', () => {
  it.each(['/dashboard', '/perfil', '/perfil/x', '/dashboard/relatorio'])(
    'sem o cookie de sessão, %s redireciona para /login',
    (pathname) => {
      expectRedirectToLogin(middleware(request(pathname)));
    },
  );

  it('com o cookie de sessão vazio, redireciona para /login', () => {
    expectRedirectToLogin(middleware(request('/dashboard', 'session=')));
  });

  it('com outro cookie, mas sem o de sessão, redireciona para /login', () => {
    expectRedirectToLogin(middleware(request('/perfil', 'outro=valor')));
  });

  it.each(['/dashboard', '/perfil', '/perfil/x'])('com o cookie de sessão, %s segue', (pathname) => {
    expectNext(middleware(request(pathname, 'session=token-jwt')));
  });

  it('rotas públicas seguem mesmo sem cookie', () => {
    expectNext(middleware(request('/login')));
  });

  it('o matcher cobre /dashboard e /perfil com subcaminhos', () => {
    expect(config.matcher).toEqual(['/dashboard/:path*', '/perfil/:path*']);
  });
});
