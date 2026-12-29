import { Logo, logoLinkClassName } from '@projeto-web/ui';
import Link from 'next/link';
import container from './Container.module.css';
import styles from './LandingFooter.module.css';

const columns = [
  {
    label: 'Conta',
    links: [
      { href: '/registro', text: 'Criar conta' },
      { href: '/login', text: 'Entrar' },
    ],
  },
  {
    label: 'Recursos',
    links: [
      { href: '/#recurso-autenticacao', text: 'Autenticação' },
      { href: '/#recurso-area-privada', text: 'Área privada' },
      { href: '/#recurso-painel', text: 'Painel de exemplo' },
    ],
  },
];

export function LandingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={container.container}>
        <div className={styles.top}>
          <div className={styles.brand}>
            <Link href="/" className={logoLinkClassName()}>
              <Logo variant="full" />
            </Link>
            <p className={styles.tagline}>
              Uma base enxuta com autenticação, área privada e painel de exemplo para o seu próximo
              projeto.
            </p>
          </div>
          {columns.map((column) => (
            <nav key={column.label} aria-label={`${column.label} (rodapé)`} className={styles.column}>
              <p className={styles.columnTitle}>{column.label}</p>
              <ul className={styles.links}>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={styles.link}>
                      {link.text}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className={styles.bottom}>
          <p className={styles.copyright}>© {year} Projeto Web. Todos os direitos reservados.</p>
          <p className={styles.stack}>Feito com Next.js e NestJS</p>
        </div>
      </div>
    </footer>
  );
}
