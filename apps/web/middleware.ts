import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME } from '@projeto-web/shared';
import { isPrivatePath, LOGIN_PATH } from './lib/auth/private-routes';

/**
 * Guarda das rotas privadas: só confere se o cookie de sessão existe, sem
 * chamar a api. A validade da sessão é confirmada pelo layout `(privado)`.
 */
export function middleware(request: NextRequest) {
  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (isPrivatePath(request.nextUrl.pathname) && !hasSessionCookie) {
    return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/perfil/:path*'],
};
