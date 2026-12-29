import { Command } from '@nestjs/cqrs';

/** Troca a senha do usuário logado, conferindo a senha atual. */
export class ChangePasswordCommand extends Command<void> {
  constructor(
    readonly userId: string,
    readonly currentPassword: string,
    readonly newPassword: string,
  ) {
    super();
  }
}
