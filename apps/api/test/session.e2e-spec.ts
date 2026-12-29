import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import {
  apiErrorResponseSchema,
  authResponseSchema,
  SESSION_COOKIE_NAME,
  sessionResponseSchema,
} from '@projeto-web/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/setup-app';

const PASSWORD = 'senha-segura-123';
const INVALID_SESSION_MESSAGE = 'Sessão inválida ou expirada.';

let sequence = 0;

/** E-mail único por caso, para os testes não dependerem de ordem nem de limpeza. */
function uniqueEmail(): string {
  sequence += 1;
  return `sessao-${Date.now()}-${sequence}@exemplo.com`;
}

function setCookieHeaders(response: request.Response): string[] {
  const header = response.headers['set-cookie'] as string | string[] | undefined;
  if (header === undefined) return [];
  return Array.isArray(header) ? header : [header];
}

function sessionCookie(response: request.Response): string | undefined {
  return setCookieHeaders(response).find((cookie) => cookie.startsWith(`${SESSION_COOKIE_NAME}=`));
}

/** Par `session=<token>` do `Set-Cookie`, como o navegador o reenviaria no `Cookie`. */
function cookiePair(response: request.Response): string {
  const cookie = sessionCookie(response);
  if (!cookie) throw new Error('Resposta sem cookie de sessão.');
  return cookie.split(';')[0];
}

describe('Sessão e logout (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = setupApp(moduleRef.createNestApplication());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  function register(email: string): request.Test {
    return request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email, password: PASSWORD });
  }

  function login(email: string): request.Test {
    return request(app.getHttpServer()).post('/api/auth/login').send({ email, password: PASSWORD });
  }

  function getSession(cookie?: string): request.Test {
    const req = request(app.getHttpServer()).get('/api/auth/session');
    return cookie === undefined ? req : req.set('Cookie', cookie);
  }

  function logout(cookie?: string): request.Test {
    const req = request(app.getHttpServer()).post('/api/auth/logout');
    return cookie === undefined ? req : req.set('Cookie', cookie);
  }

  function expectInvalidSession(response: request.Response): void {
    expect(apiErrorResponseSchema.parse(response.body)).toEqual({
      statusCode: 401,
      message: INVALID_SESSION_MESSAGE,
    });
  }

  it('cobre o ciclo login → session → logout → session 401', async () => {
    const email = uniqueEmail();
    await register(email).expect(201);

    const loggedIn = await login(email).expect(200);
    const { user } = authResponseSchema.parse(loggedIn.body);
    const cookie = cookiePair(loggedIn);

    const session = await getSession(cookie).expect(200);
    expect(sessionResponseSchema.parse(session.body)).toEqual({ user });
    expect(Object.keys(session.body as object)).toEqual(['user']);
    expect(JSON.stringify(session.body)).not.toMatch(/password|hash|\$2[aby]\$/i);

    const loggedOut = await logout(cookie).expect(204);
    expect(loggedOut.text).toBe('');
    const cleared = sessionCookie(loggedOut);
    expect(cleared).toBeDefined();
    expect(cleared).toMatch(new RegExp(`^${SESSION_COOKIE_NAME}=;`));
    expect(cleared).toContain('HttpOnly');
    expect(cleared).toContain('Path=/');
    const expires = /Expires=([^;]+)/.exec(cleared ?? '')?.[1];
    expect(expires).toBeDefined();
    expect(new Date(expires ?? '').getTime()).toBeLessThan(Date.now());

    // O navegador descarta o cookie expirado e não o envia mais.
    expectInvalidSession(await getSession().expect(401));
  });

  describe('GET /api/auth/session', () => {
    it('responde 401 sem cookie', async () => {
      expectInvalidSession(await getSession().expect(401));
    });

    it('responde 401 com cookie adulterado', async () => {
      const email = uniqueEmail();
      const registered = await register(email).expect(201);
      const cookie = cookiePair(registered);
      // Troca o primeiro caractere da assinatura (o último pode cair nos bits de padding).
      const signatureStart = cookie.lastIndexOf('.') + 1;
      const swapped = cookie[signatureStart] === 'A' ? 'B' : 'A';
      const tampered =
        cookie.slice(0, signatureStart) + swapped + cookie.slice(signatureStart + 1);

      expectInvalidSession(await getSession(tampered).expect(401));
      expectInvalidSession(await getSession(`${SESSION_COOKIE_NAME}=lixo`).expect(401));
    });

    it('responde 401 com token assinado por outro segredo', async () => {
      const email = uniqueEmail();
      const registered = await register(email).expect(201);
      const { user } = authResponseSchema.parse(registered.body);
      const forged = await new JwtService({
        secret: 'outro-segredo-com-pelo-menos-32-caracteres',
      }).signAsync({ sub: user.id });

      expectInvalidSession(await getSession(`${SESSION_COOKIE_NAME}=${forged}`).expect(401));
    });
  });

  describe('POST /api/auth/logout', () => {
    it('responde 204 mesmo sem cookie (idempotente)', async () => {
      const response = await logout().expect(204);

      expect(response.text).toBe('');
      expect(sessionCookie(response)).toMatch(new RegExp(`^${SESSION_COOKIE_NAME}=;`));
    });
  });
});
