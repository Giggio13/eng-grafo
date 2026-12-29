import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSessionUser, login, logout, register } from './auth';
import { ApiError, GENERIC_ERROR_MESSAGE } from './errors';

const fetchMock = vi.fn<typeof fetch>();
const BASE = 'http://api.teste/api';
const user = { id: 'u1', email: 'ana@exemplo.com' };
const credentials = { email: user.email, password: 'segredo123' };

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

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('NEXT_PUBLIC_API_URL', BASE);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('register', () => {
  it('faz POST /auth/register com o corpo e devolve { user }', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }, 201));

    await expect(register(credentials)).resolves.toEqual({ user });

    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/auth/register`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify(credentials));
  });

  it('propaga o erro da api (e-mail já cadastrado)', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ statusCode: 409, message: 'Este e-mail já está cadastrado.' }, 409),
    );

    await expect(register(credentials)).rejects.toMatchObject({
      status: 409,
      message: 'Este e-mail já está cadastrado.',
    });
  });
});

describe('login', () => {
  it('faz POST /auth/login com o corpo e devolve { user }', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }));

    await expect(login(credentials)).resolves.toEqual({ user });

    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/auth/login`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify(credentials));
  });
});

describe('logout', () => {
  it('faz POST /auth/logout sem corpo e resolve com 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(logout()).resolves.toBeUndefined();

    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/auth/logout`);
    expect(init.method).toBe('POST');
    expect(init.body).toBeUndefined();
  });
});

describe('getSessionUser', () => {
  it('faz GET /auth/session e devolve o usuário', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }));

    await expect(getSessionUser()).resolves.toEqual(user);

    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/auth/session`);
    expect(init.method).toBe('GET');
  });

  it('devolve null com 401', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ statusCode: 401, message: 'Sessão inválida ou expirada.' }, 401),
    );

    await expect(getSessionUser()).resolves.toBeNull();
  });

  it('lança com 500', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));

    await expect(getSessionUser()).rejects.toBeInstanceOf(ApiError);
    await expect(getSessionUser()).rejects.toMatchObject({
      status: 500,
      message: GENERIC_ERROR_MESSAGE,
    });
  });

  it('lança com falha de rede', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(getSessionUser()).rejects.toMatchObject({ status: 0 });
  });
});
