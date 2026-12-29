/** Rotas da área logada; protegidas pelo `middleware.ts` e pelo layout `(privado)`. */
export const PRIVATE_ROUTES = ['/dashboard', '/perfil'] as const;

export type PrivateRoute = (typeof PRIVATE_ROUTES)[number];

/** Para onde vai quem chega a uma rota privada sem sessão. */
export const LOGIN_PATH = '/login';

/** `pathname` é igual a `href` ou fica abaixo dele (`/perfil/algo`), mas não `/perfilx`. */
export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_ROUTES.some((route) => isActivePath(pathname, route));
}
