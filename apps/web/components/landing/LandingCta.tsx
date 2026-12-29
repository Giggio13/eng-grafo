import { buttonClassName } from '@projeto-web/ui';
import Link from 'next/link';
import container from './Container.module.css';
import styles from './LandingCta.module.css';

/** Chamada final, antes do rodapé: quem chegou ao fim da página não precisa voltar ao topo. */
export function LandingCta() {
  return (
    <section aria-labelledby="cta-titulo" className={styles.section}>
      <div className={container.container}>
        <div className={styles.band}>
          <div>
            <h2 id="cta-titulo" className={`heading-2 ${styles.title}`}>
              Pronto para começar?
            </h2>
            <p className={styles.text}>
              Crie uma conta e explore a área privada e o painel de exemplo.
            </p>
          </div>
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
        </div>
      </div>
    </section>
  );
}
