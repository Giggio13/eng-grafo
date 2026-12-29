// Formatação pt-BR usada nas telas. As datas são formatadas a partir das partes
// da string ISO, sem `Date`, para não depender do fuso do servidor nem do
// navegador (o texto do servidor e o da hidratação são sempre iguais).

const LOCALE = 'pt-BR';

const numberFormatters = new Map<string, Intl.NumberFormat>();

function getNumberFormatter(minimumFractionDigits: number, maximumFractionDigits: number) {
  const key = `${minimumFractionDigits}:${maximumFractionDigits}`;
  let formatter = numberFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(LOCALE, { minimumFractionDigits, maximumFractionDigits });
    numberFormatters.set(key, formatter);
  }
  return formatter;
}

/** Número com separador de milhar "." e decimal ","; `12480` → `12.480`. */
export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return getNumberFormatter(0, maximumFractionDigits).format(value);
}

/**
 * Percentual a partir de pontos percentuais (`2.74` → `2,74%`, `8.2` → `8,2%`).
 * Sem `fractionDigits`, usa de 0 a 2 casas, só as necessárias; com ele, casas fixas.
 */
export function formatPercent(value: number, fractionDigits?: number): string {
  const formatter =
    fractionDigits === undefined
      ? getNumberFormatter(0, 2)
      : getNumberFormatter(fractionDigits, fractionDigits);
  return `${formatter.format(value)}%`;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;
const ISO_TIME = /T(\d{2}):(\d{2})/;

function parseDate(iso: string) {
  const match = ISO_DATE.exec(iso);
  if (!match) {
    throw new RangeError(`Data inválida: "${iso}" (esperado AAAA-MM-DD).`);
  }
  const [, year, month, day] = match;
  return { year, month, day };
}

/** `2026-10-13` → `13/10`. */
export function formatDayMonth(iso: string): string {
  const { month, day } = parseDate(iso);
  return `${day}/${month}`;
}

/** `2026-10-27` → `27/10/2026`. */
export function formatDate(iso: string): string {
  const { year, month, day } = parseDate(iso);
  return `${day}/${month}/${year}`;
}

/** `2026-10-27T09:42` → `27/10/2026 às 09:42`. */
export function formatDateTime(iso: string): string {
  const time = ISO_TIME.exec(iso);
  if (!time) {
    throw new RangeError(`Data e hora inválidas: "${iso}" (esperado AAAA-MM-DDTHH:mm).`);
  }
  return `${formatDate(iso)} às ${time[1]}:${time[2]}`;
}
