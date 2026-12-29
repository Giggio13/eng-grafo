'use client';

import { Avatar, Dropdown, DropdownHeader, DropdownItem, DropdownSeparator } from '@projeto-web/ui';
import { usePathname, useRouter } from 'next/navigation';
import { useRef, useState, type MouseEvent } from 'react';
import { LOGIN_PATH, isActivePath } from '../../lib/auth/private-routes';
import { useSession } from '../../lib/api/session-context';
import { useMediaQuery } from '../../lib/hooks/use-media-query';
import { PRIVATE_NAV_LINKS } from './nav-links';
import styles from './UserMenu.module.css';

/** Mesma faixa em que a navegação principal aparece na top bar (`--breakpoint-md`). */
const DESKTOP_QUERY = '(min-width: 768px)';

export interface UserMenuProps {
  /** Início de uma tentativa de sair (o `PrivateShell` esconde o Alert de erro anterior). */
  onSignOutStart?: () => void;
  /** A saída falhou; quem mostra o Alert de erro é o `PrivateShell`. */
  onSignOutError?: (error: unknown) => void;
}

/** Clique com Ctrl/Meta/Shift/Alt ou fora do botão principal fica com o navegador (nova aba etc.). */
function isPlainClick(event: MouseEvent<HTMLElement>): boolean {
  return (
    event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey
  );
}

export function UserMenu({ onSignOutStart, onSignOutError }: UserMenuProps) {
  const { user, signOut } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const [signingOut, setSigningOut] = useState(false);
  const signingOutRef = useRef(false);

  // O `signOut()` zera o usuário antes da navegação; o gatilho mantém as iniciais até lá.
  const [signedOutEmail, setSignedOutEmail] = useState('');
  const email = user?.email ?? signedOutEmail;

  const navigate = (href: string) => (event: MouseEvent<HTMLElement>) => {
    if (!isPlainClick(event)) {
      return;
    }
    event.preventDefault();
    router.push(href);
  };

  const handleSignOut = async () => {
    if (signingOutRef.current) {
      return;
    }
    signingOutRef.current = true;
    setSigningOut(true);
    setSignedOutEmail(email);
    onSignOutStart?.();
    try {
      await signOut();
    } catch (error) {
      signingOutRef.current = false;
      setSigningOut(false);
      onSignOutError?.(error);
      return;
    }
    // Sucesso: o gatilho segue ocupado até a navegação, sem mensagem.
    router.replace(LOGIN_PATH);
    router.refresh();
  };

  const links = PRIVATE_NAV_LINKS.filter(({ href }) => !isDesktop || href !== '/dashboard');

  return (
    <>
      <Dropdown
        aria-label="Menu do usuário"
        trigger={<Avatar email={email} size="sm" />}
        busy={signingOut}
      >
        <DropdownHeader>
          <div className={styles.identity}>
            <Avatar email={email} size="md" />
            <div className={styles.identityText}>
              <span className="caption">Conectado como</span>
              <span className={styles.email} title={email}>
                {email}
              </span>
            </div>
          </div>
        </DropdownHeader>
        <DropdownSeparator />
        {links.map(({ href, label }) => (
          <DropdownItem
            key={href}
            href={href}
            current={isActivePath(pathname, href)}
            onSelect={navigate(href)}
          >
            {label}
          </DropdownItem>
        ))}
        <DropdownSeparator />
        <DropdownItem variant="danger" onSelect={() => void handleSignOut()}>
          Sair
        </DropdownItem>
      </Dropdown>
      <span role="status" className={styles.status}>
        {signingOut && <span className="visually-hidden">Saindo…</span>}
      </span>
    </>
  );
}
