import { apiErrorResponseSchema } from '@projeto-web/shared';
import { getApiBaseUrl } from './config';
import { ApiError, GENERIC_ERROR_MESSAGE } from './errors';

/** O mínimo de um schema zod que o cliente usa para validar a resposta. */
export interface ResponseSchema<T> {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  method?: HttpMethod;
  /** Serializado em JSON; só com corpo o `Content-Type` é enviado. */
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export interface RequestOptionsWithSchema<T> extends RequestOptions {
  /** Schema do corpo de sucesso; sem ele, o corpo é ignorado. */
  schema: ResponseSchema<T>;
}

/**
 * Única porta de saída do web para a api. Sempre envia o cookie da sessão
 * (`credentials: 'include'`), nunca usa o cache de dados do Next e converte
 * qualquer falha em `ApiError`.
 */
export function apiRequest<T>(path: string, options: RequestOptionsWithSchema<T>): Promise<T>;
export function apiRequest(path: string, options?: RequestOptions): Promise<void>;
export async function apiRequest<T>(
  path: string,
  options: RequestOptions & { schema?: ResponseSchema<T> } = {},
): Promise<T | void> {
  const { method = 'GET', body, headers, signal, schema } = options;
  const hasBody = body !== undefined;

  let response: Response;
  let text: string;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: hasBody ? JSON.stringify(body) : undefined,
      credentials: 'include',
      cache: 'no-store',
      signal,
    });
    text = response.status === 204 ? '' : await response.text();
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new ApiError(0, GENERIC_ERROR_MESSAGE);
  }

  const data = parseJson(text);

  if (!response.ok) {
    const parsed = apiErrorResponseSchema.safeParse(data);
    if (parsed.success) {
      throw new ApiError(response.status, parsed.data.message, parsed.data.issues);
    }
    throw new ApiError(response.status, GENERIC_ERROR_MESSAGE);
  }

  if (!schema) {
    return undefined;
  }

  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new ApiError(response.status, GENERIC_ERROR_MESSAGE);
  }
  return parsed.data;
}

function parseJson(text: string): unknown {
  if (!text) {
    return undefined;
  }
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isAbortError(error: unknown): boolean {
  // `DOMException` nem sempre herda de `Error` (jsdom), então compara o nome.
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}
