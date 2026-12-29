import { authResponseSchema } from '@projeto-web/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from './client';
import { DEFAULT_API_BASE_URL } from './config';
import { ApiError, GENERIC_ERROR_MESSAGE, isApiError } from './errors';

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function lastCall(): [string, RequestInit] {
  const call = fetchMock.mock.calls.at(-1);
  if (!call) {
    throw new Error('fetch não foi chamado');
  }
  return call as [string, RequestInit];
}

async function catchError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('a promise não rejeitou');
}

const user = { id: 'u1', email: 'ana@exemplo.com' };

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://api.teste/api');
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('apiRequest', () => {
  describe('URL', () => {
    it('monta a URL com a base de NEXT_PUBLIC_API_URL', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

      await apiRequest('/auth/logout', { method: 'POST' });

      expect(lastCall()[0]).toBe('http://api.teste/api/auth/logout');
    });

    it('tira a barra final da base', async () => {
      vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://api.teste/api/');
      fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

      await apiRequest('/users/me');

      expect(lastCall()[0]).toBe('http://api.teste/api/users/me');
    });

    it('usa a base padrão sem a variável', async () => {
      vi.stubEnv('NEXT_PUBLIC_API_URL', '');
      fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

      await apiRequest('/auth/session');

      expect(lastCall()[0]).toBe(`${DEFAULT_API_BASE_URL}/auth/session`);
    });
  });

  describe('opções do fetch', () => {
    it('envia o cookie, não usa cache e usa GET por padrão', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

      await apiRequest('/auth/session');

      const [, init] = lastCall();
      expect(init.method).toBe('GET');
      expect(init.credentials).toBe('include');
      expect(init.cache).toBe('no-store');
      expect(init.body).toBeUndefined();
      expect(init.headers).not.toHaveProperty('Content-Type');
    });

    it('serializa o corpo em JSON com Content-Type', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ user }));
      const body = { email: user.email, password: 'segredo123' };

      await apiRequest('/auth/login', { method: 'POST', body, schema: authResponseSchema });

      const [, init] = lastCall();
      expect(init.method).toBe('POST');
      expect(init.body).toBe(JSON.stringify(body));
      expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' });
    });

    it('repassa cabeçalhos extras e o signal', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
      const controller = new AbortController();

      await apiRequest('/auth/session', {
        headers: { Cookie: 'session=abc' },
        signal: controller.signal,
      });

      const [, init] = lastCall();
      expect(init.headers).toMatchObject({ Cookie: 'session=abc' });
      expect(init.signal).toBe(controller.signal);
    });
  });

  describe('sucesso', () => {
    it('devolve undefined em 204', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

      await expect(apiRequest('/auth/logout', { method: 'POST' })).resolves.toBeUndefined();
    });

    it('devolve o corpo validado pelo schema', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ user, extra: true }));

      await expect(apiRequest('/auth/session', { schema: authResponseSchema })).resolves.toEqual({
        user,
      });
    });

    it('lança ApiError quando a resposta foge do schema', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ user: { id: 1 } }));

      const error = await catchError(apiRequest('/auth/session', { schema: authResponseSchema }));

      expect(isApiError(error)).toBe(true);
      expect(error).toMatchObject({ status: 200, message: GENERIC_ERROR_MESSAGE });
    });

    it('lança ApiError quando o schema espera corpo e vem 204', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

      const error = await catchError(apiRequest('/auth/session', { schema: authResponseSchema }));

      expect(error).toMatchObject({ status: 204, message: GENERIC_ERROR_MESSAGE });
    });
  });

  describe('erros', () => {
    it('usa status, mensagem e issues do corpo de erro da api', async () => {
      const issues = [{ path: ['email'], message: 'Informe um e-mail válido.' }];
      fetchMock.mockResolvedValue(
        jsonResponse({ statusCode: 400, message: 'Dados inválidos.', issues }, 400),
      );

      const error = await catchError(apiRequest('/auth/register', { method: 'POST', body: {} }));

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 400, message: 'Dados inválidos.', issues });
      expect((error as ApiError).isNetworkError).toBe(false);
    });

    it('usa a mensagem da api sem issues', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({ statusCode: 401, message: 'Sessão inválida ou expirada.' }, 401),
      );

      const error = await catchError(apiRequest('/auth/session'));

      expect(error).toMatchObject({ status: 401, message: 'Sessão inválida ou expirada.' });
      expect((error as ApiError).issues).toBeUndefined();
    });

    it('usa a mensagem genérica quando o erro não tem JSON', async () => {
      fetchMock.mockResolvedValue(new Response('<html>Bad Gateway</html>', { status: 502 }));

      const error = await catchError(apiRequest('/auth/session'));

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 502, message: GENERIC_ERROR_MESSAGE });
    });

    it('usa a mensagem genérica quando o JSON de erro foge do contrato', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ error: 'boom' }, 500));

      const error = await catchError(apiRequest('/auth/session'));

      expect(error).toMatchObject({ status: 500, message: GENERIC_ERROR_MESSAGE });
    });

    it('converte falha de rede em ApiError com status 0', async () => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

      const error = await catchError(apiRequest('/auth/session'));

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 0, message: GENERIC_ERROR_MESSAGE });
      expect((error as ApiError).isNetworkError).toBe(true);
    });

    it('relança AbortError como está', async () => {
      const abort = new DOMException('The operation was aborted.', 'AbortError');
      fetchMock.mockRejectedValue(abort);

      const error = await catchError(apiRequest('/auth/session'));

      expect(error).toBe(abort);
      expect(isApiError(error)).toBe(false);
    });
  });
});
