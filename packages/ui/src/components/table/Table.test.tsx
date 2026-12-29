import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Badge, type BadgeVariant } from './Badge';
import { Table, type TableColumn } from './Table';

afterEach(() => {
  cleanup();
});

interface Activity {
  id: string;
  user: string;
  date: string;
  status: string;
  amount: number;
}

const columns: TableColumn<Activity>[] = [
  { key: 'user', header: 'Usuário' },
  { key: 'date', header: 'Data', muted: true },
  { key: 'status', header: 'Status', render: (row) => <Badge variant="success">{row.status}</Badge> },
  { key: 'amount', header: 'Valor', align: 'end' },
];

const rows: Activity[] = [
  { id: 'a1', user: 'maria.silva@exemplo.com', date: '12/03', status: 'Ativo', amount: 1234 },
  { id: 'a2', user: 'joao@exemplo.com', date: '11/03', status: 'Ativo', amount: 567 },
];

function renderTable(tableRows: Activity[], emptyMessage?: string) {
  return render(
    <>
      <h2 id="atividades">Atividades</h2>
      <Table
        columns={columns}
        rows={tableRows}
        aria-labelledby="atividades"
        getRowKey={(row) => row.id}
        emptyMessage={emptyMessage}
      />
    </>,
  );
}

describe('Table', () => {
  it('rotula a tabela e a região rolável focável pelo título', () => {
    renderTable(rows);

    const region = screen.getByRole('region', { name: 'Atividades' });
    expect(region.getAttribute('tabindex')).toBe('0');
    expect(screen.getByRole('table', { name: 'Atividades' })).not.toBeNull();
  });

  it('cabeçalhos são <th scope="col"> na ordem das colunas', () => {
    renderTable(rows);

    const headers = screen.getAllByRole('columnheader');
    expect(headers.map((header) => header.textContent)).toEqual(['Usuário', 'Data', 'Status', 'Valor']);
    headers.forEach((header) => {
      expect(header.tagName).toBe('TH');
      expect(header.getAttribute('scope')).toBe('col');
    });
  });

  it('alinha a coluna numérica à direita no cabeçalho e nas células', () => {
    renderTable(rows);

    const valueHeader = screen.getByRole('columnheader', { name: 'Valor' });
    expect(valueHeader.classList.contains('end')).toBe(true);

    const firstRowCells = screen.getAllByRole('row')[1]?.querySelectorAll('td') ?? [];
    expect(firstRowCells[3]?.textContent).toBe('1234');
    expect(firstRowCells[3]?.classList.contains('end')).toBe(true);
    expect(firstRowCells[0]?.classList.contains('end')).toBe(false);
  });

  it('marca a coluna secundária e usa render quando existe', () => {
    renderTable(rows);

    const cells = screen.getAllByRole('row')[1]?.querySelectorAll('td') ?? [];
    expect(cells[1]?.classList.contains('muted')).toBe(true);
    expect(cells[2]?.querySelector('.badge')?.textContent).toBe('Ativo');
  });

  it('sem linhas, mostra o estado vazio com colSpan e o cabeçalho visível', () => {
    renderTable([]);

    expect(screen.getAllByRole('columnheader')).toHaveLength(4);
    const empty = screen.getByRole('cell');
    expect(empty.textContent).toBe('Nenhum registro encontrado.');
    expect(empty.getAttribute('colspan')).toBe('4');
  });

  it('aceita outro texto para o estado vazio', () => {
    renderTable([], 'Nenhuma atividade.');

    expect(screen.getByRole('cell').textContent).toBe('Nenhuma atividade.');
  });
});

describe('Badge', () => {
  it.each<BadgeVariant>(['success', 'warning', 'danger', 'info', 'neutral'])('aplica a variante %s', (variant) => {
    render(<Badge variant={variant}>Status</Badge>);

    const badge = screen.getByText('Status');
    expect(badge.classList.contains('badge')).toBe(true);
    expect(badge.classList.contains(variant)).toBe(true);
  });

  it('usa neutral por padrão', () => {
    render(<Badge>Rascunho</Badge>);

    expect(screen.getByText('Rascunho').classList.contains('neutral')).toBe(true);
  });
});
