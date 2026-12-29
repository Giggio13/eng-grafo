import { formatDate, formatNumber } from '../../lib/format';
import styles from './ChartTooltip.module.css';

export interface ChartTooltipProps {
  /** `AAAA-MM-DD`. */
  date: string;
  value: number;
  /** Nome da série, ex.: "Visitas". */
  seriesLabel: string;
}

/** Tooltip só visual do gráfico de área (design/telas/06-dashboard.md, bloco 4). */
export function ChartTooltip({ date, value, seriesLabel }: ChartTooltipProps) {
  return (
    <div className={styles.tooltip}>
      <p className={styles.date}>{formatDate(date)}</p>
      <p className={styles.value}>
        {seriesLabel}: {formatNumber(value)}
      </p>
    </div>
  );
}
