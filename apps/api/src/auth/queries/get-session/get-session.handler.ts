import { UnauthorizedException } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { SessionResponse } from '@projeto-web/shared';
import { UserRepository } from '../../../usuario/user.repository';
import { toAuthUser } from '../../auth-result';
import { INVALID_SESSION_MESSAGE } from '../../guards/jwt-auth.guard';
import { GetSessionQuery } from './get-session.query';

@QueryHandler(GetSessionQuery)
export class GetSessionHandler implements IQueryHandler<GetSessionQuery> {
  constructor(private readonly userRepository: UserRepository) {}

  async execute({ userId }: GetSessionQuery): Promise<SessionResponse> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedException(INVALID_SESSION_MESSAGE);
    }
    return { user: toAuthUser(user) };
  }
}
