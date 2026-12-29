import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { INVALID_SESSION_MESSAGE } from '../../../auth/guards/jwt-auth.guard';
import type { User } from '../../user';
import { UserRepository } from '../../user.repository';
import { GetProfileHandler } from './get-profile.handler';
import { GetProfileQuery } from './get-profile.query';

const user: User = {
  id: 'user-1',
  email: 'ana@exemplo.com',
  passwordHash: 'hash-da-senha',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-02-01T12:30:00.000Z'),
};

describe('GetProfileHandler', () => {
  let handler: GetProfileHandler;
  const userRepository = {
    findById: jest.fn(),
    findByEmail: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [GetProfileHandler, { provide: UserRepository, useValue: userRepository }],
    }).compile();

    handler = moduleRef.get(GetProfileHandler);
  });

  it('devolve o perfil com as datas em ISO e sem o hash', async () => {
    userRepository.findById.mockResolvedValue(user);

    const result = await handler.execute(new GetProfileQuery('user-1'));

    expect(userRepository.findById).toHaveBeenCalledWith('user-1');
    expect(result).toEqual({
      user: {
        id: 'user-1',
        email: 'ana@exemplo.com',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-02-01T12:30:00.000Z',
      },
    });
    expect(JSON.stringify(result)).not.toContain('hash-da-senha');
  });

  it('recusa com 401 quando o usuário não existe mais', async () => {
    userRepository.findById.mockResolvedValue(null);

    await expect(handler.execute(new GetProfileQuery('user-apagado'))).rejects.toThrow(
      new UnauthorizedException(INVALID_SESSION_MESSAGE),
    );
  });
});
