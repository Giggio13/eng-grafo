import { Command } from '@nestjs/cqrs';
import type { AuthResult } from '../../auth-result';

/** Confere as credenciais e abre a sessão. */
export class LoginCommand extends Command<AuthResult> {
  constructor(
    readonly email: string,
    readonly password: string,
  ) {
    super();
  }
}
