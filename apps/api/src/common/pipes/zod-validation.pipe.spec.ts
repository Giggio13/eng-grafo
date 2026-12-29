import { BadRequestException } from '@nestjs/common';
import { apiErrorResponseSchema } from '@projeto-web/shared';
import { z } from 'zod';
import { VALIDATION_ERROR_MESSAGE, ZodValidationPipe } from './zod-validation.pipe';

const schema = z.object({
  email: z.email('E-mail inválido'),
  age: z.coerce.number().int().min(18, 'Idade mínima de 18 anos'),
});

function captureException(fn: () => unknown): BadRequestException {
  try {
    fn();
  } catch (error) {
    if (error instanceof BadRequestException) return error;
    throw error;
  }
  throw new Error('Era esperado um BadRequestException');
}

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(schema);

  it('devolve o valor parseado pelo schema', () => {
    expect(pipe.transform({ email: 'ana@exemplo.com', age: '30', extra: true })).toEqual({
      email: 'ana@exemplo.com',
      age: 30,
    });
  });

  it('lança 400 com as issues no formato do shared', () => {
    const exception = captureException(() => pipe.transform({ email: 'invalido', age: 10 }));

    expect(exception.getStatus()).toBe(400);
    expect(apiErrorResponseSchema.parse(exception.getResponse())).toEqual({
      statusCode: 400,
      message: VALIDATION_ERROR_MESSAGE,
      issues: [
        { path: ['email'], message: 'E-mail inválido' },
        { path: ['age'], message: 'Idade mínima de 18 anos' },
      ],
    });
  });

  it('aponta o caminho de campos aninhados', () => {
    const nested = new ZodValidationPipe(
      z.object({ items: z.array(z.object({ name: z.string() })) }),
    );

    const exception = captureException(() => nested.transform({ items: [{ name: 1 }] }));

    const body = apiErrorResponseSchema.parse(exception.getResponse());
    expect(body.issues?.[0]?.path).toEqual(['items', 0, 'name']);
  });
});
