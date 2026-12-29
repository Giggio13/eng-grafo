import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PasswordHasher } from '../common/security/password-hasher';
import { ChangePasswordHandler } from './commands/change-password/change-password.handler';
import { UpdateEmailHandler } from './commands/update-email/update-email.handler';
import { PasswordChangedHandler } from './events/password-changed/password-changed.handler';
import { GetProfileHandler } from './queries/get-profile/get-profile.handler';
import { UserPersistenceModule } from './user-persistence.module';
import { UsersController } from './users.controller';

/**
 * Perfil do usuário logado. Importa o `AuthModule` (guard e token) e o
 * `UserPersistenceModule` (repositório); o `AuthModule` não importa este
 * módulo, então não há ciclo.
 */
@Module({
  imports: [UserPersistenceModule, AuthModule],
  controllers: [UsersController],
  providers: [
    PasswordHasher,
    GetProfileHandler,
    UpdateEmailHandler,
    ChangePasswordHandler,
    PasswordChangedHandler,
  ],
})
export class UsuarioModule {}
