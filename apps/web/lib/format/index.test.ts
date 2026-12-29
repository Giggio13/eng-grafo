import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatDayMonth, formatNumber, formatPercent } from './index';

describe('formatNumber', () => {
  it('usa "." como separador de milhar', () => {
    expect(formatNumber(12480)).toBe('12.480');
    expect(formatNumber(1234)).toBe('1.234');
    expect(formatNumber(87)).toBe('87');
    expect(formatNumber(0)).toBe('0');
  });

  it('arredonda para inteiro por padrão e aceita casas decimais com ","', () => {
    expect(formatNumber(412.6)).toBe('413');
    expect(formatNumber(1234.5, 1)).toBe('1.234,5');
  });
});

describe('formatPercent', () => {
  it('usa só as casas necessárias, até 2, com ","', () => {
    expect(formatPercent(2.74)).toBe('2,74%');
    expect(formatPercent(8.2)).toBe('8,2%');
    expect(formatPercent(12.5)).toBe('12,5%');
    expect(formatPercent(0.4)).toBe('0,4%');
    expect(formatPercent(10)).toBe('10%');
  });

  it('fixa as casas decimais quando informadas', () => {
    expect(formatPercent(3, 1)).toBe('3,0%');
    expect(formatPercent(2.746, 2)).toBe('2,75%');
  });
});

describe('datas', () => {
  it('formatDayMonth devolve dd/mm', () => {
    expect(formatDayMonth('2026-10-13')).toBe('13/10');
    expect(formatDayMonth('2026-09-28')).toBe('28/09');
  });

  it('formatDate devolve dd/mm/aaaa', () => {
    expect(formatDate('2026-10-27')).toBe('27/10/2026');
    expect(formatDate('2026-01-01')).toBe('01/01/2026');
  });

  it('formatDateTime devolve "dd/mm/aaaa às HH:mm"', () => {
    expect(formatDateTime('2026-10-27T09:42')).toBe('27/10/2026 às 09:42');
    expect(formatDateTime('2026-10-25T08:50')).toBe('25/10/2026 às 08:50');
  });

  it('rejeita strings fora do formato ISO', () => {
    expect(() => formatDate('27/10/2026')).toThrow(RangeError);
    expect(() => formatDateTime('2026-10-27')).toThrow(RangeError);
  });
});
