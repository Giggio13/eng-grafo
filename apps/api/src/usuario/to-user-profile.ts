import type { UserProfile } from '@projeto-web/shared';
import type { User } from './user';

/** Expõe o id, o e-mail e as datas em ISO 8601, nunca o hash da senha. */
export function toUserProfile(user: User): UserProfile {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
