import { classNames } from '../../utils/class-names';
import styles from './Logo.module.css';

/**
 * `full`: monograma + nome; `compact`: só o monograma; `responsive`: compact
 * abaixo de --breakpoint-sm (640px) e full a partir dele.
 */
export type LogoVariant = 'full' | 'compact' | 'responsive';

export interface LogoProps {
  variant?: LogoVariant;
  className?: string;
}

/**
 * Marca "Projeto Web" (sem link). O monograma é decorativo; na `responsive`, o
 * nome fica só para leitores de tela abaixo de `sm`, então o nome acessível é
 * sempre "Projeto Web". Na `compact`, quem envolve o logo dá o `aria-label`.
 */
export function Logo({ variant = 'full', className }: LogoProps) {
  return (
    <span className={classNames(styles.logo, className)}>
      <span aria-hidden="true" className={styles.monogram}>
        PW
      </span>
      {variant !== 'compact' && (
        <span
          className={classNames(styles.name, variant === 'responsive' && styles.responsiveName)}
        >
          Projeto Web
        </span>
      )}
    </span>
  );
}

/** Classes do link que envolve o Logo (`<a>`, `next/link`). */
export function logoLinkClassName(className?: string): string {
  return classNames(styles.link, className);
}
