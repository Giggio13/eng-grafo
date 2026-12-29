import type { IEvent } from '@nestjs/cqrs';

/** Publicado pelo `ChangePasswordHandler` depois que o novo hash é gravado. */
export class PasswordChangedEvent implements IEvent {
  constructor(readonly userId: string) {}
}
