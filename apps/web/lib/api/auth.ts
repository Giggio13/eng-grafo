import {
  authResponseSchema,
  sessionResponseSchema,
  type AuthResponse,
  type AuthUser,
  type LoginRequest,
  type RegisterRequest,
} from '@projeto-web/shared';
import { apiRequest } from './client';
import { isApiError } from './errors';

/** `POST /auth/register`: cria a conta e já grava o cookie da sessão. */
export function register(body: RegisterRequest): Promise<AuthResponse> {
  return apiRequest('/auth/register', { method: 'POST', body, schema: authResponseSchema });
}

/** `POST /auth/login`: grava o cookie da sessão. */
export function login(body: LoginRequest): Promise<AuthResponse> {
  return apiRequest('/auth/login', { method: 'POST', body, schema: authResponseSchema });
}

/** `POST /auth/logout`: limpa o cookie (idempotente). */
export function logout(): Promise<void> {
  return apiRequest('/auth/logout', { method: 'POST' });
}

/** `GET /auth/session`: o usuário logado, ou `null` sem sessão válida (401). */
export async function getSessionUser(): Promise<AuthUser | null> {
  try {
    const { user } = await apiRequest('/auth/session', { schema: sessionResponseSchema });
    return user;
  } catch (error) {
    if (isApiError(error) && error.status === 401) {
      return null;
    }
    throw error;
  }
}
