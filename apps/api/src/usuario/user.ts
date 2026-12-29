/**
 * Usuário do domínio, desacoplado dos tipos gerados pelo Prisma.
 */
export interface User {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}
