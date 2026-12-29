import { UnauthorizedException } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { PasswordHasher } from '../../../common/security/password-hasher';
import { UserRepository } from '../../../usuario/user.repository';
import { type AuthResult, toAuthUser } from '../../auth-result';
import { SessionTokenService } from '../../session/session-token.service';
import { LoginCommand } from './login.command';

export const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha incorretos.';

/**
 * Hash bcrypt (custo 10) sem conta associada. Quando o e-mail não existe, a
 * senha é conferida contra ele para o tempo de resposta não revelar o cadastro.
 */
export const UNKNOWN_USER_PASSWORD_HASH =
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

@CommandHandler(LoginCommand)
export class LoginHandler implements ICommandHandler<LoginCommand> {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly sessionTokenService: SessionTokenService,
  ) {}

  async execute({ email, password }: LoginCommand): Promise<AuthResult> {
    const user = await this.userRepository.findByEmail(email);
    const passwordMatches = await this.passwordHasher.compare(
      password,
      user?.passwordHash ?? UNKNOWN_USER_PASSWORD_HASH,
    );

    if (!user || !passwordMatches) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    return { user: toAuthUser(user), token: await this.sessionTokenService.sign(user) };
  }
}
