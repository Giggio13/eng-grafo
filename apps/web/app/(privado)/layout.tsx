import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { PrivateShell } from '../../components/private/PrivateShell';
import { LOGIN_PATH } from '../../lib/auth/private-routes';
import { SessionProvider } from '../../lib/api/session-context';
import { getSession } from '../../lib/api/session';

/**
 * Moldura de `/dashboard` e `/perfil`. O middleware já barra quem não tem o
 * cookie; aqui a sessão é confirmada na api. Se `getSession()` lançar (api
 * fora do ar, 5xx), o erro sobe para o tratamento padrão do Next: a área
 * privada não é mostrada sem sessão confirmada.
 */
export default async function PrivateLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await getSession();
  if (!user) {
    redirect(LOGIN_PATH);
  }

  return (
    <SessionProvider initialUser={user}>
      <PrivateShell>{children}</PrivateShell>
    </SessionProvider>
  );
}
