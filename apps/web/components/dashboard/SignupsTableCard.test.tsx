import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SignupsTableCard, type SignupsTableRow } from './SignupsTableCard';

afterEach(() => {
  cleanup();
});

const ROWS: SignupsTableRow[] = [
  { email: 'ana.costa@exemplo.com', createdAt: '2026-10-27', status: 'active', visits: 18 },
  { email: 'bruno.lima@exemplo.com', createdAt: '2026-10-26', status: 'pending', visits: 3 },
  { email: 'carla.mendes@exemplo.com', createdAt: '2026-10-25', status: 'active', visits: 27 },
  { email: 'diego.alves@exemplo.com', createdAt: '2026-10-24', status: 'inactive', visits: 0 },
  { email: 'elisa.rocha@exemplo.com', createdAt: '2026-10-23', status: 'active', visits: 1234 },
];

function cellTexts(row: HTMLElement) {
  return within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
}

describe('SignupsTableCard', () => {
  it('é uma seção "Registros recentes" com a descrição', () => {
    render(<SignupsTableCard rows={ROWS} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Registros recentes' }).id).toBe(
      'signups-card-title',
    );
    expect(screen.getByText('Últimos cadastros de exemplo.')).toBeTruthy();
  });

  it('a tabela e o contêiner de rolagem focável são nomeados pelo título', () => {
    render(<SignupsTableCard rows={ROWS} />);

    expect(screen.getByRole('table', { name: 'Registros recentes' })).toBeTruthy();
    const regions = screen.getAllByRole('region', { name: 'Registros recentes' });
    const scroll = regions.find((region) => region.tabIndex === 0);
    expect(scroll).toBeTruthy();
  });

  it('mostra os cabeçalhos na ordem e uma linha por registro', () => {
    render(<SignupsTableCard rows={ROWS} />);

    const headers = screen.getAllByRole('columnheader').map((header) => header.textContent);
    expect(headers).toEqual(['E-mail', 'Data de cadastro', 'Status', 'Visitas']);

    const [, ...bodyRows] = screen.getAllByRole('row');
    expect(bodyRows).toHaveLength(5);
    expect(cellTexts(bodyRows[0])).toEqual(['ana.costa@exemplo.com', '27/10/2026', 'Ativo', '18']);
    expect(cellTexts(bodyRows[1])).toEqual(['bruno.lima@exemplo.com', '26/10/2026', 'Pendente', '3']);
    expect(cellTexts(bodyRows[3])).toEqual(['diego.alves@exemplo.com', '24/10/2026', 'Inativo', '0']);
    expect(cellTexts(bodyRows[4])).toEqual(['elisa.rocha@exemplo.com', '23/10/2026', 'Ativo', '1.234']);
  });

  it('o status é um Badge com texto', () => {
    render(<SignupsTableCard rows={ROWS} />);

    expect(screen.getAllByText('Ativo')).toHaveLength(3);
    const pending = screen.getByText('Pendente');
    expect(pending.tagName).toBe('SPAN');
    expect(pending.parentElement?.tagName).toBe('TD');
  });

  it('sem registros, mostra o estado vazio padrão da Table', () => {
    render(<SignupsTableCard rows={[]} />);

    expect(screen.getByText('Nenhum registro encontrado.')).toBeTruthy();
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });
});
