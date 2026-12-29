import { useId, type HTMLAttributes, type ReactNode } from 'react';
import { classNames } from '../../utils/class-names';
import styles from './Card.module.css';

export type CardVariant = 'default' | 'raised';

export type CardHeadingLevel = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  variant?: CardVariant;
  /** Título do card; com ele, o card vira `<section aria-labelledby>`. */
  title?: ReactNode;
  /** Nível do heading do título (a aparência é sempre `heading-3`). */
  as?: CardHeadingLevel;
  /** Id do heading do título; sem ele, é gerado com `useId()`. */
  titleId?: string;
  description?: ReactNode;
  /** Ações do rodapé, alinhadas à direita. */
  footer?: ReactNode;
}

export function Card({
  variant = 'default',
  title,
  as: Heading = 'h2',
  titleId: titleIdProp,
  description,
  footer,
  className,
  children,
  ...props
}: CardProps) {
  const generatedTitleId = useId();
  const titleId = titleIdProp ?? generatedTitleId;
  const hasTitle = title !== undefined && title !== null && title !== false;
  const cardClassName = classNames(styles.card, styles[variant], className);

  const content = (
    <>
      {(hasTitle || description) && (
        <div className={styles.header}>
          {hasTitle && (
            <Heading id={titleId} className={classNames('heading-3', styles.title)}>
              {title}
            </Heading>
          )}
          {description && <p className={classNames('caption', styles.description)}>{description}</p>}
        </div>
      )}
      {children}
      {footer && <div className={styles.footer}>{footer}</div>}
    </>
  );

  if (hasTitle) {
    return (
      <section {...props} aria-labelledby={titleId} className={cardClassName}>
        {content}
      </section>
    );
  }

  return (
    <div {...props} className={cardClassName}>
      {content}
    </div>
  );
}
