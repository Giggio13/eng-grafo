import { describe, expect, it } from 'vitest';
import { summarizeSeries } from './summarize-series';

describe('summarizeSeries', () => {
  it('calcula total, mínimo, máximo e o intervalo da série', () => {
    const summary = summarizeSeries([
      { date: '2026-10-01', value: 400 },
      { date: '2026-10-02', value: 321 },
      { date: '2026-10-03', value: 509 },
      { date: '2026-10-04', value: 380 },
    ]);

    expect(summary).toEqual({
      total: 1610,
      first: { date: '2026-10-01', value: 400 },
      last: { date: '2026-10-04', value: 380 },
      min: { date: '2026-10-02', value: 321 },
      max: { date: '2026-10-03', value: 509 },
    });
  });

  it('em empates, fica com o primeiro ponto do extremo', () => {
    const summary = summarizeSeries([
      { date: '2026-10-01', value: 10 },
      { date: '2026-10-02', value: 30 },
      { date: '2026-10-03', value: 10 },
      { date: '2026-10-04', value: 30 },
    ]);

    expect(summary?.min.date).toBe('2026-10-01');
    expect(summary?.max.date).toBe('2026-10-02');
  });

  it('com um único ponto, ele é início, fim, mínimo e máximo', () => {
    const point = { date: '2026-10-27', value: 332 };

    expect(summarizeSeries([point])).toEqual({
      total: 332,
      first: point,
      last: point,
      min: point,
      max: point,
    });
  });

  it('devolve null para série vazia', () => {
    expect(summarizeSeries([])).toBeNull();
  });
});
