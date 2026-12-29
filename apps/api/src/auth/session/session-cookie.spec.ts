import {
  clearSessionCookieOptions,
  SESSION_MAX_AGE_MS,
  sessionCookieOptions,
} from './session-cookie';

describe('sessionCookieOptions', () => {
  it('usa cookie httpOnly, SameSite=Lax, path raiz e validade de 7 dias', () => {
    expect(sessionCookieOptions('development')).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: SESSION_MAX_AGE_MS,
    });
    expect(SESSION_MAX_AGE_MS).toBe(604_800_000);
  });

  it('marca o cookie como Secure só em produção', () => {
    expect(sessionCookieOptions('production').secure).toBe(true);
    expect(sessionCookieOptions('test').secure).toBe(false);
    expect(sessionCookieOptions('development').secure).toBe(false);
  });
});

describe('clearSessionCookieOptions', () => {
  it('repete os atributos do cookie, sem maxAge', () => {
    expect(clearSessionCookieOptions('development')).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
    });
    expect(clearSessionCookieOptions('development')).not.toHaveProperty('maxAge');
    expect(clearSessionCookieOptions('development')).not.toHaveProperty('expires');
  });

  it('marca como Secure só em produção', () => {
    expect(clearSessionCookieOptions('production').secure).toBe(true);
    expect(clearSessionCookieOptions('test').secure).toBe(false);
    expect(clearSessionCookieOptions('development').secure).toBe(false);
  });
});
