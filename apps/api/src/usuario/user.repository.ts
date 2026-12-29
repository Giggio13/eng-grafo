import type { User } from './user';

export interface CreateUserData {
  email: string;
  passwordHash: string;
}

export interface UpdateUserData {
  email?: string;
  passwordHash?: string;
}

/**
 * Porta de persistência de usuários. A classe abstrata serve de token de
 * injeção; a implementação concreta é registrada no `UserPersistenceModule`.
 */
export abstract class UserRepository {
  abstract findById(id: string): Promise<User | null>;
  abstract findByEmail(email: string): Promise<User | null>;
  abstract create(data: CreateUserData): Promise<User>;
  abstract update(id: string, data: UpdateUserData): Promise<User>;
}
