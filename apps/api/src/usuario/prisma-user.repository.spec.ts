import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { EmailAlreadyInUseError } from './email-already-in-use.error';
import { PrismaUserRepository } from './prisma-user.repository';
import type { User } from './user';
import { UserRepository } from './user.repository';

const user: User = {
  id: 'user-1',
  email: 'ana@exemplo.com',
  passwordHash: 'hash',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

function prismaError(code: string): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('erro do Prisma', {
    code,
    clientVersion: 'test',
  });
}

describe('PrismaUserRepository', () => {
  let repository: UserRepository;
  const prismaUser = {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        { provide: PrismaService, useValue: { user: prismaUser } },
        { provide: UserRepository, useClass: PrismaUserRepository },
      ],
    }).compile();

    repository = moduleRef.get(UserRepository);
  });

  describe('findById', () => {
    it('busca pelo id', async () => {
      prismaUser.findUnique.mockResolvedValue(user);

      await expect(repository.findById('user-1')).resolves.toEqual(user);
      expect(prismaUser.findUnique).toHaveBeenCalledWith({ where: { id: 'user-1' } });
    });

    it('devolve null quando não encontra', async () => {
      prismaUser.findUnique.mockResolvedValue(null);

      await expect(repository.findById('inexistente')).resolves.toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('busca pelo e-mail normalizado', async () => {
      prismaUser.findUnique.mockResolvedValue(user);

      await expect(repository.findByEmail('  Ana@Exemplo.COM ')).resolves.toEqual(user);
      expect(prismaUser.findUnique).toHaveBeenCalledWith({
        where: { email: 'ana@exemplo.com' },
      });
    });

    it('devolve null quando não encontra', async () => {
      prismaUser.findUnique.mockResolvedValue(null);

      await expect(repository.findByEmail('ninguem@exemplo.com')).resolves.toBeNull();
    });
  });

  describe('create', () => {
    it('grava o e-mail normalizado e o hash da senha', async () => {
      prismaUser.create.mockResolvedValue(user);

      await expect(
        repository.create({ email: ' ANA@exemplo.com', passwordHash: 'hash' }),
      ).resolves.toEqual(user);
      expect(prismaUser.create).toHaveBeenCalledWith({
        data: { email: 'ana@exemplo.com', passwordHash: 'hash' },
      });
    });

    it('traduz o e-mail duplicado (P2002) para EmailAlreadyInUseError', async () => {
      prismaUser.create.mockRejectedValue(prismaError('P2002'));

      await expect(
        repository.create({ email: 'ana@exemplo.com', passwordHash: 'hash' }),
      ).rejects.toBeInstanceOf(EmailAlreadyInUseError);
    });

    it('repassa os outros erros do Prisma', async () => {
      const error = prismaError('P2003');
      prismaUser.create.mockRejectedValue(error);

      await expect(
        repository.create({ email: 'ana@exemplo.com', passwordHash: 'hash' }),
      ).rejects.toBe(error);
    });
  });

  describe('update', () => {
    it('atualiza só os campos informados, com o e-mail normalizado', async () => {
      prismaUser.update.mockResolvedValue(user);

      await expect(repository.update('user-1', { email: 'Ana@Exemplo.com ' })).resolves.toEqual(
        user,
      );
      expect(prismaUser.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { email: 'ana@exemplo.com' },
      });
    });

    it('atualiza o hash da senha sem mexer no e-mail', async () => {
      prismaUser.update.mockResolvedValue(user);

      await repository.update('user-1', { passwordHash: 'novo-hash' });
      expect(prismaUser.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { passwordHash: 'novo-hash' },
      });
    });

    it('traduz o e-mail duplicado (P2002) para EmailAlreadyInUseError', async () => {
      prismaUser.update.mockRejectedValue(prismaError('P2002'));

      await expect(
        repository.update('user-1', { email: 'outra@exemplo.com' }),
      ).rejects.toBeInstanceOf(EmailAlreadyInUseError);
    });
  });
});
