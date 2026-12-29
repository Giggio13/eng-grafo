import type { ComponentProps } from 'react';
import { classNames } from '../../utils/class-names';
import styles from './Input.module.css';

export interface InputProps extends ComponentProps<'input'> {
  /** Erro visível: borda em `--color-danger` e `aria-invalid="true"`. */
  invalid?: boolean;
}

export function Input({ invalid = false, className, ...props }: InputProps) {
  return (
    <input
      {...props}
      aria-invalid={invalid ? true : undefined}
      className={classNames(styles.input, className)}
    />
  );
}
