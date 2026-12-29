import { Logger } from '@nestjs/common';
import { EventsHandler, type IEventHandler } from '@nestjs/cqrs';
import { PasswordChangedEvent } from './password-changed.event';

/** Registra a troca de senha em log só com o id. */
@EventsHandler(PasswordChangedEvent)
export class PasswordChangedHandler implements IEventHandler<PasswordChangedEvent> {
  private readonly logger = new Logger(PasswordChangedHandler.name);

  handle(event: PasswordChangedEvent): void {
    this.logger.log(`Senha alterada: ${event.userId}`);
  }
}
