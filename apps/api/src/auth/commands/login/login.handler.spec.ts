import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PasswordHasher } from '../../../common/security/password-hasher';
import type { User } from '../../../usuario/user';
import { UserRepository } from '../../../usuario/user.repository';
import { SessionTokenService } from '../../session/session-token.service';
import { LoginCommand } from './login.command';
import {
  INVALID_CREDENTIALS_MESSAGE,
  LoginHandler,
  UNKNOWN_USER_PASSWORD_HASH,
} from './login.handler';

const user: User = {
  id: 'user-1',
  email: 'ana@exemplo.com',
  passwordHash: 'hash-da-senha',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('LoginHandler', () => {
  let handler: LoginHandler;
  const userRepository = {
    findById: jest.fn(),
    findByEmail: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const passwordHasher = { hash: jest.fn(), compare: jest.fn() };
  const sessionTokenService = { sign: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    sessionTokenService.sign.mockResolvedValue('jwt');

    const moduleRef = await Test.createTestingModule({
      providers: [
        LoginHandler,
        { provide: UserRepository, useValue: userRepository },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: SessionTokenService, useValue: sessionTokenService },
      ],
    }).compile();

    handler = moduleRef.get(LoginHandler);
  });

  it('confere a senha e devolve o usuário e o token', async () => {
    userRepository.findByEmail.mockResolvedValue(user);
    passwordHasher.compare.mockResolvedValue(true);

    const result = await handler.execute(new LoginCommand('ana@exemplo.com', 'senha-secreta'));

    expect(passwordHasher.compare).toHaveBeenCalledWith('senha-secreta', 'hash-da-senha');
    expect(sessionTokenService.sign).toHaveBeenCalledWith(user);
    expect(result).toEqual({ user: { id: 'user-1', email: 'ana@exemplo.com' }, token: 'jwt' });
    expect(JSON.stringify(result)).not.toContain('hash-da-senha');
  });

  it('recusa e-mail inexistente com 401, conferindo a senha contra o hash fixo', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    passwordHasher.compare.mockResolvedValue(false);

    const execution = handler.execute(new LoginCommand('ninguem@exemplo.com', 'senha-secreta'));

    await expect(execution).rejects.toThrow(
      new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE),
    );
    expect(passwordHasher.compare).toHaveBeenCalledWith(
      'senha-secreta',
      UNKNOWN_USER_PASSWORD_HASH,
    );
    expect(sessionTokenService.sign).not.toHaveBeenCalled();
  });

  it('recusa e-mail inexistente mesmo se o hash fixo conferir', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    passwordHasher.compare.mockResolvedValue(true);

    await expect(
      handler.execute(new LoginCommand('ninguem@exemplo.com', 'senha-secreta')),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(sessionTokenService.sign).not.toHaveBeenCalled();
  });

  it('recusa senha errada com o mesmo 401', async () => {
    userRepository.findByEmail.mockResolvedValue(user);
    passwordHasher.compare.mockResolvedValue(false);

    const execution = handler.execute(new LoginCommand('ana@exemplo.com', 'senha-errada'));

    await expect(execution).rejects.toThrow(
      new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE),
    );
    expect(sessionTokenService.sign).not.toHaveBeenCalled();
  });
});
