import type { PrismaClient } from '@prisma/client';
import type { PasswordHasher } from '../common/security/password-hasher';

/** Credencial pública do usuário de demonstração (só para desenvolvimento). */
export const DEMO_USER_EMAIL = 'demo@exemplo.com';
export const DEMO_USER_PASSWORD = 'demo12345';

/** Parte do Prisma usada pelo seed (facilita o mock nos testes). */
export type SeedPrisma = { user: Pick<PrismaClient['user'], 'upsert'> };

/**
 * Cria o usuário demo ou, se ele já existir, restaura a senha demo.
 * Idempotente: pode ser executado quantas vezes for preciso.
 */
export async function seedDemoUser(
  prisma: SeedPrisma,
  passwordHasher: Pick<PasswordHasher, 'hash'>,
): Promise<void> {
  const passwordHash = await passwordHasher.hash(DEMO_USER_PASSWORD);

  await prisma.user.upsert({
    where: { email: DEMO_USER_EMAIL },
    create: { email: DEMO_USER_EMAIL, passwordHash },
    update: { passwordHash },
  });
}
