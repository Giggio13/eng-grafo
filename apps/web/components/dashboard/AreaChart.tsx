'use client';

import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDayMonth, formatNumber } from '../../lib/format';
import { useMediaQuery } from '../../lib/hooks/use-media-query';
import { ChartTooltip } from './ChartTooltip';
import { getXAxisTicks } from './chart-ticks';
import type { SeriesPoint } from './summarize-series';
import styles from './AreaChart.module.css';

/** `--breakpoint-lg`: a partir dele, um rótulo a cada 5 dias no eixo X. */
const WIDE_QUERY = '(min-width: 1024px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
/** `--duration-slow` (o recharts recebe a duração em milissegundos). */
const ANIMATION_DURATION_MS = 300;

export interface AreaChartProps {
  data: readonly SeriesPoint[];
  /** Nome da série no tooltip, ex.: "Visitas". */
  seriesLabel: string;
}

/**
 * Gráfico de área de série única (design/telas/06-dashboard.md, bloco 4). É só
 * visual (`aria-hidden`): o resumo textual fica no Card que o contém.
 */
export function AreaChart({ data, seriesLabel }: AreaChartProps) {
  const wide = useMediaQuery(WIDE_QUERY);
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);

  return (
    <div
      aria-hidden="true"
      className={styles.chart}
      data-animation={reducedMotion ? 'off' : 'on'}
    >
      <ResponsiveContainer width="100%" height="100%">
        {/* Sem a camada de acessibilidade do recharts: ela deixa o SVG focável, e o
            gráfico é só visual (o único focável do conteúdo é a tabela). */}
        <RechartsAreaChart
          data={data as SeriesPoint[]}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          accessibilityLayer={false}
        >
          <CartesianGrid vertical={false} stroke="var(--color-chart-grid)" strokeWidth={1} />
          <XAxis
            dataKey="date"
            ticks={getXAxisTicks(data, wide)}
            interval={0}
            tickFormatter={formatDayMonth}
            axisLine={{ stroke: 'var(--color-chart-grid)' }}
            tickLine={false}
            tickMargin={8}
          />
          <YAxis
            domain={[0, 'auto']}
            tickCount={5}
            allowDecimals={false}
            tickFormatter={(value: number) => formatNumber(value)}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip
            cursor={{ stroke: 'var(--color-chart-grid)', strokeWidth: 1 }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as SeriesPoint | undefined;
              return active && point ? (
                <ChartTooltip date={point.date} value={point.value} seriesLabel={seriesLabel} />
              ) : null;
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            name={seriesLabel}
            stroke="var(--color-chart-1)"
            strokeWidth={2}
            fill="var(--color-chart-1-fill)"
            fillOpacity={1}
            dot={false}
            activeDot={{
              r: 4,
              fill: 'var(--color-chart-1)',
              stroke: 'var(--color-surface)',
              strokeWidth: 2,
            }}
            isAnimationActive={!reducedMotion}
            animationDuration={ANIMATION_DURATION_MS}
          />
        </RechartsAreaChart>
      </ResponsiveContainer>
    </div>
  );
}
