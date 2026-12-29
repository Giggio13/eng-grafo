import { cookies } from 'next/headers';
import { cache } from 'react';
import { SESSION_COOKIE_NAME, sessionResponseSchema, type AuthUser } from '@projeto-web/shared';
import { apiRequest } from './client';
import { isApiError } from './errors';

/**
 * Usuário logado para Server Components, layouts e route handlers. Sem cookie
 * ou com sessão inválida (401) devolve `null`; rede e 5xx são relançados, para
 * não confundir api fora do ar com "não logado". O `cache()` faz uma única
 * requisição por renderização (layout + página).
 *
 * Só para o servidor: depende de `next/headers` e não é reexportado no `index`.
 */
export const getSession = cache(async (): Promise<AuthUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  try {
    const { user } = await apiRequest('/auth/session', {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` },
      schema: sessionResponseSchema,
    });
    return user;
  } catch (error) {
    if (isApiError(error) && error.status === 401) {
      return null;
    }
    throw error;
  }
});
