/** Problema de validação no formato do zod (`path` + `message`). */
interface ParseIssue {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

/** O que `schema.safeParse()` devolve, sem depender do `zod` no web. */
type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: readonly ParseIssue[] } };

interface ParsableSchema<T> {
  safeParse(input: unknown): ParseResult<T>;
}

/** Primeira mensagem de erro de cada campo; campos válidos ficam de fora. */
export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: FieldErrors<Extract<keyof T, string>> };

/**
 * Valida `values` com um schema do `@projeto-web/shared`. No sucesso devolve o
 * `data` do schema (e-mail aparado etc.), que é o que vai para a api.
 */
export function validate<T>(schema: ParsableSchema<T>, values: unknown): ValidationResult<T> {
  const result = schema.safeParse(values);
  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && !(field in errors)) {
      errors[field] = issue.message;
    }
  }
  return { success: false, errors: errors as FieldErrors<Extract<keyof T, string>> };
}
