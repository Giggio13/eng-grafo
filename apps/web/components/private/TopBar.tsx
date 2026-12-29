import { Logo, logoLinkClassName } from '@projeto-web/ui';
import Link from 'next/link';
import { MainNav } from './MainNav';
import { UserMenu, type UserMenuProps } from './UserMenu';
import styles from './TopBar.module.css';

export type TopBarProps = Pick<UserMenuProps, 'onSignOutStart' | 'onSignOutError'>;

/** Top bar da área logada: logo → navegação principal → menu do usuário (ordem de foco do design). */
export function TopBar({ onSignOutStart, onSignOutError }: TopBarProps) {
  return (
    <header className={styles.topbar}>
      <div className={styles.content}>
        <Link href="/dashboard" className={logoLinkClassName()}>
          <Logo variant="responsive" />
        </Link>
        <MainNav className={styles.nav} />
        <div className={styles.menu}>
          <UserMenu onSignOutStart={onSignOutStart} onSignOutError={onSignOutError} />
        </div>
      </div>
    </header>
  );
}
