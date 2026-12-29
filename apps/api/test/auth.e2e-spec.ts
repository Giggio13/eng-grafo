import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  apiErrorResponseSchema,
  authResponseSchema,
  SESSION_COOKIE_NAME,
} from '@projeto-web/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/setup-app';

const PASSWORD = 'senha-segura-123';
const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha incorretos.';

let sequence = 0;

/** E-mail único por caso, para os testes não dependerem de ordem nem de limpeza. */
function uniqueEmail(): string {
  sequence += 1;
  return `pessoa-${Date.now()}-${sequence}@exemplo.com`;
}

function setCookieHeaders(response: request.Response): string[] {
  const header = response.headers['set-cookie'] as string | string[] | undefined;
  if (header === undefined) return [];
  return Array.isArray(header) ? header : [header];
}

function sessionCookie(response: request.Response): string | undefined {
  return setCookieHeaders(response).find((cookie) => cookie.startsWith(`${SESSION_COOKIE_NAME}=`));
}

describe('Autenticação (e2e)', () => {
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

  function register(body: object): request.Test {
    return request(app.getHttpServer()).post('/api/auth/register').send(body);
  }

  function login(body: object): request.Test {
    return request(app.getHttpServer()).post('/api/auth/login').send(body);
  }

  describe('POST /api/auth/register', () => {
    it('cria a conta, responde 201 com o usuário e abre a sessão no cookie', async () => {
      const email = uniqueEmail();

      const response = await register({ email, password: PASSWORD }).expect(201);

      const body = authResponseSchema.parse(response.body);
      expect(body.user.email).toBe(email);
      expect(Object.keys(response.body as object)).toEqual(['user']);
      expect(Object.keys(body.user).sort()).toEqual(['email', 'id']);
      expect(JSON.stringify(response.body)).not.toContain(PASSWORD);
      expect(JSON.stringify(response.body)).not.toMatch(/password|hash|\$2[aby]\$/i);

      const cookie = sessionCookie(response);
      expect(cookie).toBeDefined();
      expect(cookie).toMatch(new RegExp(`^${SESSION_COOKIE_NAME}=[^;]+`));
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
      expect(cookie).toContain('Path=/');
      expect(cookie).not.toContain('Secure');
    });

    it('responde 409 para e-mail duplicado, inclusive com maiúsculas e espaços', async () => {
      const email = uniqueEmail();
      await register({ email, password: PASSWORD }).expect(201);

      for (const duplicate of [email, `  ${email.toUpperCase()}  `]) {
        const response = await register({ email: duplicate, password: PASSWORD }).expect(409);

        expect(apiErrorResponseSchema.parse(response.body)).toEqual({
          statusCode: 409,
          message: 'Este e-mail já está cadastrado.',
        });
        expect(sessionCookie(response)).toBeUndefined();
      }
    });

    it('responde 400 com as issues para e-mail malformado e senha curta', async () => {
      const response = await register({ email: 'nao-e-email', password: 'curta' }).expect(400);

      const body = apiErrorResponseSchema.parse(response.body);
      expect(body.statusCode).toBe(400);
      expect(body.issues).toEqual(
        expect.arrayContaining([
          { path: ['email'], message: 'Informe um e-mail válido.' },
          { path: ['password'], message: 'A senha deve ter pelo menos 8 caracteres.' },
        ]),
      );
      expect(sessionCookie(response)).toBeUndefined();
    });
  });

  describe('POST /api/auth/login', () => {
    it('responde 200 com o usuário e abre a sessão no cookie', async () => {
      const email = uniqueEmail();
      const registered = await register({ email, password: PASSWORD }).expect(201);
      const { user } = authResponseSchema.parse(registered.body);

      const response = await login({ email: email.toUpperCase(), password: PASSWORD }).expect(200);

      expect(response.body).toEqual({ user: { id: user.id, email } });
      const cookie = sessionCookie(response);
      expect(cookie).toBeDefined();
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
    });

    it('responde 401 sem cookie para senha errada', async () => {
      const email = uniqueEmail();
      await register({ email, password: PASSWORD }).expect(201);

      const response = await login({ email, password: 'senha-errada-456' }).expect(401);

      expect(apiErrorResponseSchema.parse(response.body)).toEqual({
        statusCode: 401,
        message: INVALID_CREDENTIALS_MESSAGE,
      });
      expect(setCookieHeaders(response)).toEqual([]);
    });

    it('responde 401 sem cookie e com a mesma mensagem para e-mail inexistente', async () => {
      const response = await login({ email: uniqueEmail(), password: PASSWORD }).expect(401);

      expect(apiErrorResponseSchema.parse(response.body)).toEqual({
        statusCode: 401,
        message: INVALID_CREDENTIALS_MESSAGE,
      });
      expect(setCookieHeaders(response)).toEqual([]);
    });
  });
});
