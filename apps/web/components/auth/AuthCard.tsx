import { Card } from '@projeto-web/ui';
import type { ReactNode } from 'react';
import styles from './AuthCard.module.css';

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
}

/**
 * Card das telas de autenticação. O título é o `<h1>` da página em
 * `heading-1`, por isso não usa o `title` do Card (sempre `heading-3`).
 */
export function AuthCard({ title, description, children }: AuthCardProps) {
  return (
    <Card variant="raised" className={styles.card}>
      <h1 className={`heading-1 ${styles.title}`}>{title}</h1>
      <p className={`caption ${styles.description}`}>{description}</p>
      <div className={styles.content}>{children}</div>
    </Card>
  );
}
