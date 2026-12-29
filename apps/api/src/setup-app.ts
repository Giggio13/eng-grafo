import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import type { Env } from './config/env.schema';

export const GLOBAL_PREFIX = 'api';

/**
 * Configuração comum da aplicação, usada pelo `main.ts` e pelos testes e2e:
 * prefixo global, CORS restrito à origem da web (com credentials, para o
 * cookie de sessão) e leitura de cookies.
 */
export function setupApp(app: INestApplication): INestApplication {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.setGlobalPrefix(GLOBAL_PREFIX);
  // Lista (e não string) para o `cors` só devolver o cabeçalho à origem permitida.
  app.enableCors({ origin: [config.get('WEB_ORIGIN', { infer: true })], credentials: true });
  app.use(cookieParser());
  return app;
}
