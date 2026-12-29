import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
import type { ApiErrorResponse, ValidationIssue } from '@projeto-web/shared';
import type { z } from 'zod';

export const VALIDATION_ERROR_MESSAGE = 'Dados inválidos';

/**
 * Valida o valor recebido contra um schema zod (os mesmos do `@projeto-web/shared`)
 * e devolve o valor já parseado. Uso: `@Body(new ZodValidationPipe(schema))`.
 */
@Injectable()
export class ZodValidationPipe<TSchema extends z.ZodType> implements PipeTransform {
  constructor(private readonly schema: TSchema) {}

  transform(value: unknown): z.output<TSchema> {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      const issues: ValidationIssue[] = result.error.issues.map((issue) => ({
        path: issue.path.map((key) => (typeof key === 'symbol' ? String(key) : key)),
        message: issue.message,
      }));
      const body: ApiErrorResponse = {
        statusCode: 400,
        message: VALIDATION_ERROR_MESSAGE,
        issues,
      };
      throw new BadRequestException(body);
    }

    return result.data;
  }
}
