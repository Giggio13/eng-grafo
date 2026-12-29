import { UnauthorizedException } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { ProfileResponse } from '@projeto-web/shared';
import { INVALID_SESSION_MESSAGE } from '../../../auth/guards/jwt-auth.guard';
import { toUserProfile } from '../../to-user-profile';
import { UserRepository } from '../../user.repository';
import { GetProfileQuery } from './get-profile.query';

@QueryHandler(GetProfileQuery)
export class GetProfileHandler implements IQueryHandler<GetProfileQuery> {
  constructor(private readonly userRepository: UserRepository) {}

  async execute({ userId }: GetProfileQuery): Promise<ProfileResponse> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedException(INVALID_SESSION_MESSAGE);
    }
    return { user: toUserProfile(user) };
  }
}
