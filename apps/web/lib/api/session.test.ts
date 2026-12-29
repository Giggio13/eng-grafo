import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, GENERIC_ERROR_MESSAGE } from './errors';
import { getSession } from './session';

const { cookieGet } = vi.hoisted(() => ({
  cookieGet: vi.fn<(name: string) => { name: string; value: string } | undefined>(),
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: cookieGet }),
}));

const fetchMock = vi.fn<typeof fetch>();
const BASE = 'http://api.teste/api';
const user = { id: 'u1', email: 'ana@exemplo.com' };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function withSessionCookie(value = 'token-jwt'): void {
  cookieGet.mockImplementation((name) => (name === 'session' ? { name, value } : undefined));
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('NEXT_PUBLIC_API_URL', BASE);
});

afterEach(() => {
  fetchMock.mockReset();
  cookieGet.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('getSession', () => {
  it('devolve null sem cookie e não chama a api', async () => {
    cookieGet.mockReturnValue(undefined);

    await expect(getSession()).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('devolve null com cookie vazio e não chama a api', async () => {
    cookieGet.mockReturnValue({ name: 'session', value: '' });

    await expect(getSession()).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('repassa o cookie para GET /auth/session e devolve o usuário', async () => {
    withSessionCookie('abc.def.ghi');
    fetchMock.mockResolvedValue(jsonResponse({ user }));

    await expect(getSession()).resolves.toEqual(user);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/auth/session`);
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect((init.headers as Record<string, string>).Cookie).toBe('session=abc.def.ghi');
  });

  it('devolve null com 401', async () => {
    withSessionCookie();
    fetchMock.mockResolvedValue(
      jsonResponse({ statusCode: 401, message: 'Sessão inválida ou expirada.' }, 401),
    );

    await expect(getSession()).resolves.toBeNull();
  });

  it('lança ApiError com 500', async () => {
    withSessionCookie();
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));

    const error = await getSession().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 500, message: GENERIC_ERROR_MESSAGE });
  });

  it('lança ApiError de rede quando a api está fora do ar', async () => {
    withSessionCookie();
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await getSession().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, isNetworkError: true });
  });
});
