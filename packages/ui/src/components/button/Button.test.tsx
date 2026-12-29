import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, buttonClassName } from './Button';

afterEach(() => {
  cleanup();
});

describe('Button', () => {
  it('usa primary, md e type="button" por padrão', () => {
    render(<Button>Salvar</Button>);

    const button = screen.getByRole('button', { name: 'Salvar' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.classList.contains('primary')).toBe(true);
    expect(button.classList.contains('md')).toBe(true);
    expect(button.classList.contains('block')).toBe(false);
    expect(button.hasAttribute('aria-busy')).toBe(false);
  });

  it('aplica variante, tamanho, block e type explícito', () => {
    render(
      <Button variant="danger" size="lg" block type="submit">
        Excluir
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Excluir' });
    expect(button.getAttribute('type')).toBe('submit');
    expect(button.classList.contains('danger')).toBe(true);
    expect(button.classList.contains('lg')).toBe(true);
    expect(button.classList.contains('block')).toBe(true);
    expect(button.classList.contains('primary')).toBe(false);
  });

  it('carregando fica desabilitado, com aria-busy e Spinner aria-hidden', () => {
    const { container } = render(<Button loading>Entrar</Button>);

    const button = screen.getByRole('button', { name: 'Entrar' });
    expect(button.hasAttribute('disabled')).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByRole('status')).toBeNull();

    const spinner = container.querySelector('.spinner');
    expect(spinner).not.toBeNull();
    expect(spinner?.getAttribute('aria-hidden')).toBe('true');
  });

  it('carregando troca o rótulo sem perder o espaço do rótulo padrão', () => {
    render(
      <Button loading loadingLabel="Entrando…">
        Entrar
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Entrando…' });
    const reserved = button.querySelector('.reservedLabel');
    expect(reserved?.textContent).toBe('Entrar');
    expect(reserved?.getAttribute('aria-hidden')).toBe('true');
  });

  it('ignora cliques enquanto carrega', () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Enviar
      </Button>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('dispara o clique quando não está carregando', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Enviar</Button>);

    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('buttonClassName', () => {
  it('gera as mesmas classes do Button para links', () => {
    const classes = buttonClassName({ variant: 'secondary', size: 'sm', block: true, className: 'extra' }).split(' ');

    expect(classes).toEqual(['button', 'secondary', 'sm', 'block', 'extra']);
  });

  it('usa primary e md por padrão', () => {
    expect(buttonClassName().split(' ')).toEqual(['button', 'primary', 'md']);
  });
});
