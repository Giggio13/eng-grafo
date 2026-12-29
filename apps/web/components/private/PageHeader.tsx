import type { ReactNode } from 'react';
import styles from './PageHeader.module.css';

export interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Ações à direita do título (abaixo da descrição em telas menores que `md`). */
  actions?: ReactNode;
}

/** Cabeçalho das páginas privadas (design/componentes.md, 10.2); traz o único `<h1>`. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className={styles.header}>
      <div className={styles.text}>
        <h1 className={`heading-1 ${styles.title}`}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
