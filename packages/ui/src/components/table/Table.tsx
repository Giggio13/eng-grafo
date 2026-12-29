import type { Key, ReactNode } from 'react';
import { classNames } from '../../utils/class-names';
import styles from './Table.module.css';

export interface TableColumn<Row> {
  /** Identifica a coluna; sem `render`, também é a chave lida em cada linha. */
  key: string;
  header: ReactNode;
  /** `end` para colunas numéricas: alinhadas à direita, com `tabular-nums`. */
  align?: 'start' | 'end';
  /** Coluna secundária (ex.: data): texto em `--color-text-muted`. */
  muted?: boolean;
  render?: (row: Row) => ReactNode;
}

export interface TableProps<Row> {
  columns: ReadonlyArray<TableColumn<Row>>;
  rows: ReadonlyArray<Row>;
  /** Id do título do Card que contém a tabela (nome acessível da tabela e da região). */
  'aria-labelledby': string;
  /** Chave de cada linha; padrão: a posição. */
  getRowKey?: (row: Row, index: number) => Key;
  /** Texto do estado vazio. */
  emptyMessage?: ReactNode;
  className?: string;
}

export function Table<Row>({
  columns,
  rows,
  'aria-labelledby': labelledBy,
  getRowKey = (_row, index) => index,
  emptyMessage = 'Nenhum registro encontrado.',
  className,
}: TableProps<Row>) {
  const columnClassName = (column: TableColumn<Row>) =>
    classNames(column.align === 'end' && styles.end, column.muted && styles.muted);

  return (
    <div role="region" tabIndex={0} aria-labelledby={labelledBy} className={classNames(styles.scroll, className)}>
      <table aria-labelledby={labelledBy} className={styles.table}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={classNames(styles.headerCell, column.align === 'end' && styles.end)}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className={styles.empty}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={getRowKey(row, index)} className={styles.row}>
                {columns.map((column) => (
                  <td key={column.key} className={classNames(styles.cell, columnClassName(column))}>
                    {column.render ? column.render(row) : cellValue(row, column.key)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function cellValue(row: unknown, key: string): ReactNode {
  const value = (row as Record<string, unknown>)[key];
  return value === null || value === undefined ? '' : String(value);
}
