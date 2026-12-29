import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { CommandHandler, EventBus, type ICommandHandler } from '@nestjs/cqrs';
import { INVALID_SESSION_MESSAGE } from '../../../auth/guards/jwt-auth.guard';
import { PasswordHasher } from '../../../common/security/password-hasher';
import { PasswordChangedEvent } from '../../events/password-changed/password-changed.event';
import { CURRENT_PASSWORD_INCORRECT_MESSAGE } from '../../user-messages';
import { UserRepository } from '../../user.repository';
import { ChangePasswordCommand } from './change-password.command';

@CommandHandler(ChangePasswordCommand)
export class ChangePasswordHandler implements ICommandHandler<ChangePasswordCommand> {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly eventBus: EventBus,
  ) {}

  /** Senha atual errada é 403, para a web distinguir da sessão expirada (401). */
  async execute({ userId, currentPassword, newPassword }: ChangePasswordCommand): Promise<void> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedException(INVALID_SESSION_MESSAGE);
    }

    if (!(await this.passwordHasher.compare(currentPassword, user.passwordHash))) {
      throw new ForbiddenException(CURRENT_PASSWORD_INCORRECT_MESSAGE);
    }

    const passwordHash = await this.passwordHasher.hash(newPassword);
    await this.userRepository.update(userId, { passwordHash });

    this.eventBus.publish(new PasswordChangedEvent(userId));
  }
}
