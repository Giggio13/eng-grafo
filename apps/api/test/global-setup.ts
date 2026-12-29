import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
// O `globalSetup` roda antes dos `setupFiles`: importa as mesmas variáveis de teste.
import './setup-env';

const API_ROOT = join(__dirname, '..');

/**
 * Recria o SQLite de teste uma vez por execução do jest, aplicando as
 * migrações. O `file:./test.db` da `DATABASE_URL` é relativo a `prisma/`.
 */
export default function globalSetup(): void {
  for (const file of ['test.db', 'test.db-journal']) {
    rmSync(join(API_ROOT, 'prisma', file), { force: true });
  }

  execSync('npx --no-install prisma migrate deploy', {
    cwd: API_ROOT,
    env: process.env,
    stdio: 'inherit',
  });
}
