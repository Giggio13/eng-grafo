import { z } from 'zod';

/** Nome do cookie httpOnly que guarda o JWT da sessão. */
export const SESSION_COOKIE_NAME = 'session';

/** E-mail aparado nas pontas; as mensagens são as de `design/telas`. */
export const emailSchema = z
  .string({ error: 'Informe o e-mail.' })
  .trim()
  .min(1, { error: 'Informe o e-mail.', abort: true })
  .pipe(z.email({ error: 'Informe um e-mail válido.' }).max(254));

/** Corpo de `POST /api/auth/register`. A confirmação de senha é só do cliente. */
export const registerRequestSchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: 'Informe a senha.' })
    .min(1, { error: 'Informe a senha.', abort: true })
    .min(8, 'A senha deve ter pelo menos 8 caracteres.')
    // O bcrypt ignora o que passa de 72 bytes.
    .max(72),
});

/** Corpo de `POST /api/auth/login`. */
export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string({ error: 'Informe a senha.' }).min(1, 'Informe a senha.'),
});

/** Usuário da sessão, como a api o expõe (nunca com o hash da senha). */
export const authUserSchema = z.object({
  id: z.string(),
  email: z.string(),
});

/** Resposta de registro e login (o token vai só no cookie). */
export const authResponseSchema = z.object({
  user: authUserSchema,
});

/** Resposta de `GET /api/auth/session`: o mesmo formato de registro e login. */
export const sessionResponseSchema = authResponseSchema;

export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;
export type SessionResponse = z.infer<typeof sessionResponseSchema>;
