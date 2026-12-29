import { Command } from '@nestjs/cqrs';
import type { AuthResult } from '../../auth-result';

/** Cria a conta e abre a sessão. */
export class RegisterUserCommand extends Command<AuthResult> {
  constructor(
    readonly email: string,
    readonly password: string,
  ) {
    super();
  }
}
