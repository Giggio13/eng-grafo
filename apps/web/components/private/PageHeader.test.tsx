import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PageHeader } from './PageHeader';

afterEach(() => {
  cleanup();
});

describe('PageHeader', () => {
  it('renderiza o título como h1 heading-1 e a descrição', () => {
    render(<PageHeader title="Perfil" description="Gerencie o e-mail e a senha da sua conta." />);

    const heading = screen.getByRole('heading', { level: 1, name: 'Perfil' });
    expect(heading.classList.contains('heading-1')).toBe(true);
    const description = screen.getByText('Gerencie o e-mail e a senha da sua conta.');
    expect(description.tagName).toBe('P');
    expect(heading.nextElementSibling).toBe(description);
  });

  it('sem descrição e sem ações, mostra só o título', () => {
    const { container } = render(<PageHeader title="Perfil" />);

    expect(container.querySelector('p')).toBeNull();
    expect((container.firstElementChild as HTMLElement).children).toHaveLength(1);
  });

  it('renderiza as ações num contêiner separado do título', () => {
    const { container } = render(
      <PageHeader title="Dashboard" actions={<button type="button">Atualizar</button>} />,
    );

    const header = container.firstElementChild as HTMLElement;
    const button = screen.getByRole('button', { name: 'Atualizar' });
    expect(header.children).toHaveLength(2);
    expect(header.lastElementChild?.contains(button)).toBe(true);
    expect(header.firstElementChild?.contains(button)).toBe(false);
    expect(screen.getAllByRole('heading')).toHaveLength(1);
  });
});
