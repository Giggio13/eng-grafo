import { Card } from '@projeto-web/ui';
import { formatPercent } from '../../lib/format';
import styles from './MetricCard.module.css';

export interface MetricCardProps {
  label: string;
  /** Valor já formatado, ex.: "12.480" ou "2,74%". */
  value: string;
  /** Variação em pontos percentuais; zero ou positivo = aumento, negativo = queda. */
  change: number;
  comparisonLabel?: string;
}

/** Card de métrica (design/telas/06-dashboard.md, bloco 3). */
export function MetricCard({
  label,
  value,
  change,
  comparisonLabel = 'em relação aos 30 dias anteriores',
}: MetricCardProps) {
  const trend = change < 0 ? 'down' : 'up';

  return (
    <Card className={styles.card}>
      <h3 className={`caption ${styles.label}`}>{label}</h3>
      <p className={`metric ${styles.value}`}>{value}</p>
      <p className={styles.change}>
        <span className={`${styles.trend} ${styles[trend]}`} data-trend={trend}>
          <span aria-hidden="true">{trend === 'up' ? '▲' : '▼'}</span>{' '}
          <span className="visually-hidden">{trend === 'up' ? 'Aumento de' : 'Queda de'} </span>
          {formatPercent(Math.abs(change))}
        </span>{' '}
        <span className={styles.comparison}>{comparisonLabel}</span>
      </p>
    </Card>
  );
}
