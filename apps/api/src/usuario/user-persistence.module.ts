import { Module } from '@nestjs/common';
import { PrismaUserRepository } from './prisma-user.repository';
import { UserRepository } from './user.repository';

/**
 * Só a persistência de usuários. Separada do `UsuarioModule` para o
 * `AuthModule` e o `UsuarioModule` usarem o repositório sem se importarem
 * mutuamente.
 */
@Module({
  providers: [{ provide: UserRepository, useClass: PrismaUserRepository }],
  exports: [UserRepository],
})
export class UserPersistenceModule {}
