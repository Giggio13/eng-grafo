import { ConflictException } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { ProfileResponse } from '@projeto-web/shared';
import { EmailAlreadyInUseError } from '../../email-already-in-use.error';
import { toUserProfile } from '../../to-user-profile';
import type { User } from '../../user';
import { EMAIL_IN_USE_MESSAGE } from '../../user-messages';
import { UserRepository } from '../../user.repository';
import { UpdateEmailCommand } from './update-email.command';

@CommandHandler(UpdateEmailCommand)
export class UpdateEmailHandler implements ICommandHandler<UpdateEmailCommand> {
  constructor(private readonly userRepository: UserRepository) {}

  /** O próprio e-mail (mesmo com outra caixa) é aceito: "diferente do atual" é regra do cliente. */
  async execute({ userId, email }: UpdateEmailCommand): Promise<ProfileResponse> {
    const owner = await this.userRepository.findByEmail(email);
    if (owner && owner.id !== userId) {
      throw new ConflictException(EMAIL_IN_USE_MESSAGE);
    }

    const user = await this.updateEmail(userId, email);
    return { user: toUserProfile(user) };
  }

  /** O índice único ainda pode recusar o e-mail se outro cadastro correr junto. */
  private async updateEmail(userId: string, email: string): Promise<User> {
    try {
      return await this.userRepository.update(userId, { email });
    } catch (error) {
      if (error instanceof EmailAlreadyInUseError) {
        throw new ConflictException(EMAIL_IN_USE_MESSAGE);
      }
      throw error;
    }
  }
}
