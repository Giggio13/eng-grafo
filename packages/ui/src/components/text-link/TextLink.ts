import { classNames } from '../../utils/class-names';
import styles from './TextLink.module.css';

/**
 * Classes do Link de texto (links dentro de frases) para `<a>` ou `next/link`.
 * O tamanho é herdado do texto em volta.
 */
export function textLinkClassName(className?: string): string {
  return classNames(styles.link, className);
}
