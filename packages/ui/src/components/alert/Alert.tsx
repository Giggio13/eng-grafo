import type { ReactNode } from 'react';
import { classNames } from '../../utils/class-names';
import styles from './Alert.module.css';

export type AlertVariant = 'success' | 'error' | 'warning' | 'info';

/** `alert` (anúncio imediato) para erro e aviso; `status` (educado) para sucesso e informação. */
const roles: Record<AlertVariant, 'alert' | 'status'> = {
  success: 'status',
  error: 'alert',
  warning: 'alert',
  info: 'status',
};

export interface AlertProps {
  variant: AlertVariant;
  title?: ReactNode;
  /** Mensagem, em uma ou mais linhas. */
  children: ReactNode;
  className?: string;
}

export function Alert({ variant, title, children, className }: AlertProps) {
  return (
    <div role={roles[variant]} className={classNames(styles.alert, styles[variant], className)}>
      {title && <p className={styles.title}>{title}</p>}
      <div className={styles.message}>{children}</div>
    </div>
  );
}
