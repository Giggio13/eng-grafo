import type { AuthUser } from '@projeto-web/shared';
import type { User } from '../usuario/user';

/** Resultado de registro e login: o usuário público e o JWT que vai no cookie. */
export interface AuthResult {
  user: AuthUser;
  token: string;
}

/** Expõe só o id e o e-mail, nunca o hash da senha. */
export function toAuthUser(user: Pick<User, 'id' | 'email'>): AuthUser {
  return { id: user.id, email: user.email };
}
