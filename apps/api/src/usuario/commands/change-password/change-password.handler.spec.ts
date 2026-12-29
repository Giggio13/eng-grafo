import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { EventBus } from '@nestjs/cqrs';
import { Test } from '@nestjs/testing';
import { INVALID_SESSION_MESSAGE } from '../../../auth/guards/jwt-auth.guard';
import { PasswordHasher } from '../../../common/security/password-hasher';
import { PasswordChangedEvent } from '../../events/password-changed/password-changed.event';
import type { User } from '../../user';
import { CURRENT_PASSWORD_INCORRECT_MESSAGE } from '../../user-messages';
import { UserRepository } from '../../user.repository';
import { ChangePasswordCommand } from './change-password.command';
import { ChangePasswordHandler } from './change-password.handler';

const user: User = {
  id: 'user-1',
  email: 'ana@exemplo.com',
  passwordHash: 'hash-antigo',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('ChangePasswordHandler', () => {
  let handler: ChangePasswordHandler;
  const userRepository = {
    findById: jest.fn(),
    findByEmail: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const passwordHasher = { hash: jest.fn(), compare: jest.fn() };
  const eventBus = { publish: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    passwordHasher.hash.mockResolvedValue('hash-novo');

    const moduleRef = await Test.createTestingModule({
      providers: [
        ChangePasswordHandler,
        { provide: UserRepository, useValue: userRepository },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: EventBus, useValue: eventBus },
      ],
    }).compile();

    handler = moduleRef.get(ChangePasswordHandler);
  });

  it('confere a senha atual, grava o novo hash e publica o evento', async () => {
    userRepository.findById.mockResolvedValue(user);
    passwordHasher.compare.mockResolvedValue(true);
    userRepository.update.mockResolvedValue({ ...user, passwordHash: 'hash-novo' });

    await expect(
      handler.execute(new ChangePasswordCommand('user-1', 'senha-atual', 'senha-nova-123')),
    ).resolves.toBeUndefined();

    expect(passwordHasher.compare).toHaveBeenCalledWith('senha-atual', 'hash-antigo');
    expect(passwordHasher.hash).toHaveBeenCalledWith('senha-nova-123');
    expect(userRepository.update).toHaveBeenCalledWith('user-1', { passwordHash: 'hash-novo' });
    expect(eventBus.publish).toHaveBeenCalledWith(new PasswordChangedEvent('user-1'));
  });

  it('recusa senha atual errada com 403, sem update nem evento', async () => {
    userRepository.findById.mockResolvedValue(user);
    passwordHasher.compare.mockResolvedValue(false);

    await expect(
      handler.execute(new ChangePasswordCommand('user-1', 'senha-errada', 'senha-nova-123')),
    ).rejects.toThrow(new ForbiddenException(CURRENT_PASSWORD_INCORRECT_MESSAGE));
    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(userRepository.update).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('recusa com 401 quando o usuário não existe mais', async () => {
    userRepository.findById.mockResolvedValue(null);

    await expect(
      handler.execute(new ChangePasswordCommand('user-apagado', 'senha-atual', 'senha-nova-123')),
    ).rejects.toThrow(new UnauthorizedException(INVALID_SESSION_MESSAGE));
    expect(passwordHasher.compare).not.toHaveBeenCalled();
    expect(userRepository.update).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });
});
