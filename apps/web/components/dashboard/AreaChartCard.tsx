import { Card } from '@projeto-web/ui';
import type { ReactNode } from 'react';
import { AreaChart } from './AreaChart';
import type { SeriesPoint } from './summarize-series';
import styles from './AreaChartCard.module.css';

export interface AreaChartCardProps {
  title: ReactNode;
  description?: ReactNode;
  /** Id do `<h2>` do título; sem ele, o Card gera um. */
  titleId?: string;
  data: readonly SeriesPoint[];
  /** Nome da série no tooltip, ex.: "Visitas". */
  seriesLabel: string;
  /** Resumo textual da série (`visually-hidden`), lido no lugar do gráfico. */
  summary?: ReactNode;
  emptyMessage?: ReactNode;
}

/** Card do gráfico de área (design/telas/06-dashboard.md, bloco 4). */
export function AreaChartCard({
  title,
  description,
  titleId,
  data,
  seriesLabel,
  summary,
  emptyMessage = 'Sem dados no período.',
}: AreaChartCardProps) {
  return (
    <Card title={title} titleId={titleId} description={description}>
      {data.length === 0 ? (
        <p className={`caption ${styles.empty}`}>{emptyMessage}</p>
      ) : (
        <>
          {summary && <p className="visually-hidden">{summary}</p>}
          <AreaChart data={data} seriesLabel={seriesLabel} />
        </>
      )}
    </Card>
  );
}
