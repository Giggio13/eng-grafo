import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  apiErrorResponseSchema,
  authResponseSchema,
  profileResponseSchema,
  SESSION_COOKIE_NAME,
  sessionResponseSchema,
} from '@projeto-web/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/setup-app';

const PASSWORD = 'senha-segura-123';
const INVALID_SESSION_MESSAGE = 'Sessão inválida ou expirada.';
const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha incorretos.';
const EMAIL_IN_USE_MESSAGE = 'Este e-mail já está cadastrado.';
const CURRENT_PASSWORD_INCORRECT_MESSAGE = 'A senha atual está incorreta.';
const NEW_PASSWORD = 'nova-senha-456';

let sequence = 0;

/** E-mail único por caso, para os testes não dependerem de ordem nem de limpeza. */
function uniqueEmail(): string {
  sequence += 1;
  return `perfil-${Date.now()}-${sequence}@exemplo.com`;
}

function setCookieHeaders(response: request.Response): string[] {
  const header = response.headers['set-cookie'] as string | string[] | undefined;
  if (header === undefined) return [];
  return Array.isArray(header) ? header : [header];
}

/** Par `session=<token>` do `Set-Cookie`, como o navegador o reenviaria no `Cookie`. */
function cookiePair(response: request.Response): string {
  const cookie = setCookieHeaders(response).find((value) =>
    value.startsWith(`${SESSION_COOKIE_NAME}=`),
  );
  if (!cookie) throw new Error('Resposta sem cookie de sessão.');
  return cookie.split(';')[0];
}

