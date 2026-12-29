import type { ReactNode } from 'react';
import { classNames } from '../../utils/class-names';
import styles from './Badge.module.css';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface BadgeProps {
  variant?: BadgeVariant;
  /** O status é texto: a cor não é o único indicador. */
  children: ReactNode;
  className?: string;
}

export function Badge({ variant = 'neutral', children, className }: BadgeProps) {
  return <span className={classNames(styles.badge, styles[variant], className)}>{children}</span>;
}
