import { buttonClassName } from '@projeto-web/ui';
import Link from 'next/link';
import container from './Container.module.css';
import styles from './LandingHero.module.css';

export function LandingHero() {
  return (
    <section aria-labelledby="hero-titulo" className={styles.hero}>
      <div className={container.container}>
        <div className={styles.content}>
          <p className={styles.badge}>Next.js · NestJS</p>
          <h1 id="hero-titulo" className={`display ${styles.title}`}>
            Um ponto de partida para a sua <span className={styles.highlight}>aplicação web</span>
          </h1>
          <p className={`body-lg ${styles.subtitle}`}>
            Autenticação, área privada e um painel de exemplo prontos para você adaptar ao seu
            próximo projeto.
          </p>
          <div className={styles.actions}>
            <Link
              href="/registro"
              className={buttonClassName({
                variant: 'primary',
                size: 'lg',
                className: styles.action,
              })}
            >
              Criar conta
            </Link>
            <Link
              href="/login"
              className={buttonClassName({
                variant: 'secondary',
                size: 'lg',
                className: styles.action,
              })}
            >
              Entrar
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
