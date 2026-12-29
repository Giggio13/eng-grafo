import type { SeriesPoint } from './summarize-series';

/** Intervalo, em pontos, entre os rótulos do eixo X a partir de `lg`. */
const WIDE_TICK_STEP = 5;

/**
 * Datas que viram rótulo no eixo X (design/telas/06-dashboard.md, bloco 4):
 * a partir de `lg`, um a cada 5 pontos desde o primeiro; abaixo, o primeiro, o
 * do meio e o último.
 */
export function getXAxisTicks(data: readonly SeriesPoint[], wide: boolean): string[] {
  if (wide) {
    return data.filter((_point, index) => index % WIDE_TICK_STEP === 0).map((point) => point.date);
  }

  const indexes = [0, Math.floor(data.length / 2), data.length - 1];
  return [...new Set(indexes)]
    .map((index) => data[index]?.date)
    .filter((date): date is string => date !== undefined);
}
