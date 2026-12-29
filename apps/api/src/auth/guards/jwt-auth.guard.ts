import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { type AuthUser, SESSION_COOKIE_NAME } from '@projeto-web/shared';
import type { Request } from 'express';
import { UserRepository } from '../../usuario/user.repository';
import { toAuthUser } from '../auth-result';
import { SessionTokenService } from '../session/session-token.service';

/** Mensagem de todo 401 de sessão (ausente, adulterada, expirada ou de usuário removido). */
export const INVALID_SESSION_MESSAGE = 'Sessão inválida ou expirada.';

/** Requisição depois do `JwtAuthGuard`: o usuário da sessão, sem o hash. */
export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

/**
 * Exige um cookie de sessão válido de um usuário existente e grava o usuário
 * em `request.user`. Aplicado por rota com `@UseGuards(JwtAuthGuard)`.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly sessionTokenService: SessionTokenService,
    private readonly userRepository: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    const token = cookies?.[SESSION_COOKIE_NAME];
    if (!token) {
      throw new UnauthorizedException(INVALID_SESSION_MESSAGE);
    }

    const session = await this.sessionTokenService.verify(token);
    if (!session) {
      throw new UnauthorizedException(INVALID_SESSION_MESSAGE);
    }

    const user = await this.userRepository.findById(session.userId);
    if (!user) {
      throw new UnauthorizedException(INVALID_SESSION_MESSAGE);
    }

    request.user = toAuthUser(user);
    return true;
  }
}
