'use client';

import { Alert } from '@projeto-web/ui';
import { usePathname } from 'next/navigation';
import { useCallback, useState, type ReactNode } from 'react';
import { TopBar } from './TopBar';
import styles from './PrivateShell.module.css';

export interface PrivateShellProps {
  children: ReactNode;
}

/**
 * Moldura da área logada: top bar (`<header>`) e `<main>` com a página. Guarda o
 * erro ao sair: o Alert aparece no topo do `<main>` e some na próxima navegação
 * ou na próxima tentativa de sair (o estado "Saindo" mora no `UserMenu`).
 */
export function PrivateShell({ children }: PrivateShellProps) {
  const pathname = usePathname();
  const [signOutFailed, setSignOutFailed] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);

  // Mudou de rota: o erro da saída anterior não vale mais para a página nova.
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setSignOutFailed(false);
  }

  const handleSignOutStart = useCallback(() => setSignOutFailed(false), []);
  const handleSignOutError = useCallback(() => setSignOutFailed(true), []);

  return (
    <div className={styles.shell}>
      <TopBar onSignOutStart={handleSignOutStart} onSignOutError={handleSignOutError} />
      <main className={styles.main}>
        {signOutFailed && (
          <Alert variant="error" className={styles.alert}>
            Não foi possível sair agora. Tente novamente em instantes.
          </Alert>
        )}
        {children}
      </main>
    </div>
  );
}
