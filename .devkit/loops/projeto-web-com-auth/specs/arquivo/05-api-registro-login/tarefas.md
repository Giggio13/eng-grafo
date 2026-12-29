# Tarefas: Registro e login

## 1. Ponto de partida

- [x] 1.1 Reconferir rapidamente o que a etapa 4 entregou (`UserRepository`, `ZodValidationPipe`, `Env`, `setup-env.ts`, contrato de erro, migração) e, se algo mudou desde a proposta, ajustar nomes sem mudar o escopo
- [x] 1.2 Adicionar `@nestjs/jwt` e `bcryptjs` ao `apps/api/package.json`

## 2. Contrato no shared

- [x] 2.1 Criar `packages/shared/src/auth.ts` com `SESSION_COOKIE_NAME`, `registerRequestSchema`, `loginRequestSchema`, `authUserSchema`, `authResponseSchema` e os tipos, com as mensagens do design
- [x] 2.2 Re-exportar `auth` no `index.ts` do shared

## 3. Infraestrutura de autenticação

- [x] 3.1 Criar `PasswordHasher` em `src/common/security/` (bcryptjs, custo 10) com teste unitário
- [x] 3.2 Criar `EmailAlreadyInUseError` no `usuario` e traduzir o `P2002` no `PrismaUserRepository`, com o caso novo no spec do repositório
- [x] 3.3 Criar `session-cookie.ts` (`SESSION_MAX_AGE_MS`, `sessionCookieOptions`) com teste unitário
- [x] 3.4 Criar `SessionTokenService` e registrar o `JwtModule.registerAsync` (secret do `ConfigService`, 7 dias)

## 4. Commands e event

- [x] 4.1 Criar `UserRegisteredEvent` e `UserRegisteredHandler` (log só com o id) com teste unitário
- [x] 4.2 Criar `RegisterUserCommand` e `RegisterUserHandler` (unicidade, hash, criação, evento, token)
- [x] 4.3 Escrever `register-user.handler.spec.ts` (sucesso, e-mail existente, `EmailAlreadyInUseError`)
- [x] 4.4 Criar `LoginCommand` e `LoginHandler` (compare com hash fixo quando não há usuário, 401 único)
- [x] 4.5 Escrever `login.handler.spec.ts` (sucesso, e-mail inexistente, senha errada)

## 5. HTTP

- [x] 5.1 Criar o `AuthController` com `POST auth/register` (201) e `POST auth/login` (200), validando com `ZodValidationPipe` e gravando o cookie via `@Res({ passthrough: true })`
- [x] 5.2 Criar o `AuthModule` (importa `UsuarioModule` e `JwtModule`, registra handlers e serviços) e importá-lo no `AppModule`

## 6. Testes e2e e verificação

- [x] 6.1 Criar `test/global-setup.ts` (importa `setup-env.ts` e recria o SQLite de teste com `prisma migrate deploy`) e registrá-lo como `globalSetup` no jest
- [x] 6.2 Escrever `test/auth.e2e-spec.ts` (registro 201 com cookie, duplicado 409, inválido 400, login 200, senha errada e e-mail inexistente 401 sem cookie)
- [x] 6.3 ~~Rodar `npm install` e depois `npm run build|lint|typecheck|test`~~ — **inviável nesta sessão**: o ambiente negou a permissão para rodar `npm install` em `projeto-web/` (igual às etapas 2 a 4), então não existem `node_modules/` nem `package-lock.json` e nenhum dos quatro scripts pode rodar. Não houve contorno. A verificação fica para o devkit/para quem tiver o `npm install` liberado; o código foi revisado manualmente contra os contratos (`shared`, pipe, handlers e controller)
- [x] 6.4 Confirmar que só existem `/api/health`, `/api/auth/register` e `/api/auth/login`, que o hash nunca sai na resposta e que nada fora de `projeto-web/` foi alterado — conferido por leitura: os únicos decoradores de rota são `@Controller('health')`+`@Get()` e `@Controller('auth')`+`@Post('register')`/`@Post('login')`; os handlers devolvem `toAuthUser(user)` (só `id` e `email`) e o controller devolve só `{ user }`; fora de `projeto-web/` e da pasta da spec só mudaram arquivos do próprio devkit (`loop.json`, `plano.md`, `.execucao/`). O repositório não é um repositório git neste ambiente, então a conferência foi feita por data de modificação dos arquivos
