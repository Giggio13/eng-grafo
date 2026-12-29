import { loginRequestSchema, registerRequestSchema } from '@projeto-web/shared';
import { describe, expect, it } from 'vitest';
import { validate } from './validation';

describe('validate', () => {
  it('devolve o data do schema no sucesso, com o e-mail aparado', () => {
    const result = validate(loginRequestSchema, {
      email: '  ana@exemplo.com ',
      password: ' segredo ',
    });

    expect(result).toEqual({
      success: true,
      data: { email: 'ana@exemplo.com', password: ' segredo ' },
    });
  });

  it('devolve a mensagem de cada campo inválido', () => {
    const result = validate(loginRequestSchema, { email: '', password: '' });

    expect(result).toEqual({
      success: false,
      errors: { email: 'Informe o e-mail.', password: 'Informe a senha.' },
    });
  });

  it('deixa de fora os campos sem erro', () => {
    const result = validate(loginRequestSchema, { email: 'ana', password: 'segredo' });

    expect(result).toEqual({ success: false, errors: { email: 'Informe um e-mail válido.' } });
  });

  it('fica só com a primeira mensagem de cada campo', () => {
    const schema = {
      safeParse: () => ({
        success: false as const,
        error: {
          issues: [
            { path: ['password'], message: 'Primeira.' },
            { path: ['password'], message: 'Segunda.' },
          ],
        },
      }),
    };

    expect(validate<{ password: string }>(schema, {})).toEqual({
      success: false,
      errors: { password: 'Primeira.' },
    });
  });

  it('usa as mensagens do schema de registro', () => {
    const result = validate(registerRequestSchema, { email: 'ana@exemplo.com', password: 'curta' });

    expect(result).toEqual({
      success: false,
      errors: { password: 'A senha deve ter pelo menos 8 caracteres.' },
    });
  });
});
