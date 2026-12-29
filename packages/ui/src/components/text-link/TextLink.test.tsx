import { describe, expect, it } from 'vitest';
import { textLinkClassName } from './TextLink';

describe('textLinkClassName', () => {
  it('gera a classe do link de texto', () => {
    expect(textLinkClassName()).toBe('link');
  });

  it('concatena o className extra', () => {
    expect(textLinkClassName('extra')).toBe('link extra');
  });
});
