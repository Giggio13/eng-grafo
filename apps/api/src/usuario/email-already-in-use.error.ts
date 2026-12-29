/** Lançado pelo repositório quando o e-mail viola o índice único. */
export class EmailAlreadyInUseError extends Error {
  constructor() {
    super('E-mail já está em uso');
    this.name = 'EmailAlreadyInUseError';
  }
}
