import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Logo, logoLinkClassName } from './Logo';

afterEach(() => {
  cleanup();
});

describe('Logo', () => {
  it('esconde o monograma dos leitores de tela', () => {
    const { container } = render(<Logo />);

    const monogram = container.querySelector('.monogram');
    expect(monogram?.textContent).toBe('PW');
    expect(monogram?.getAttribute('aria-hidden')).toBe('true');
  });

  it('mostra o nome na variante full (padrão)', () => {
    const { container } = render(<Logo />);

    const name = screen.getByText('Projeto Web');
    expect(name.classList.contains('name')).toBe(true);
    expect(name.classList.contains('responsiveName')).toBe(false);
    expect(container.textContent).toBe('PWProjeto Web');
  });

  it('não renderiza o nome na variante compact', () => {
    const { container } = render(<Logo variant="compact" />);

    expect(screen.queryByText('Projeto Web')).toBeNull();
    expect(container.textContent).toBe('PW');
  });

  it('marca o nome para esconder abaixo de sm na variante responsive', () => {
    render(<Logo variant="responsive" />);

    const name = screen.getByText('Projeto Web');
    expect(name.classList.contains('name')).toBe(true);
    expect(name.classList.contains('responsiveName')).toBe(true);
  });

  it('aceita className extra no contêiner', () => {
    const { container } = render(<Logo className="extra" />);

    expect(container.firstElementChild?.className).toBe('logo extra');
  });
});

describe('logoLinkClassName', () => {
  it('gera a classe do link, com className extra opcional', () => {
    expect(logoLinkClassName()).toBe('link');
    expect(logoLinkClassName('extra')).toBe('link extra');
  });
});
