import { Logo, logoLinkClassName } from '@projeto-web/ui';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { getSession } from '../../../lib/api/session';
import styles from './layout.module.css';

/**
 * Com a api fora do ar (`getSession()` lança), a tela é mostrada mesmo assim:
 * o erro aparece no envio do formulário.
 */
async function hasSession(): Promise<boolean> {
  try {
    return (await getSession()) !== null;
  } catch {
    return false;
  }
}

/** Moldura de `/login` e `/registro`; quem já tem sessão vai para o dashboard. */
export default async function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  // O `redirect()` lança; fica fora do try/catch de `hasSession()`.
  if (await hasSession()) {
    redirect('/dashboard');
  }

  return (
    <main className={styles.main}>
      <Link href="/" className={logoLinkClassName()}>
        <Logo variant="full" />
      </Link>
      {children}
    </main>
  );
}
