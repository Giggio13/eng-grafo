import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SESSION_COOKIE_NAME } from '@projeto-web/shared';
import type { User } from '../../usuario/user';
import { UserRepository } from '../../usuario/user.repository';
import { SessionTokenService } from '../session/session-token.service';
import {
  type AuthenticatedRequest,
  INVALID_SESSION_MESSAGE,
  JwtAuthGuard,
} from './jwt-auth.guard';

const user: User = {
  id: 'user-1',
  email: 'ana@exemplo.com',
  passwordHash: 'hash-da-senha',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

function contextFor(request: Partial<AuthenticatedRequest>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  const userRepository = {
    findById: jest.fn(),
    findByEmail: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const sessionTokenService = { sign: jest.fn(), verify: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        JwtAuthGuard,
        { provide: UserRepository, useValue: userRepository },
        { provide: SessionTokenService, useValue: sessionTokenService },
      ],
    }).compile();

    guard = moduleRef.get(JwtAuthGuard);
  });

  it('recusa requisição sem cookie com 401', async () => {
    const request: Partial<AuthenticatedRequest> = { cookies: {} };

    await expect(guard.canActivate(contextFor(request))).rejects.toThrow(
      new UnauthorizedException(INVALID_SESSION_MESSAGE),
    );
    expect(sessionTokenService.verify).not.toHaveBeenCalled();
    expect(request.user).toBeUndefined();
  });

  it('recusa token inválido com 401', async () => {
    sessionTokenService.verify.mockResolvedValue(null);
    const request: Partial<AuthenticatedRequest> = {
      cookies: { [SESSION_COOKIE_NAME]: 'token-adulterado' },
    };

    await expect(guard.canActivate(contextFor(request))).rejects.toThrow(
      new UnauthorizedException(INVALID_SESSION_MESSAGE),
    );
    expect(sessionTokenService.verify).toHaveBeenCalledWith('token-adulterado');
    expect(userRepository.findById).not.toHaveBeenCalled();
  });

  it('recusa token de usuário inexistente com 401', async () => {
    sessionTokenService.verify.mockResolvedValue({ userId: 'user-apagado' });
    userRepository.findById.mockResolvedValue(null);
    const request: Partial<AuthenticatedRequest> = {
      cookies: { [SESSION_COOKIE_NAME]: 'jwt' },
    };

    await expect(guard.canActivate(contextFor(request))).rejects.toThrow(
      new UnauthorizedException(INVALID_SESSION_MESSAGE),
    );
    expect(userRepository.findById).toHaveBeenCalledWith('user-apagado');
    expect(request.user).toBeUndefined();
  });

  it('grava o usuário sem o hash em request.user e libera', async () => {
    sessionTokenService.verify.mockResolvedValue({ userId: 'user-1' });
    userRepository.findById.mockResolvedValue(user);
    const request: Partial<AuthenticatedRequest> = {
      cookies: { [SESSION_COOKIE_NAME]: 'jwt' },
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toEqual({ id: 'user-1', email: 'ana@exemplo.com' });
    expect(JSON.stringify(request.user)).not.toContain('hash-da-senha');
  });
});
