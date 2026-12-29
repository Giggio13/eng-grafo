import { Query } from '@nestjs/cqrs';
import type { ProfileResponse } from '@projeto-web/shared';

/** Lê o perfil do usuário logado. */
export class GetProfileQuery extends Query<ProfileResponse> {
  constructor(readonly userId: string) {
    super();
  }
}
