import {
  createParamDecorator,
  type ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthUser } from '@projeto-web/shared';
import { type AuthenticatedRequest, INVALID_SESSION_MESSAGE } from '../guards/jwt-auth.guard';

/** Lógica do `@CurrentUser()`, exportada para o teste unitário. */
export function currentUserFactory(_data: unknown, context: ExecutionContext): AuthUser {
  const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
  // Sem usuário, a rota esqueceu o `@UseGuards(JwtAuthGuard)`.
  if (!user) {
    throw new UnauthorizedException(INVALID_SESSION_MESSAGE);
  }
  return user;
}

/** Usuário da sessão gravado pelo `JwtAuthGuard`. */
export const CurrentUser = createParamDecorator(currentUserFactory);
