import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@projeto-web/shared';
import { ApiError } from './errors';
import { SessionProvider, useSession } from './session-context';

const fetchMock = vi.fn<typeof fetch>();
const BASE = 'http://api.teste/api';
const user: AuthUser = { id: 'u1', email: 'ana@exemplo.com' };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderSession(initialUser: AuthUser | null) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SessionProvider initialUser={initialUser}>{children}</SessionProvider>
  );
  return renderHook(() => useSession(), { wrapper });
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('NEXT_PUBLIC_API_URL', BASE);
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('SessionProvider e useSession', () => {
  it('expõe o usuário inicial sem chamar a api', () => {
    const { result } = renderSession(user);

    expect(result.current.user).toEqual(user);
    expect(result.current.status).toBe('authenticated');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fica deslogado com usuário inicial null', () => {
    const { result } = renderSession(null);

    expect(result.current.user).toBeNull();
    expect(result.current.status).toBe('unauthenticated');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('setUser atualiza o usuário e o status na hora', () => {
    const { result } = renderSession(null);

    act(() => {
      result.current.setUser(user);
    });
    expect(result.current.user).toEqual(user);
    expect(result.current.status).toBe('authenticated');

    act(() => {
      result.current.setUser({ ...user, email: 'novo@exemplo.com' });
    });
    expect(result.current.user?.email).toBe('novo@exemplo.com');

    act(() => {
      result.current.setUser(null);
    });
    expect(result.current.status).toBe('unauthenticated');
  });

  it('refresh relê a sessão na api', async () => {
    const { result } = renderSession(null);
    fetchMock.mockResolvedValue(jsonResponse({ user }));

    await act(async () => {
      await expect(result.current.refresh()).resolves.toEqual(user);
    });

    expect(result.current.user).toEqual(user);
    expect(result.current.status).toBe('authenticated');
    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/auth/session`);
  });

  it('refresh com 401 desloga', async () => {
    const { result } = renderSession(user);
    fetchMock.mockResolvedValue(
      jsonResponse({ statusCode: 401, message: 'Sessão inválida ou expirada.' }, 401),
    );

    await act(async () => {
      await expect(result.current.refresh()).resolves.toBeNull();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.status).toBe('unauthenticated');
  });

  it('refresh com falha de rede relança e mantém o usuário', async () => {
    const { result } = renderSession(user);
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await act(async () => {
      await expect(result.current.refresh()).rejects.toMatchObject({ status: 0 });
    });

    expect(result.current.user).toEqual(user);
  });

  it('signOut chama POST /auth/logout e zera o usuário', async () => {
    const { result } = renderSession(user);
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await act(async () => {
      await result.current.signOut();
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/auth/logout`);
    expect(init.method).toBe('POST');
    expect(result.current.user).toBeNull();
    expect(result.current.status).toBe('unauthenticated');
  });

  it('signOut com erro mantém o usuário e relança', async () => {
    const { result } = renderSession(user);
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));

    await act(async () => {
      await expect(result.current.signOut()).rejects.toBeInstanceOf(ApiError);
    });

    expect(result.current.user).toEqual(user);
    expect(result.current.status).toBe('authenticated');
  });

  it('useSession fora do provider lança um erro claro', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useSession())).toThrow(
      'useSession must be used within a SessionProvider',
    );

    consoleError.mockRestore();
  });
});
