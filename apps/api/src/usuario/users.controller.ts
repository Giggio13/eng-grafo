import { Body, Controller, Get, HttpCode, HttpStatus, Patch, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  type AuthUser,
  type ChangePasswordRequest,
  changePasswordRequestSchema,
  type ProfileResponse,
  type UpdateEmailRequest,
  updateEmailRequestSchema,
} from '@projeto-web/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ChangePasswordCommand } from './commands/change-password/change-password.command';
import { UpdateEmailCommand } from './commands/update-email/update-email.command';
import { GetProfileQuery } from './queries/get-profile/get-profile.query';

/** Perfil do usuário logado. A sessão (JWT só com o id) continua válida após as trocas. */
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get('me')
  profile(@CurrentUser() user: AuthUser): Promise<ProfileResponse> {
    return this.queryBus.execute(new GetProfileQuery(user.id));
  }

  @Patch('me/email')
  updateEmail(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateEmailRequestSchema)) body: UpdateEmailRequest,
  ): Promise<ProfileResponse> {
    return this.commandBus.execute(new UpdateEmailCommand(user.id, body.email));
  }

  @Patch('me/password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(changePasswordRequestSchema)) body: ChangePasswordRequest,
  ): Promise<void> {
    await this.commandBus.execute(
      new ChangePasswordCommand(user.id, body.currentPassword, body.newPassword),
    );
  }
}
