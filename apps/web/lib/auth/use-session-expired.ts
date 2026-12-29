'use client';

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { isApiError } from '../api/errors';
import { useSession } from '../api/session-context';
import { LOGIN_PATH } from './private-routes';

/**
 * "Sessão expirada durante o uso" (design/telas/04-layout-privado.md): devolve
 * uma função para o `catch` das chamadas da área privada. Num 401, zera o
 * usuário, leva a `/login` e devolve `true` (quem chamou não mostra Alert);
 * para qualquer outro erro, devolve `false`.
 */
export function useHandleSessionExpired(): (error: unknown) => boolean {
  const router = useRouter();
  const { setUser } = useSession();

  return useCallback(
    (error: unknown) => {
      if (!isApiError(error) || error.status !== 401) {
        return false;
      }
      setUser(null);
      router.replace(LOGIN_PATH);
      // Relê os server components sem o cookie (o layout privado confere a sessão).
      router.refresh();
      return true;
    },
    [router, setUser],
  );
}
