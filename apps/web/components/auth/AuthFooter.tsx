import { textLinkClassName } from '@projeto-web/ui';
import Link from 'next/link';
import styles from './AuthForm.module.css';

interface AuthFooterProps {
  text: string;
  linkLabel: string;
  href: string;
}

/** Rodapé do Card de autenticação: só a palavra de ação é link. */
export function AuthFooter({ text, linkLabel, href }: AuthFooterProps) {
  return (
    <p className={`caption ${styles.footer}`}>
      {text}{' '}
      <Link href={href} className={textLinkClassName()}>
        {linkLabel}
      </Link>
    </p>
  );
}
