import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Card } from './Card';

afterEach(() => {
  cleanup();
});

describe('Card', () => {
  it('com título, renderiza <section> rotulada pelo heading h2', () => {
    const { container } = render(
      <Card title="Recursos" description="O que vem pronto.">
        Conteúdo
      </Card>,
    );

    const heading = screen.getByRole('heading', { level: 2, name: 'Recursos' });
    const section = container.firstElementChild as HTMLElement;
    expect(section.tagName).toBe('SECTION');
    expect(section.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(heading.id).not.toBe('');
    expect(heading.classList.contains('heading-3')).toBe(true);
    expect(screen.getByRole('region', { name: 'Recursos' })).toBe(section);
    expect(screen.getByText('O que vem pronto.').classList.contains('caption')).toBe(true);
  });

  it('titleId define o id do heading e o aria-labelledby da section', () => {
    const { container } = render(<Card title="E-mail" titleId="email-card-title" />);

    const heading = screen.getByRole('heading', { level: 2, name: 'E-mail' });
    const section = container.firstElementChild as HTMLElement;
    expect(heading.id).toBe('email-card-title');
    expect(section.getAttribute('aria-labelledby')).toBe('email-card-title');
    expect(screen.getByRole('region', { name: 'E-mail' })).toBe(section);
  });

  it('as muda o nível do heading', () => {
    render(<Card title="Projeto Web" as="h1" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Projeto Web' })).not.toBeNull();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });

  it('sem título, renderiza <div> sem aria-labelledby', () => {
    const { container } = render(<Card>Conteúdo</Card>);

    const card = container.firstElementChild as HTMLElement;
    expect(card.tagName).toBe('DIV');
    expect(card.hasAttribute('aria-labelledby')).toBe(false);
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('aplica a variante default por padrão e aceita raised', () => {
    const { container, rerender } = render(<Card>Conteúdo</Card>);
    const card = () => container.firstElementChild as HTMLElement;

    expect(card().classList.contains('default')).toBe(true);

    rerender(<Card variant="raised">Conteúdo</Card>);
    expect(card().classList.contains('raised')).toBe(true);
    expect(card().classList.contains('default')).toBe(false);
  });

  it('renderiza o rodapé com as ações', () => {
    const { container } = render(<Card footer={<button type="button">Salvar</button>}>Conteúdo</Card>);

    const footer = container.querySelector('.footer');
    expect(footer?.querySelector('button')?.textContent).toBe('Salvar');
    expect(container.querySelector('footer')).toBeNull();
  });
});
