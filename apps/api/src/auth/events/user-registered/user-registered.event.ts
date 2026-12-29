import type { IEvent } from '@nestjs/cqrs';

/** Publicado pelo `RegisterUserHandler` depois que a conta é criada. */
export class UserRegisteredEvent implements IEvent {
  constructor(
    readonly userId: string,
    readonly email: string,
  ) {}
}
