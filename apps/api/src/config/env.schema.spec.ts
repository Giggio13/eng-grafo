import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateEnv } from './env.schema';

const validEnv = {
  JWT_SECRET: 'a'.repeat(32),
  DATABASE_URL: 'file:./dev.db',
};

/** Lê um arquivo `CHAVE=valor`, ignorando linhas vazias e comentários. */
function parseEnvFile(path: string): Record<string, string> {
  const entries = readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'))
    .map((line) => {
      const separator = line.indexOf('=');
      return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
    });
  return Object.fromEntries(entries);
}

describe('validateEnv', () => {
  it('aplica os padrões das variáveis opcionais', () => {
    expect(validateEnv(validEnv)).toEqual({
      NODE_ENV: 'development',
      PORT: 4000,
      JWT_SECRET: 'a'.repeat(32),
      DATABASE_URL: 'file:./dev.db',
      WEB_ORIGIN: 'http://localhost:3000',
    });
  });

  it('converte PORT de string para número', () => {
    expect(validateEnv({ ...validEnv, PORT: '4100' }).PORT).toBe(4100);
  });

  it('falha sem JWT_SECRET', () => {
    expect(() => validateEnv({ DATABASE_URL: 'file:./dev.db' })).toThrow(/JWT_SECRET/);
  });

  it('falha com JWT_SECRET curto', () => {
    expect(() => validateEnv({ ...validEnv, JWT_SECRET: 'curto' })).toThrow(/JWT_SECRET/);
  });

  it('falha sem DATABASE_URL', () => {
    expect(() => validateEnv({ JWT_SECRET: validEnv.JWT_SECRET })).toThrow(/DATABASE_URL/);
  });

  it('falha com DATABASE_URL fora de file:', () => {
    expect(() =>
      validateEnv({ ...validEnv, DATABASE_URL: 'postgresql://localhost/db' }),
    ).toThrow(/DATABASE_URL/);
  });

  it('falha com WEB_ORIGIN inválida', () => {
    expect(() => validateEnv({ ...validEnv, WEB_ORIGIN: 'não é url' })).toThrow(/WEB_ORIGIN/);
  });

  it('falha com NODE_ENV desconhecido', () => {
    expect(() => validateEnv({ ...validEnv, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });

  it('falha com PORT inválida', () => {
    expect(() => validateEnv({ ...validEnv, PORT: 'abc' })).toThrow(/PORT/);
  });

  it('aceita o apps/api/.env.example', () => {
    const example = parseEnvFile(join(__dirname, '..', '..', '.env.example'));

    const keys = ['DATABASE_URL', 'JWT_SECRET', 'NODE_ENV', 'PORT', 'WEB_ORIGIN'];

    expect(Object.keys(example).sort()).toEqual(keys);
    expect(() => validateEnv(example)).not.toThrow();
  });
});
