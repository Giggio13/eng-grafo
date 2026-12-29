/** Base usada quando `NEXT_PUBLIC_API_URL` não está definida (portas fixas do plano). */
export const DEFAULT_API_BASE_URL = 'http://localhost:4000/api';

/**
 * Base da api, já com o prefixo `/api` e sem barra final. Os caminhos do
 * cliente são relativos a ela (`/auth/login`, `/users/me`).
 */
export function getApiBaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_API_URL?.trim();
  return (value || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
}
