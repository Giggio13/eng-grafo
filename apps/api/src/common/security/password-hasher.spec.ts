import { PasswordHasher } from './password-hasher';

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher();

  it('gera um hash bcrypt de custo 10 diferente da senha', async () => {
    const hash = await hasher.hash('senha-secreta');

    expect(hash).not.toBe('senha-secreta');
    expect(hash).toMatch(/^\$2[aby]\$10\$/);
  });

  it('confere a senha certa e recusa a errada', async () => {
    const hash = await hasher.hash('senha-secreta');

    await expect(hasher.compare('senha-secreta', hash)).resolves.toBe(true);
    await expect(hasher.compare('outra-senha', hash)).resolves.toBe(false);
  });
});
