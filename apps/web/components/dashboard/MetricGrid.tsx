import { useId } from 'react';
import { MetricCard, type MetricCardProps } from './MetricCard';
import styles from './MetricGrid.module.css';

export interface MetricGridItem extends MetricCardProps {
  id: string;
}

export interface MetricGridProps {
  metrics: readonly MetricGridItem[];
  /** Título acessível da seção (`visually-hidden`). */
  title?: string;
}

/** Linha de métricas do dashboard: 1, 2 (a partir de `md`) ou 4 colunas (a partir de `lg`). */
export function MetricGrid({ metrics, title = 'Métricas do período' }: MetricGridProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId}>
      <h2 id={titleId} className="visually-hidden">
        {title}
      </h2>
      <div className={styles.grid}>
        {metrics.map(({ id, ...metric }) => (
          <MetricCard key={id} {...metric} />
        ))}
      </div>
    </section>
  );
}
