import { z } from 'zod';

/** Um problema de validação de um campo da requisição. */
export const validationIssueSchema = z.object({
  /** Caminho do campo inválido, ex.: `['email']` ou `['items', 0, 'name']`. */
  path: z.array(z.union([z.string(), z.number()])),
  message: z.string(),
});

/** Corpo de erro devolvido pela api (os erros de validação trazem `issues`). */
export const apiErrorResponseSchema = z.object({
  statusCode: z.number().int(),
  message: z.string(),
  issues: z.array(validationIssueSchema).optional(),
});

export type ValidationIssue = z.infer<typeof validationIssueSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
