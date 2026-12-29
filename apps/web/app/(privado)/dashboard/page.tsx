import type { Metadata } from 'next';
import {
  ActivityFeedCard,
  AreaChartCard,
  MetricGrid,
  SignupsTableCard,
  summarizeSeries,
  type MetricGridItem,
  type SeriesPoint,
} from '../../../components/dashboard';
import { PageHeader } from '../../../components/private/PageHeader';
import { formatDate, formatNumber, formatPercent } from '../../../lib/format';
import { getDashboardData, type Metric } from '../../../lib/mocks';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Dashboard · Projeto Web',
};

function toMetricGridItem({ id, label, value, format, change }: Metric): MetricGridItem {
  return {
    id,
    label,
    value: format === 'percent' ? formatPercent(value) : formatNumber(value),
    change,
  };
}

/** Resumo textual do gráfico (`visually-hidden`), no texto da tela 06. */
function describeVisits(series: readonly SeriesPoint[]): string | undefined {
  const summary = summarizeSeries(series);
  if (!summary) return undefined;
  const { total, first, last, min, max } = summary;
  return (
    `Total de ${formatNumber(total)} visitas entre ${formatDate(first.date)} e ${formatDate(last.date)}. ` +
    `Mínimo de ${formatNumber(min.value)} em ${formatDate(min.date)} ` +
    `e máximo de ${formatNumber(max.value)} em ${formatDate(max.date)}.`
  );
}

/**
 * Tela 06 (design/telas/06-dashboard.md): o layout privado já confirmou a
 * sessão. Todos os dados são ilustrativos e vêm de `lib/mocks`, sem api.
 */
export default function DashboardPage() {
  const { metrics, visits, signups, activities } = getDashboardData();
  const visitsSeries = visits.map(({ date, visits: value }) => ({ date, value }));

  return (
    <>
      <PageHeader title="Dashboard" description="Resumo de exemplo com dados ilustrativos." />
      <div className={styles.grid}>
        <MetricGrid metrics={metrics.map(toMetricGridItem)} />
        <div className={styles.chartRow}>
          <AreaChartCard
            title="Visitas nos últimos 30 dias"
            titleId="visits-chart-title"
            description="Total diário de visitas."
            data={visitsSeries}
            seriesLabel="Visitas"
            summary={describeVisits(visitsSeries)}
          />
          <ActivityFeedCard activities={activities} />
        </div>
        <SignupsTableCard rows={signups} />
      </div>
    </>
  );
}
