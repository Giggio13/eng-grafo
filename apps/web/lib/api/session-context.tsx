'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { AuthUser } from '@projeto-web/shared';
import { getSessionUser, logout } from './auth';

export type SessionStatus = 'authenticated' | 'unauthenticated';

export interface SessionContextValue {
  user: AuthUser | null;
  status: SessionStatus;
  /** Relê a sessão na api (401 → deslogado); erros de rede sobem e mantêm o usuário. */
  refresh: () => Promise<AuthUser | null>;
  /** Atualização local (login, registro, troca de e-mail). */
  setUser: (user: AuthUser | null) => void;
  /** Encerra a sessão na api e zera o usuário; em erro, mantém e relança. */
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export interface SessionProviderProps {
  /** Usuário que o servidor já leu com `getSession()`; não há fetch na montagem. */
  initialUser: AuthUser | null;
  children: ReactNode;
}

export function SessionProvider({ initialUser, children }: SessionProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(initialUser);

  const refresh = useCallback(async () => {
    const current = await getSessionUser();
    setUser(current);
    return current;
  }, []);

  const signOut = useCallback(async () => {
    await logout();
    setUser(null);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      status: user ? 'authenticated' : 'unauthenticated',
      refresh,
      setUser,
      signOut,
    }),
    [user, refresh, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}
