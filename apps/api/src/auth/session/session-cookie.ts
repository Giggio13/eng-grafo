import type { CookieOptions } from 'express';
import type { Env } from '../../config/env.schema';

/** Validade da sessão: 7 dias, igual ao `expiresIn` do JWT. */
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Opções do cookie da sessão. As de limpeza (`clearSessionCookieOptions`)
 * repetem os mesmos atributos para o navegador reconhecer o cookie no logout.
 */
export function sessionCookieOptions(nodeEnv: Env['NODE_ENV']): CookieOptions {
  return {
    ...clearSessionCookieOptions(nodeEnv),
    maxAge: SESSION_MAX_AGE_MS,
  };
}

/** Opções para `res.clearCookie` no logout: as mesmas do cookie, sem `maxAge`. */
export function clearSessionCookieOptions(nodeEnv: Env['NODE_ENV']): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: nodeEnv === 'production',
    path: '/',
  };
}
