import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Avatar } from './Avatar';
import { getInitials } from './get-initials';

afterEach(() => {
  cleanup();
});

describe('getInitials', () => {
  it.each([
    ['maria.silva@exemplo.com', 'MS'],
    ['joao@exemplo.com', 'JO'],
    ['ana_paula-souza@exemplo.com', 'AP'],
    ['x@exemplo.com', 'X'],
  ])('%s → %s', (email, initials) => {
    expect(getInitials(email)).toBe(initials);
  });

  it('descarta partes vazias entre separadores', () => {
    expect(getInitials('.maria..silva@exemplo.com')).toBe('MS');
  });

  it('resultado vazio vira ?', () => {
    expect(getInitials('@exemplo.com')).toBe('?');
    expect(getInitials('._+-@exemplo.com')).toBe('?');
    expect(getInitials('')).toBe('?');
  });
});

describe('Avatar', () => {
  it('mostra as iniciais e fica aria-hidden', () => {
    const { container } = render(<Avatar email="maria.silva@exemplo.com" />);

    const avatar = container.firstElementChild as HTMLElement;
    expect(avatar.textContent).toBe('MS');
    expect(avatar.getAttribute('aria-hidden')).toBe('true');
  });

  it('usa o tamanho md por padrão e aceita sm', () => {
    const { container, rerender } = render(<Avatar email="joao@exemplo.com" />);
    const avatar = () => container.firstElementChild as HTMLElement;

    expect(avatar().classList.contains('md')).toBe(true);

    rerender(<Avatar email="joao@exemplo.com" size="sm" />);
    expect(avatar().classList.contains('sm')).toBe(true);
    expect(avatar().classList.contains('md')).toBe(false);
  });
});
