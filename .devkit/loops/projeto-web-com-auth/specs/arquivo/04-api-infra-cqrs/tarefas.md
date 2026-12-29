# Tarefas: Infraestrutura CQRS e persistência

## 1. Ponto de partida

- [x] 1.1 Conferir que `apps/api`, `packages/shared` e `.gitignore` seguem como na etapa 2 (sem lockfile) e ajustar a proposta se algo divergir
- [x] 1.2 Adicionar ao `apps/api/package.json` as dependências `@nestjs/cqrs`, `@nestjs/config`, `@prisma/client`, `cookie-parser`, `zod` e as dev `prisma` e `@types/cookie-parser`, e `zod` ao `packages/shared`

## 2. Configuração validada

- [x] 2.1 Criar `src/config/env.schema.ts` com o schema zod (`NODE_ENV`, `PORT`, `JWT_SECRET`, `DATABASE_URL`, `WEB_ORIGIN`), o tipo `Env` e `validateEnv()`
- [x] 2.2 Registrar `ConfigModule.forRoot({ isGlobal, cache, validate })` e `CqrsModule.forRoot()` no `AppModule`
- [x] 2.3 Escrever `env.schema.spec.ts` (padrões aplicados e falhas de cada variável obrigatória ou inválida)

## 3. Persistência

- [x] 3.1 Criar `prisma/schema.prisma` (SQLite, `prisma-client-js`, modelo `User` mapeado para `users`)
- [x] 3.2 Criar a migração inicial `prisma/migrations/<timestamp>_init/migration.sql` e o `migration_lock.toml` (via `prisma migrate diff` ou, sem CLI, à mão no formato do Prisma 6)
- [x] 3.3 Adicionar os scripts `postinstall`, `prisma:generate` e `build` com `prisma generate` e ignorar `*.db`/`*.db-journal` no `.gitignore`
- [x] 3.4 Criar `PrismaService` (`$disconnect` no destroy) e o `PrismaModule` global, importado no `AppModule`

## 4. Módulo usuario

- [x] 4.1 Criar o tipo `User` e a classe abstrata `UserRepository` (`findById`, `findByEmail`, `create`, `update`)
- [x] 4.2 Implementar `PrismaUserRepository` com e-mail normalizado e registrá-lo no `UsuarioModule`, que o exporta e entra no `AppModule`
- [x] 4.3 Escrever `prisma-user.repository.spec.ts` com o `PrismaService` mockado

## 5. Validação e HTTP

- [x] 5.1 Criar `packages/shared/src/errors.ts` (`validationIssueSchema`, `apiErrorResponseSchema` e tipos) e re-exportar no `index.ts`
- [x] 5.2 Criar `ZodValidationPipe` em `src/common/pipes` lançando 400 no formato do `shared`, com teste unitário
- [x] 5.3 Atualizar `setupApp` com CORS (`WEB_ORIGIN`, `credentials: true`) e `cookie-parser`, e o `main.ts` para ler `PORT` do `ConfigService`

## 6. Testes e verificação

- [x] 6.1 Criar `test/setup-env.ts` e registrá-lo em `setupFiles` do jest
- [x] 6.2 Estender `health.e2e-spec.ts` com os casos de CORS da origem permitida e de outra origem
- [x] 6.3 ~~Rodar `npm install` em `projeto-web/` e depois `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test`~~ **Inviável nesta sessão:** o ambiente negou `npm install` (permissão do Bash recusada, como nas etapas 2 e 3), então não há `node_modules/` nem `package-lock.json` e nenhum dos quatro comandos pode rodar. Nada foi contornado; a verificação completa fica para o devkit ou para quem rodar com instalação liberada
- [x] 6.4 Confirmar que não há endpoint além de `/api/health` e que nada fora de `projeto-web/` foi alterado
