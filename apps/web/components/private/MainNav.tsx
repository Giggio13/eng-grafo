'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isActivePath } from '../../lib/auth/private-routes';
import { PRIVATE_NAV_LINKS } from './nav-links';
import styles from './MainNav.module.css';

export interface MainNavProps {
  className?: string;
}

/** Navegação principal da top bar; só a partir de `md` (abaixo, os links vão para o menu do usuário). */
export function MainNav({ className }: MainNavProps) {
  const pathname = usePathname();
  const navClassName = className ? `${styles.nav} ${className}` : styles.nav;

  return (
    <nav aria-label="Navegação principal" className={navClassName}>
      <ul className={styles.list}>
        {PRIVATE_NAV_LINKS.map(({ href, label }) => {
          const active = isActivePath(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={active ? `${styles.link} ${styles.active}` : styles.link}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
