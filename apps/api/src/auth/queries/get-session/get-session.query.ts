import { Query } from '@nestjs/cqrs';
import type { SessionResponse } from '@projeto-web/shared';

/** Lê o usuário da sessão atual. */
export class GetSessionQuery extends Query<SessionResponse> {
  constructor(readonly userId: string) {
    super();
  }
}
