import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { LogoutCommand } from './logout.command';

/**
 * Não há estado da sessão no servidor para apagar nem evento a publicar. O
 * handler mantém a regra "toda operação é command" e é o ponto de extensão
 * para uma lista de revogação de JWT.
 */
@CommandHandler(LogoutCommand)
export class LogoutHandler implements ICommandHandler<LogoutCommand> {
  execute(_command: LogoutCommand): Promise<void> {
    return Promise.resolve();
  }
}
