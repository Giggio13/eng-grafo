import { describe, expect, it } from 'vitest';
import { getXAxisTicks } from './chart-ticks';

/** 30 dias seguidos a partir de 28/09/2026, como na tela 06. */
const SERIES = Array.from({ length: 30 }, (_value, index) => {
  const day = 28 + index;
  const date = day <= 30 ? `2026-09-${day}` : `2026-10-${String(day - 30).padStart(2, '0')}`;
  return { date, value: 100 };
});

describe('getXAxisTicks', () => {
  it('a partir de lg, um rótulo a cada 5 dias desde o primeiro', () => {
    expect(getXAxisTicks(SERIES, true)).toEqual([
      '2026-09-28',
      '2026-10-03',
      '2026-10-08',
      '2026-10-13',
      '2026-10-18',
      '2026-10-23',
    ]);
  });

  it('abaixo de lg, o primeiro, o do meio e o último', () => {
    expect(getXAxisTicks(SERIES, false)).toEqual(['2026-09-28', '2026-10-13', '2026-10-27']);
  });

  it('não repete datas em séries curtas e aceita série vazia', () => {
    const point = { date: '2026-10-27', value: 1 };

    expect(getXAxisTicks([point], false)).toEqual(['2026-10-27']);
    expect(getXAxisTicks([], false)).toEqual([]);
    expect(getXAxisTicks([], true)).toEqual([]);
  });
});
