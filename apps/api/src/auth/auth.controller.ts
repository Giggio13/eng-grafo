import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  type AuthResponse,
  type AuthUser,
  type LoginRequest,
  loginRequestSchema,
  type RegisterRequest,
  registerRequestSchema,
  SESSION_COOKIE_NAME,
  type SessionResponse,
} from '@projeto-web/shared';
import type { Response } from 'express';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { Env } from '../config/env.schema';
import type { AuthResult } from './auth-result';
import { LoginCommand } from './commands/login/login.command';
import { LogoutCommand } from './commands/logout/logout.command';
import { RegisterUserCommand } from './commands/register-user/register-user.command';
import { CurrentUser } from './decorators/current-user.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { GetSessionQuery } from './queries/get-session/get-session.query';
import { clearSessionCookieOptions, sessionCookieOptions } from './session/session-cookie';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Post('register')
  async register(
    @Body(new ZodValidationPipe(registerRequestSchema)) body: RegisterRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    const result = await this.commandBus.execute(
      new RegisterUserCommand(body.email, body.password),
    );
    return this.openSession(res, result);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginRequestSchema)) body: LoginRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    const result = await this.commandBus.execute(new LoginCommand(body.email, body.password));
    return this.openSession(res, result);
  }

  @Get('session')
  @UseGuards(JwtAuthGuard)
  session(@CurrentUser() user: AuthUser): Promise<SessionResponse> {
    return this.queryBus.execute(new GetSessionQuery(user.id));
  }

  /** Público e idempotente: limpa o cookie com ou sem sessão válida. */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Res({ passthrough: true }) res: Response): Promise<void> {
    await this.commandBus.execute(new LogoutCommand());
    res.clearCookie(
      SESSION_COOKIE_NAME,
      clearSessionCookieOptions(this.config.get('NODE_ENV', { infer: true })),
    );
  }

  /** Grava o JWT no cookie httpOnly; o corpo leva só o usuário. */
  private openSession(res: Response, { user, token }: AuthResult): AuthResponse {
    res.cookie(
      SESSION_COOKIE_NAME,
      token,
      sessionCookieOptions(this.config.get('NODE_ENV', { infer: true })),
    );
    return { user };
  }
}
