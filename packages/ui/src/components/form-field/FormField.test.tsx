import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Input } from '../input/Input';
import { FormField } from './FormField';
import { Label } from './Label';

afterEach(() => {
  cleanup();
});

describe('Input', () => {
  it('sem erro, não marca aria-invalid', () => {
    render(<Input aria-label="E-mail" type="email" />);

    const input = screen.getByRole('textbox', { name: 'E-mail' });
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(input.getAttribute('type')).toBe('email');
    expect(input.classList.contains('input')).toBe(true);
  });

  it('com invalid, marca aria-invalid="true"', () => {
    render(<Input aria-label="E-mail" invalid />);

    expect(screen.getByRole('textbox', { name: 'E-mail' }).getAttribute('aria-invalid')).toBe('true');
  });

  it('repassa disabled e readOnly ao <input>', () => {
    render(
      <>
        <Input aria-label="Desabilitado" disabled />
        <Input aria-label="Somente leitura" readOnly defaultValue="valor" />
      </>,
    );

    expect(screen.getByRole('textbox', { name: 'Desabilitado' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Somente leitura' }).hasAttribute('readonly')).toBe(true);
  });
});

describe('Label', () => {
  it('desabilitado ganha a classe de texto desabilitado', () => {
    const { container } = render(<Label disabled>Nome</Label>);

    expect(container.querySelector('label')?.classList.contains('disabled')).toBe(true);
  });
});

describe('FormField', () => {
  it('associa o rótulo ao campo por for/id e marca aria-required', () => {
    const { container } = render(<FormField id="email" label="E-mail" type="email" />);

    const input = screen.getByLabelText('E-mail');
    expect(input.id).toBe('email');
    expect(container.querySelector('label')?.getAttribute('for')).toBe('email');
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(input.hasAttribute('aria-describedby')).toBe(false);
  });

  it('sem erro, aria-describedby aponta para a ajuda', () => {
    const { container } = render(<FormField id="senha" label="Senha" help="Mínimo de 8 caracteres." />);

    const input = screen.getByLabelText('Senha');
    expect(input.getAttribute('aria-describedby')).toBe('senha-help');
    expect(container.querySelector('#senha-help')?.textContent).toBe('Mínimo de 8 caracteres.');
    expect(container.querySelector('#senha-error')).toBeNull();
  });

  it('com erro, a mensagem substitui a ajuda e o campo fica inválido', () => {
    const { container, rerender } = render(
      <FormField id="senha" label="Senha" help="Mínimo de 8 caracteres." error="Informe a senha." />,
    );

    const input = screen.getByLabelText('Senha');
    expect(input.getAttribute('aria-describedby')).toBe('senha-error');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(container.querySelector('#senha-error')?.textContent).toBe('Informe a senha.');
    expect(container.querySelector('#senha-error')?.hasAttribute('role')).toBe(false);
    expect(container.querySelector('#senha-help')).toBeNull();

    rerender(<FormField id="senha" label="Senha" help="Mínimo de 8 caracteres." />);

    expect(input.getAttribute('aria-describedby')).toBe('senha-help');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(container.querySelector('#senha-error')).toBeNull();
  });

  it('repassa as demais props ao Input', () => {
    render(<FormField id="email" label="E-mail" type="email" autoComplete="email" placeholder="voce@exemplo.com" disabled />);

    const input = screen.getByLabelText('E-mail');
    expect(input.getAttribute('autocomplete')).toBe('email');
    expect(input.getAttribute('placeholder')).toBe('voce@exemplo.com');
    expect(input.hasAttribute('disabled')).toBe(true);
  });
});
