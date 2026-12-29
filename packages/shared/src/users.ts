import { z } from 'zod';
import { authUserSchema, emailSchema } from './auth';

/** Perfil do usuário logado (nunca com o hash da senha); datas em ISO 8601. */
export const userProfileSchema = authUserSchema.extend({
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

/** Resposta de `GET /api/users/me` e de `PATCH /api/users/me/email`. */
export const profileResponseSchema = z.object({
  user: userProfileSchema,
});

/**
 * Corpo de `PATCH /api/users/me/email`. "Diferente do atual" é regra só do
 * cliente (`design/telas/05-perfil.md`).
 */
export const updateEmailRequestSchema = z.object({
  email: emailSchema,
});

/**
 * Corpo de `PATCH /api/users/me/password`. Senhas não são aparadas e a
 * confirmação da nova senha é só do cliente.
 */
export const changePasswordRequestSchema = z
  .object({
    currentPassword: z
      .string({ error: 'Informe a senha atual.' })
      .min(1, 'Informe a senha atual.'),
    newPassword: z
      .string({ error: 'Informe a nova senha.' })
      .min(1, { error: 'Informe a nova senha.', abort: true })
      .min(8, 'A senha deve ter pelo menos 8 caracteres.')
      // O bcrypt ignora o que passa de 72 bytes.
      .max(72),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    error: 'A nova senha deve ser diferente da atual.',
    path: ['newPassword'],
  });

export type UserProfile = z.infer<typeof userProfileSchema>;
export type ProfileResponse = z.infer<typeof profileResponseSchema>;
export type UpdateEmailRequest = z.infer<typeof updateEmailRequestSchema>;
export type ChangePasswordRequest = z.infer<typeof changePasswordRequestSchema>;
