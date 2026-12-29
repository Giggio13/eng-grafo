import { PasswordHasher } from '../common/security/password-hasher';
import {
  DEMO_USER_EMAIL,
  DEMO_USER_PASSWORD,
  seedDemoUser,
  type SeedPrisma,
} from './seed-demo-user';

type UpsertArgs = { create: { passwordHash: string }; update: { passwordHash: string } };

describe('seedDemoUser', () => {
  const passwordHasher = new PasswordHasher();
  const upsert = jest.fn();
  const prisma = { user: { upsert } } as unknown as SeedPrisma;

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('faz upsert do usuário demo pelo e-mail', async () => {
    await seedDemoUser(prisma, passwordHasher);

    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert).toHaveBeenCalledWith({
      where: { email: DEMO_USER_EMAIL },
      create: { email: DEMO_USER_EMAIL, passwordHash: expect.any(String) },
      update: { passwordHash: expect.any(String) },
    });
  });

  it('grava o hash da senha demo, nunca a senha em texto puro', async () => {
    await seedDemoUser(prisma, passwordHasher);

    const [args] = upsert.mock.calls[0] as [UpsertArgs];
    expect(args.create.passwordHash).not.toBe(DEMO_USER_PASSWORD);
    expect(args.update.passwordHash).toBe(args.create.passwordHash);
    await expect(
      passwordHasher.compare(DEMO_USER_PASSWORD, args.create.passwordHash),
    ).resolves.toBe(true);
  });
});
