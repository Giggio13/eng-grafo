import { Badge, Card, Table, type BadgeVariant, type TableColumn } from '@projeto-web/ui';
import type { ReactNode } from 'react';
import { formatDate, formatNumber } from '../../lib/format';

export type SignupsTableStatus = 'active' | 'pending' | 'inactive';

export interface SignupsTableRow {
  email: string;
  /** `AAAA-MM-DD`. */
  createdAt: string;
  status: SignupsTableStatus;
  visits: number;
}

export interface SignupsTableCardProps {
  rows: readonly SignupsTableRow[];
  title?: ReactNode;
  description?: ReactNode;
  /** Id do `<h2>`, que também nomeia a tabela; deve ser único na página. */
  titleId?: string;
  /** Sem ele, vale o texto padrão da Table ("Nenhum registro encontrado."). */
  emptyMessage?: ReactNode;
}

const STATUS_BADGES: Record<SignupsTableStatus, { label: string; variant: BadgeVariant }> = {
  active: { label: 'Ativo', variant: 'success' },
  pending: { label: 'Pendente', variant: 'warning' },
  inactive: { label: 'Inativo', variant: 'neutral' },
};

const COLUMNS: ReadonlyArray<TableColumn<SignupsTableRow>> = [
  { key: 'email', header: 'E-mail' },
  {
    key: 'createdAt',
    header: 'Data de cadastro',
    muted: true,
    render: (row) => formatDate(row.createdAt),
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) => {
      const badge = STATUS_BADGES[row.status];
      return <Badge variant={badge.variant}>{badge.label}</Badge>;
    },
  },
  {
    key: 'visits',
    header: 'Visitas',
    align: 'end',
    render: (row) => formatNumber(row.visits),
  },
];

/** Card "Registros recentes" (design/telas/06-dashboard.md, bloco 6). */
export function SignupsTableCard({
  rows,
  title = 'Registros recentes',
  description = 'Últimos cadastros de exemplo.',
  titleId = 'signups-card-title',
  emptyMessage,
}: SignupsTableCardProps) {
  return (
    <Card title={title} titleId={titleId} description={description}>
      <Table
        columns={COLUMNS}
        rows={rows}
        aria-labelledby={titleId}
        getRowKey={(row) => row.email}
        emptyMessage={emptyMessage}
      />
    </Card>
  );
}
