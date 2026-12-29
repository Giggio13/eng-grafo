import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ActivityFeedCard, type ActivityFeedItem } from './ActivityFeedCard';

afterEach(() => {
  cleanup();
});

const ACTIVITIES: ActivityFeedItem[] = [
  {
    id: 'activity-1',
    email: 'ana.costa@exemplo.com',
    action: 'criou uma conta.',
    occurredAt: '2026-10-27T09:42',
  },
  {
    id: 'activity-2',
    email: 'carla.mendes@exemplo.com',
    action: 'atualizou o e-mail.',
    occurredAt: '2026-10-26T18:15',
  },
];

describe('ActivityFeedCard', () => {
  it('é uma seção "Atividades recentes" com a descrição', () => {
    render(<ActivityFeedCard activities={ACTIVITIES} />);

    expect(screen.getByRole('region', { name: 'Atividades recentes' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Atividades recentes' })).toBeTruthy();
    expect(screen.getByText('Ações mais recentes dos usuários.')).toBeTruthy();
  });

  it('lista os itens numa <ul> nomeada pelo título, na ordem recebida', () => {
    render(<ActivityFeedCard activities={ACTIVITIES} />);

    const list = screen.getByRole('list', { name: 'Atividades recentes' });
    expect(list.getAttribute('aria-labelledby')).toBe('activity-card-title');
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toContain('ana.costa@exemplo.com criou uma conta.');
    expect(items[1]?.textContent).toContain('carla.mendes@exemplo.com atualizou o e-mail.');
  });

  it('cada item tem o Avatar oculto com as iniciais e a data em <time>', () => {
    render(<ActivityFeedCard activities={ACTIVITIES} />);

    const [first] = within(screen.getByRole('list')).getAllByRole('listitem');
    if (!first) throw new Error('item não encontrado');

    const avatar = first.querySelector('[aria-hidden="true"]');
    expect(avatar?.textContent).toBe('AC');

    const email = within(first).getByText('ana.costa@exemplo.com');
    expect(email.parentElement?.textContent).toBe('ana.costa@exemplo.com criou uma conta.');

    const time = within(first).getByText('27/10/2026 às 09:42');
    expect(time.tagName).toBe('TIME');
    expect(time.getAttribute('dateTime')).toBe('2026-10-27T09:42');
    expect(time.classList.contains('caption')).toBe(true);
  });

  it('sem atividades, mostra "Nenhuma atividade recente." no lugar da lista', () => {
    render(<ActivityFeedCard activities={[]} />);

    const empty = screen.getByText('Nenhuma atividade recente.');
    expect(empty.classList.contains('caption')).toBe(true);
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Atividades recentes' })).toBeTruthy();
  });
});
