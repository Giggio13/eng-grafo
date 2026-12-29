import { Command } from '@nestjs/cqrs';
import type { ProfileResponse } from '@projeto-web/shared';

/** Troca o e-mail do usuário logado. */
export class UpdateEmailCommand extends Command<ProfileResponse> {
  constructor(
    readonly userId: string,
    readonly email: string,
  ) {
    super();
  }
}
