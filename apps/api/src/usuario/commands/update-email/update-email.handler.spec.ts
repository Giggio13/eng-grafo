import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { EmailAlreadyInUseError } from '../../email-already-in-use.error';
import type { User } from '../../user';
import { EMAIL_IN_USE_MESSAGE } from '../../user-messages';
import { UserRepository } from '../../user.repository';
import { UpdateEmailCommand } from './update-email.command';
import { UpdateEmailHandler } from './update-email.handler';

const user: User = {
  id: 'user-1',
  email: 'ana@exemplo.com',
  passwordHash: 'hash-da-senha',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const updated: User = {
  ...user,
  email: 'ana.nova@exemplo.com',
  updatedAt: new Date('2026-03-01T09:00:00.000Z'),
};

describe('UpdateEmailHandler', () => {
  let handler: UpdateEmailHandler;
  const userRepository = {
    findById: jest.fn(),
    findByEmail: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [UpdateEmailHandler, { provide: UserRepository, useValue: userRepository }],
    }).compile();

    handler = moduleRef.get(UpdateEmailHandler);
  });

  it('troca o e-mail e devolve o perfil atualizado, sem o hash', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    userRepository.update.mockResolvedValue(updated);

    const result = await handler.execute(new UpdateEmailCommand('user-1', 'ana.nova@exemplo.com'));

    expect(userRepository.findByEmail).toHaveBeenCalledWith('ana.nova@exemplo.com');
    expect(userRepository.update).toHaveBeenCalledWith('user-1', {
      email: 'ana.nova@exemplo.com',
    });
    expect(result).toEqual({
      user: {
        id: 'user-1',
        email: 'ana.nova@exemplo.com',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-03-01T09:00:00.000Z',
      },
    });
    expect(JSON.stringify(result)).not.toContain('hash-da-senha');
  });

  it('recusa com 409 o e-mail de outro usuário, sem chamar o update', async () => {
    userRepository.findByEmail.mockResolvedValue({ ...user, id: 'user-2' });

    await expect(
      handler.execute(new UpdateEmailCommand('user-1', 'ana@exemplo.com')),
    ).rejects.toThrow(new ConflictException(EMAIL_IN_USE_MESSAGE));
    expect(userRepository.update).not.toHaveBeenCalled();
  });

  it('aceita o próprio e-mail atual', async () => {
    userRepository.findByEmail.mockResolvedValue(user);
    userRepository.update.mockResolvedValue(user);

    const result = await handler.execute(new UpdateEmailCommand('user-1', 'ana@exemplo.com'));

    expect(userRepository.update).toHaveBeenCalledWith('user-1', { email: 'ana@exemplo.com' });
    expect(result.user.email).toBe('ana@exemplo.com');
  });

  it('traduz o EmailAlreadyInUseError do repositório (corrida) para 409', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    userRepository.update.mockRejectedValue(new EmailAlreadyInUseError());

    const execution = handler.execute(new UpdateEmailCommand('user-1', 'ana.nova@exemplo.com'));

    await expect(execution).rejects.toBeInstanceOf(ConflictException);
    await expect(execution).rejects.toThrow(EMAIL_IN_USE_MESSAGE);
  });

  it('repassa outros erros do repositório', async () => {
    const error = new Error('falha no banco');
    userRepository.findByEmail.mockResolvedValue(null);
    userRepository.update.mockRejectedValue(error);

    await expect(
      handler.execute(new UpdateEmailCommand('user-1', 'ana.nova@exemplo.com')),
    ).rejects.toBe(error);
  });
});
