import { ConflictException } from '@nestjs/common';
import { CommandHandler, EventBus, type ICommandHandler } from '@nestjs/cqrs';
import { PasswordHasher } from '../../../common/security/password-hasher';
import { EmailAlreadyInUseError } from '../../../usuario/email-already-in-use.error';
import type { User } from '../../../usuario/user';
import { EMAIL_IN_USE_MESSAGE } from '../../../usuario/user-messages';
import { UserRepository } from '../../../usuario/user.repository';
import { type AuthResult, toAuthUser } from '../../auth-result';
import { UserRegisteredEvent } from '../../events/user-registered/user-registered.event';
import { SessionTokenService } from '../../session/session-token.service';
import { RegisterUserCommand } from './register-user.command';

@CommandHandler(RegisterUserCommand)
export class RegisterUserHandler implements ICommandHandler<RegisterUserCommand> {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly sessionTokenService: SessionTokenService,
    private readonly eventBus: EventBus,
  ) {}

  async execute({ email, password }: RegisterUserCommand): Promise<AuthResult> {
    if (await this.userRepository.findByEmail(email)) {
      throw new ConflictException(EMAIL_IN_USE_MESSAGE);
    }

    const passwordHash = await this.passwordHasher.hash(password);
    const user = await this.createUser(email, passwordHash);

    this.eventBus.publish(new UserRegisteredEvent(user.id, user.email));

    return { user: toAuthUser(user), token: await this.sessionTokenService.sign(user) };
  }

  /** O índice único ainda pode recusar o e-mail se dois cadastros correrem juntos. */
  private async createUser(email: string, passwordHash: string): Promise<User> {
    try {
      return await this.userRepository.create({ email, passwordHash });
    } catch (error) {
      if (error instanceof EmailAlreadyInUseError) {
        throw new ConflictException(EMAIL_IN_USE_MESSAGE);
      }
      throw error;
    }
  }
}
