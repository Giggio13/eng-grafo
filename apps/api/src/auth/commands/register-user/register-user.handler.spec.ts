import { ConflictException } from '@nestjs/common';
import { EventBus } from '@nestjs/cqrs';
import { Test } from '@nestjs/testing';
import { PasswordHasher } from '../../../common/security/password-hasher';
import { EmailAlreadyInUseError } from '../../../usuario/email-already-in-use.error';
import type { User } from '../../../usuario/user';
import { EMAIL_IN_USE_MESSAGE } from '../../../usuario/user-messages';
import { UserRepository } from '../../../usuario/user.repository';
import { UserRegisteredEvent } from '../../events/user-registered/user-registered.event';
import { SessionTokenService } from '../../session/session-token.service';
import { RegisterUserCommand } from './register-user.command';
import { RegisterUserHandler } from './register-user.handler';

const user: User = {
  id: 'user-1',
  email: 'ana@exemplo.com',
  passwordHash: 'hash-da-senha',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('RegisterUserHandler', () => {
  let handler: RegisterUserHandler;
  const userRepository = {
    findById: jest.fn(),
    findByEmail: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const passwordHasher = { hash: jest.fn(), compare: jest.fn() };
  const sessionTokenService = { sign: jest.fn() };
  const eventBus = { publish: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    passwordHasher.hash.mockResolvedValue('hash-da-senha');
    sessionTokenService.sign.mockResolvedValue('jwt');

    const moduleRef = await Test.createTestingModule({
      providers: [
        RegisterUserHandler,
        { provide: UserRepository, useValue: userRepository },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: SessionTokenService, useValue: sessionTokenService },
        { provide: EventBus, useValue: eventBus },
      ],
    }).compile();

    handler = moduleRef.get(RegisterUserHandler);
  });

  it('cria o usuário com o hash, publica o evento e devolve o token', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    userRepository.create.mockResolvedValue(user);

    const result = await handler.execute(
      new RegisterUserCommand('ana@exemplo.com', 'senha-secreta'),
    );

    expect(passwordHasher.hash).toHaveBeenCalledWith('senha-secreta');
    expect(userRepository.create).toHaveBeenCalledWith({
      email: 'ana@exemplo.com',
      passwordHash: 'hash-da-senha',
    });
    expect(eventBus.publish).toHaveBeenCalledWith(
      new UserRegisteredEvent('user-1', 'ana@exemplo.com'),
    );
    expect(sessionTokenService.sign).toHaveBeenCalledWith(user);
    expect(result).toEqual({ user: { id: 'user-1', email: 'ana@exemplo.com' }, token: 'jwt' });
    expect(JSON.stringify(result)).not.toContain('hash-da-senha');
  });

  it('recusa e-mail já cadastrado com 409, sem criar nem publicar', async () => {
    userRepository.findByEmail.mockResolvedValue(user);

    const execution = handler.execute(new RegisterUserCommand('ana@exemplo.com', 'senha-secreta'));

    await expect(execution).rejects.toThrow(new ConflictException(EMAIL_IN_USE_MESSAGE));
    expect(userRepository.create).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
    expect(sessionTokenService.sign).not.toHaveBeenCalled();
  });

  it('traduz o EmailAlreadyInUseError do repositório (corrida) para 409', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    userRepository.create.mockRejectedValue(new EmailAlreadyInUseError());

    const execution = handler.execute(new RegisterUserCommand('ana@exemplo.com', 'senha-secreta'));

    await expect(execution).rejects.toBeInstanceOf(ConflictException);
    await expect(execution).rejects.toThrow(EMAIL_IN_USE_MESSAGE);
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('repassa outros erros do repositório', async () => {
    const error = new Error('falha no banco');
    userRepository.findByEmail.mockResolvedValue(null);
    userRepository.create.mockRejectedValue(error);

    await expect(
      handler.execute(new RegisterUserCommand('ana@exemplo.com', 'senha-secreta')),
    ).rejects.toBe(error);
  });
});
