import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { User } from '../../usuario/user';

/** Payload do JWT da sessão: só o id (o e-mail pode mudar). */
export interface SessionTokenPayload {
  sub: string;
}

/**
 * Emite e verifica o JWT da sessão. Quem verifica não precisa conhecer os
 * erros do `jsonwebtoken`: qualquer token inválido vira `null`.
 */
@Injectable()
export class SessionTokenService {
  constructor(private readonly jwtService: JwtService) {}

  sign(user: Pick<User, 'id'>): Promise<string> {
    const payload: SessionTokenPayload = { sub: user.id };
    return this.jwtService.signAsync(payload);
  }

  /** Devolve o id do usuário do token, ou `null` se ele for inválido ou expirado. */
  async verify(token: string): Promise<{ userId: string } | null> {
    try {
      const payload = await this.jwtService.verifyAsync<Partial<SessionTokenPayload>>(token);
      return typeof payload.sub === 'string' && payload.sub ? { userId: payload.sub } : null;
    } catch {
      return null;
    }
  }
}
