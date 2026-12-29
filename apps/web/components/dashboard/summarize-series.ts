export interface SeriesPoint {
  /** `AAAA-MM-DD`. */
  readonly date: string;
  readonly value: number;
}

export interface SeriesSummary {
  total: number;
  first: SeriesPoint;
  last: SeriesPoint;
  /** Primeiro ponto com o menor valor. */
  min: SeriesPoint;
  /** Primeiro ponto com o maior valor. */
  max: SeriesPoint;
}

/** Total, extremos e intervalo de uma série; `null` quando a série é vazia. */
export function summarizeSeries(data: readonly SeriesPoint[]): SeriesSummary | null {
  const [first] = data;
  if (!first) return null;

  let total = 0;
  let min = first;
  let max = first;
  for (const point of data) {
    total += point.value;
    if (point.value < min.value) min = point;
    if (point.value > max.value) max = point;
  }

  return { total, first, last: data[data.length - 1] ?? first, min, max };
}