describe('Perfil do usuário (e2e)', () => {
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

  function login(email: string, password = PASSWORD): request.Test {
    return request(app.getHttpServer()).post('/api/auth/login').send({ email, password });
  }

  /** Registra um usuário novo e devolve o e-mail, o id e o cookie da sessão. */
  async function signUp(): Promise<{ email: string; id: string; cookie: string }> {
    const email = uniqueEmail();
    const response = await register(email).expect(201);
    const { user } = authResponseSchema.parse(response.body);
    return { email, id: user.id, cookie: cookiePair(response) };
  }

  function withCookie(req: request.Test, cookie?: string): request.Test {
    return cookie === undefined ? req : req.set('Cookie', cookie);
  }

  function getProfile(cookie?: string): request.Test {
    return withCookie(request(app.getHttpServer()).get('/api/users/me'), cookie);
  }

  function updateEmail(body: object, cookie?: string): request.Test {
    return withCookie(request(app.getHttpServer()).patch('/api/users/me/email'), cookie).send(
      body,
    );
  }

  function changePassword(body: object, cookie?: string): request.Test {
    return withCookie(request(app.getHttpServer()).patch('/api/users/me/password'), cookie).send(
      body,
    );
  }

  function expectInvalidSession(response: request.Response): void {
    expect(apiErrorResponseSchema.parse(response.body)).toEqual({
      statusCode: 401,
      message: INVALID_SESSION_MESSAGE,
    });
  }

  describe('sem sessão', () => {
    it('responde 401 nas três rotas', async () => {
      expectInvalidSession(await getProfile().expect(401));
      expectInvalidSession(await updateEmail({ email: uniqueEmail() }).expect(401));
      expectInvalidSession(
        await changePassword({ currentPassword: PASSWORD, newPassword: 'outra-senha-123' }).expect(
          401,
        ),
      );
    });
  });

  describe('GET /api/users/me', () => {
    it('responde 200 com o perfil, sem o hash', async () => {
      const { email, id, cookie } = await signUp();

      const response = await getProfile(cookie).expect(200);

      const { user } = profileResponseSchema.parse(response.body);
      expect(user).toEqual(expect.objectContaining({ id, email }));
      expect(Object.keys(response.body as object)).toEqual(['user']);
      expect(Object.keys(user).sort()).toEqual(['createdAt', 'email', 'id', 'updatedAt']);
      expect(JSON.stringify(response.body)).not.toMatch(/password|hash|\$2[aby]\$/i);
    });
  });

  describe('PATCH /api/users/me/email', () => {
    it('troca o e-mail, mantém a sessão e o login passa a usar o novo', async () => {
      const { email, id, cookie } = await signUp();
      const newEmail = uniqueEmail();

      const response = await updateEmail({ email: `  ${newEmail.toUpperCase()}  ` }, cookie).expect(
        200,
      );

      const { user } = profileResponseSchema.parse(response.body);
      expect(user).toEqual(expect.objectContaining({ id, email: newEmail }));
      expect(JSON.stringify(response.body)).not.toMatch(/password|hash|\$2[aby]\$/i);
      expect(setCookieHeaders(response)).toEqual([]);

      const session = await withCookie(
        request(app.getHttpServer()).get('/api/auth/session'),
        cookie,
      ).expect(200);
      expect(sessionResponseSchema.parse(session.body)).toEqual({ user: { id, email: newEmail } });

      await login(newEmail).expect(200);
      const oldLogin = await login(email).expect(401);
      expect(apiErrorResponseSchema.parse(oldLogin.body).message).toBe(
        INVALID_CREDENTIALS_MESSAGE,
      );
    });

    it('responde 409 para o e-mail de outro usuário', async () => {
      const other = await signUp();
      const { cookie } = await signUp();

      const response = await updateEmail({ email: other.email }, cookie).expect(409);

      expect(apiErrorResponseSchema.parse(response.body)).toEqual({
        statusCode: 409,
        message: EMAIL_IN_USE_MESSAGE,
      });
    });

    it('responde 400 com as issues para e-mail inválido', async () => {
      const { cookie } = await signUp();

      const response = await updateEmail({ email: 'nao-e-email' }, cookie).expect(400);

      const body = apiErrorResponseSchema.parse(response.body);
      expect(body.statusCode).toBe(400);
      expect(body.issues).toEqual([{ path: ['email'], message: 'Informe um e-mail válido.' }]);
    });

    it('aceita o próprio e-mail com 200', async () => {
      const { email, id, cookie } = await signUp();

      const response = await updateEmail({ email }, cookie).expect(200);

      expect(profileResponseSchema.parse(response.body).user).toEqual(
        expect.objectContaining({ id, email }),
      );
    });
  });

  describe('PATCH /api/users/me/password', () => {
    it('troca a senha com 204, o login usa a nova e a sessão continua válida', async () => {
      const { email, id, cookie } = await signUp();

      const response = await changePassword(
        { currentPassword: PASSWORD, newPassword: NEW_PASSWORD },
        cookie,
      ).expect(204);

      expect(response.text).toBe('');
      expect(setCookieHeaders(response)).toEqual([]);

      const oldLogin = await login(email).expect(401);
      expect(apiErrorResponseSchema.parse(oldLogin.body).message).toBe(
        INVALID_CREDENTIALS_MESSAGE,
      );
      await login(email, NEW_PASSWORD).expect(200);

      const session = await withCookie(
        request(app.getHttpServer()).get('/api/auth/session'),
        cookie,
      ).expect(200);
      expect(sessionResponseSchema.parse(session.body)).toEqual({ user: { id, email } });
    });

    it('responde 403 para a senha atual errada, sem trocar a senha', async () => {
      const { email, cookie } = await signUp();

      const response = await changePassword(
        { currentPassword: 'senha-errada-000', newPassword: NEW_PASSWORD },
        cookie,
      ).expect(403);

      expect(apiErrorResponseSchema.parse(response.body)).toEqual({
        statusCode: 403,
        message: CURRENT_PASSWORD_INCORRECT_MESSAGE,
      });
      await login(email).expect(200);
      await login(email, NEW_PASSWORD).expect(401);
    });

    it('responde 400 com as issues para a nova senha curta', async () => {
      const { cookie } = await signUp();

      const response = await changePassword(
        { currentPassword: PASSWORD, newPassword: 'curta' },
        cookie,
      ).expect(400);

      const body = apiErrorResponseSchema.parse(response.body);
      expect(body.statusCode).toBe(400);
      expect(body.issues).toEqual([
        { path: ['newPassword'], message: 'A senha deve ter pelo menos 8 caracteres.' },
      ]);
    });

    it('responde 400 com as issues para a nova senha igual à atual', async () => {
      const { email, cookie } = await signUp();

      const response = await changePassword(
        { currentPassword: PASSWORD, newPassword: PASSWORD },
        cookie,
      ).expect(400);

      const body = apiErrorResponseSchema.parse(response.body);
      expect(body.statusCode).toBe(400);
      expect(body.issues).toEqual([
        { path: ['newPassword'], message: 'A nova senha deve ser diferente da atual.' },
      ]);
      await login(email).expect(200);
    });
  });
});
