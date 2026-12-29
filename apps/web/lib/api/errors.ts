import type { ValidationIssue } from '@projeto-web/shared';

/** Mensagem usada quando a api não responde ou responde fora do contrato. */
export const GENERIC_ERROR_MESSAGE =
  'Não foi possível falar com o servidor. Tente novamente em instantes.';

/** Erro normalizado de toda chamada à api (`status: 0` é falha de rede). */
export class ApiError extends Error {
  readonly status: number;
  readonly issues?: ValidationIssue[];

  constructor(status: number, message: string, issues?: ValidationIssue[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    if (issues) {
      this.issues = issues;
    }
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
