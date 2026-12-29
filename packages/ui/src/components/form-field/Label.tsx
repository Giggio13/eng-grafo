import type { ComponentProps } from 'react';
import { classNames } from '../../utils/class-names';
import styles from './Label.module.css';

export interface LabelProps extends ComponentProps<'label'> {
  /** Rótulo de um campo desabilitado: texto em `--color-text-disabled`. */
  disabled?: boolean;
}

export function Label({ disabled = false, className, ...props }: LabelProps) {
  return <label {...props} className={classNames(styles.label, disabled && styles.disabled, className)} />;
}
