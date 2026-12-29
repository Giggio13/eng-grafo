import {
  profileResponseSchema,
  type ChangePasswordRequest,
  type ProfileResponse,
  type UpdateEmailRequest,
} from '@projeto-web/shared';
import { apiRequest } from './client';

/** `GET /users/me`: o perfil do usuário logado. */
export function getProfile(): Promise<ProfileResponse> {
  return apiRequest('/users/me', { schema: profileResponseSchema });
}

/** `PATCH /users/me/email`: troca o e-mail e devolve o perfil atualizado. */
export function updateEmail(body: UpdateEmailRequest): Promise<ProfileResponse> {
  return apiRequest('/users/me/email', { method: 'PATCH', body, schema: profileResponseSchema });
}

/** `PATCH /users/me/password`: troca a senha (204, sem corpo). */
export function changePassword(body: ChangePasswordRequest): Promise<void> {
  return apiRequest('/users/me/password', { method: 'PATCH', body });
}
