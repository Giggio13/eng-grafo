import { classNames } from '../../utils/class-names';
import styles from './Spinner.module.css';

export type SpinnerSize = 'sm' | 'md';

export interface SpinnerProps {
  size?: SpinnerSize;
  /** Texto lido pelos leitores de tela quando o Spinner está isolado. */
  label?: string;
  /** Dentro de outro componente (ex.: Button): fica fora da árvore de acessibilidade. */
  decorative?: boolean;
  className?: string;
}

export function Spinner({
  size = 'md',
  label = 'Carregando…',
  decorative = false,
  className,
}: SpinnerProps) {
  const circle = classNames(styles.spinner, styles[size], decorative && className);

  if (decorative) {
    return <span className={circle} aria-hidden="true" />;
  }

  return (
    <span role="status" className={classNames(styles.status, className)}>
      <span className={circle} aria-hidden="true" />
      <span className="visually-hidden">{label}</span>
    </span>
  );
}
