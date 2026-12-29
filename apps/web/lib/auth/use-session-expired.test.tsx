import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/errors';
import { SessionProvider, useSession } from '../api/session-context';
import { useHandleSessionExpired } from './use-session-expired';

const { replaceMock, refreshMock } = vi.hoisted(() => ({
  replaceMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderHandler() {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SessionProvider initialUser={{ id: 'u1', email: 'ana@exemplo.com' }}>{children}</SessionProvider>
  );
  return renderHook(
    () => ({ handle: useHandleSessionExpired(), session: useSession() }),
    { wrapper },
  );
}

describe('useHandleSessionExpired', () => {
  it('401 zera o usuário, leva a /login e devolve true', () => {
    const { result } = renderHandler();

    let handled = false;
    act(() => {
      handled = result.current.handle(new ApiError(401, 'Sessão expirada.'));
    });

    expect(handled).toBe(true);
    expect(result.current.session.user).toBeNull();
    expect(replaceMock).toHaveBeenCalledWith('/login');
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['403', new ApiError(403, 'Proibido.')],
    ['409', new ApiError(409, 'Conflito.')],
    ['rede', new ApiError(0, 'Falha de rede.')],
    ['erro comum', new Error('falhou')],
  ])('%s não é sessão expirada: devolve false e não navega', (_label, error) => {
    const { result } = renderHandler();

    expect(result.current.handle(error)).toBe(false);
    expect(result.current.session.user).toEqual({ id: 'u1', email: 'ana@exemplo.com' });
    expect(replaceMock).not.toHaveBeenCalled();
    expect(refreshMock).not.toHaveBeenCalled();
  });
});
