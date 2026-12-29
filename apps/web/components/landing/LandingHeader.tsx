import { buttonClassName, Logo, logoLinkClassName } from '@projeto-web/ui';
import Link from 'next/link';
import container from './Container.module.css';
import styles from './LandingHeader.module.css';

export function LandingHeader() {
  return (
    <header className={styles.header}>
      <div className={`${container.container} ${styles.content}`}>
        <Link href="/" className={logoLinkClassName()}>
          <Logo variant="responsive" />
        </Link>
        <nav aria-label="Conta" className={styles.nav}>
          <Link href="/login" className={buttonClassName({ variant: 'ghost', size: 'md' })}>
            Entrar
          </Link>
          <Link href="/registro" className={buttonClassName({ variant: 'primary', size: 'md' })}>
            Criar conta
          </Link>
        </nav>
      </div>
    </header>
  );
}
