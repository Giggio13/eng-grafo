import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PasswordHasher } from '../common/security/password-hasher';
import type { Env } from '../config/env.schema';
import { UserPersistenceModule } from '../usuario/user-persistence.module';
import { AuthController } from './auth.controller';
import { LoginHandler } from './commands/login/login.handler';
import { LogoutHandler } from './commands/logout/logout.handler';
import { RegisterUserHandler } from './commands/register-user/register-user.handler';
import { UserRegisteredHandler } from './events/user-registered/user-registered.handler';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { GetSessionHandler } from './queries/get-session/get-session.handler';
import { SessionTokenService } from './session/session-token.service';

@Module({
  imports: [
    UserPersistenceModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    PasswordHasher,
    SessionTokenService,
    JwtAuthGuard,
    RegisterUserHandler,
    LoginHandler,
    LogoutHandler,
    GetSessionHandler,
    UserRegisteredHandler,
  ],
  // O guard e o token também servem às rotas de perfil do `UsuarioModule`.
  exports: [JwtAuthGuard, SessionTokenService],
})
export class AuthModule {}
