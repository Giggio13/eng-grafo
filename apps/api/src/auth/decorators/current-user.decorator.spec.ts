import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { type AuthenticatedRequest, INVALID_SESSION_MESSAGE } from '../guards/jwt-auth.guard';
import { currentUserFactory } from './current-user.decorator';

function contextFor(request: Partial<AuthenticatedRequest>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('currentUserFactory', () => {
  it('devolve o usuário gravado pelo guard', () => {
    const user = { id: 'user-1', email: 'ana@exemplo.com' };

    expect(currentUserFactory(undefined, contextFor({ user }))).toBe(user);
  });

  it('recusa com 401 quando o guard não rodou', () => {
    expect(() => currentUserFactory(undefined, contextFor({}))).toThrow(
      new UnauthorizedException(INVALID_SESSION_MESSAGE),
    );
  });
});
