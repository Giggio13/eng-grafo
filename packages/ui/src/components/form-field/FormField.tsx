import type { ReactNode } from 'react';
import { classNames } from '../../utils/class-names';
import { Input, type InputProps } from '../input/Input';
import { Label } from './Label';
import styles from './FormField.module.css';

export interface FormFieldProps extends Omit<InputProps, 'id' | 'invalid'> {
  /** Id do `<input>`; a ajuda e o erro usam `{id}-help` e `{id}-error`. */
  id: string;
  label: ReactNode;
  /** Texto de ajuda, mostrado enquanto não há erro. */
  help?: ReactNode;
  /** Mensagem de erro: substitui a ajuda e marca o campo como inválido. */
  error?: ReactNode;
  /** Classe do contêiner do campo (as demais props vão para o Input). */
  fieldClassName?: string;
}

export function FormField({ id, label, help, error, fieldClassName, disabled, ...inputProps }: FormFieldProps) {
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const hasError = Boolean(error);
  const hasHelp = !hasError && Boolean(help);
  const describedBy = hasError ? errorId : hasHelp ? helpId : undefined;

  return (
    <div className={classNames(styles.field, disabled && styles.disabled, fieldClassName)}>
      <Label htmlFor={id} disabled={disabled}>
        {label}
      </Label>
      <Input
        {...inputProps}
        id={id}
        disabled={disabled}
        invalid={hasError}
        aria-describedby={describedBy}
        aria-required="true"
      />
      {hasError && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
      {hasHelp && (
        <p id={helpId} className={styles.help}>
          {help}
        </p>
      )}
    </div>
  );
}
