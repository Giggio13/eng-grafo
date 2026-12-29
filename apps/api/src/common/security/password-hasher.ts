import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

/** Custo do bcrypt (padrão do bcryptjs). */
const BCRYPT_COST = 10;

/** Gera e confere hashes de senha com bcrypt. */
@Injectable()
export class PasswordHasher {
  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, BCRYPT_COST);
  }

  compare(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
