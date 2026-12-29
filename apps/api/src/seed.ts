import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { PasswordHasher } from './common/security/password-hasher';
import { validateEnv } from './config/env.schema';
import { DEMO_USER_EMAIL, DEMO_USER_PASSWORD, seedDemoUser } from './database/seed-demo-user';

/**
 * Ponto de entrada do `npm run db:seed` (compilado em `dist/seed.js`). Roda
 * fora do Nest, então carrega o `apps/api/.env` com o próprio Node.
 */
async function main(): Promise<void> {
  const envFile = join(__dirname, '..', '.env');
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
  validateEnv(process.env);

  const prisma = new PrismaClient();
  try {
    await seedDemoUser(prisma, new PasswordHasher());
    console.log(`Usuário demo pronto: ${DEMO_USER_EMAIL} / ${DEMO_USER_PASSWORD}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
