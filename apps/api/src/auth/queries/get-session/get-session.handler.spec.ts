import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { User } from '../../../usuario/user';
import { UserRepository } from '../../../usuario/user.repository';
import { INVALID_SESSION_MESSAGE } from '../../guards/jwt-auth.guard';
import { GetSessionHandler } from './get-session.handler';
import { GetSessionQuery } from './get-session.query';

const user: User = {
  id: 'user-1',
  email: 'ana@exemplo.com',
  passwordHash: 'hash-da-senha',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('GetSessionHandler', () => {
  let handler: GetSessionHandler;
  const userRepository = {
    findById: jest.fn(),
    findByEmail: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [GetSessionHandler, { provide: UserRepository, useValue: userRepository }],
    }).compile();

    handler = moduleRef.get(GetSessionHandler);
  });

  it('devolve o usuário da sessão sem o hash', async () => {
    userRepository.findById.mockResolvedValue(user);

    const result = await handler.execute(new GetSessionQuery('user-1'));

    expect(userRepository.findById).toHaveBeenCalledWith('user-1');
    expect(result).toEqual({ user: { id: 'user-1', email: 'ana@exemplo.com' } });
    expect(JSON.stringify(result)).not.toContain('hash-da-senha');
  });

  it('recusa com 401 quando o usuário não existe mais', async () => {
    userRepository.findById.mockResolvedValue(null);

    await expect(handler.execute(new GetSessionQuery('user-apagado'))).rejects.toThrow(
      new UnauthorizedException(INVALID_SESSION_MESSAGE),
    );
  });
});
