import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { EmailAlreadyInUseError } from './email-already-in-use.error';
import type { User } from './user';
import { type CreateUserData, type UpdateUserData, UserRepository } from './user.repository';

/** Normaliza o e-mail para a unicidade não depender de espaços ou maiúsculas. */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Traduz a violação do índice único (`P2002`, só o e-mail é único) para o domínio. */
function translateUniqueViolation(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    throw new EmailAlreadyInUseError();
  }
  throw error;
}

@Injectable()
export class PrismaUserRepository extends UserRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email: normalizeEmail(email) } });
  }

  create(data: CreateUserData): Promise<User> {
    return this.prisma.user
      .create({
        data: { email: normalizeEmail(data.email), passwordHash: data.passwordHash },
      })
      .catch(translateUniqueViolation);
  }

  update(id: string, data: UpdateUserData): Promise<User> {
    return this.prisma.user
      .update({
        where: { id },
        data: {
          ...(data.email !== undefined && { email: normalizeEmail(data.email) }),
          ...(data.passwordHash !== undefined && { passwordHash: data.passwordHash }),
        },
      })
      .catch(translateUniqueViolation);
  }
}
