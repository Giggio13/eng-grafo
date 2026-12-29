import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './errors';
import { changePassword, getProfile, updateEmail } from './users';

const fetchMock = vi.fn<typeof fetch>();
const BASE = 'http://api.teste/api';
const profile = {
  user: {
    id: 'u1',
    email: 'ana@exemplo.com',
    createdAt: '2026-01-10T12:00:00.000Z',
    updatedAt: '2026-02-01T08:30:00.000Z',
  },
};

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

describe('getProfile', () => {
  it('faz GET /users/me e devolve o perfil', async () => {
    fetchMock.mockResolvedValue(jsonResponse(profile));

    await expect(getProfile()).resolves.toEqual(profile);

    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/users/me`);
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
  });

  it('lança ApiError quando o perfil foge do contrato', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user: { id: 'u1', email: 'ana@exemplo.com' } }));

    await expect(getProfile()).rejects.toBeInstanceOf(ApiError);
  });
});

describe('updateEmail', () => {
  it('faz PATCH /users/me/email com o corpo e devolve o perfil', async () => {
    const updated = { user: { ...profile.user, email: 'nova@exemplo.com' } };
    fetchMock.mockResolvedValue(jsonResponse(updated));

    await expect(updateEmail({ email: 'nova@exemplo.com' })).resolves.toEqual(updated);

    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/users/me/email`);
    expect(init.method).toBe('PATCH');
    expect(init.body).toBe(JSON.stringify({ email: 'nova@exemplo.com' }));
  });

  it('propaga o erro da api (e-mail em uso)', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ statusCode: 409, message: 'Este e-mail já está cadastrado.' }, 409),
    );

    await expect(updateEmail({ email: 'outra@exemplo.com' })).rejects.toMatchObject({
      status: 409,
      message: 'Este e-mail já está cadastrado.',
    });
  });
});

describe('changePassword', () => {
  const body = { currentPassword: 'segredo123', newPassword: 'novaSenha456' };

  it('faz PATCH /users/me/password com o corpo e resolve com 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(changePassword(body)).resolves.toBeUndefined();

    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/users/me/password`);
    expect(init.method).toBe('PATCH');
    expect(init.body).toBe(JSON.stringify(body));
  });

  it('propaga o erro da api (senha atual incorreta)', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ statusCode: 400, message: 'A senha atual está incorreta.' }, 400),
    );

    await expect(changePassword(body)).rejects.toMatchObject({ status: 400 });
  });
});
