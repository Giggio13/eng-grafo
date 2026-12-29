# Perfil do usuário

## Por quê

Até a etapa 6 a api sabe cadastrar, logar, ler a sessão e sair, mas o usuário
logado não consegue mexer na própria conta. A tela de perfil do design
(`design/telas/05-perfil.md`) tem dois formulários independentes — trocar o
e-mail e trocar a senha (com a senha atual) — e as etapas 8 e 12 da web
precisam de rotas e contratos estáveis para eles.

O ponto de partida já oferece quase toda a base:

- `UserRepository` (`findById`, `findByEmail`, `create`, `update`) com
  normalização do e-mail e tradução do `P2002` para `EmailAlreadyInUseError`
  em `create` **e** `update` (já testado em `prisma-user.repository.spec.ts`);
- `PasswordHasher` (bcryptjs, custo 10) em `src/common/security/`;
- `toAuthUser`, `ZodValidationPipe`, `apiErrorResponseSchema` e o padrão
  `Command<T>`/`Query<T>` tipado do `@nestjs/cqrs` 11;
- da etapa 6 (entregue): `JwtAuthGuard` e `INVALID_SESSION_MESSAGE`
  ("Sessão inválida ou expirada.") em `src/auth/guards/jwt-auth.guard.ts`,
  `@CurrentUser()` e `SessionTokenService`; o `AuthModule` já exporta
  `JwtAuthGuard` e `SessionTokenService` "para a etapa 7". O guard depende de
  `SessionTokenService` e `UserRepository`, que precisam estar visíveis no
  módulo do controller que o usa.

Esta etapa entrega o módulo `usuario` com CQRS: uma query e dois commands,
três rotas protegidas pelo guard e o evento de troca de senha.

## O que muda

Tudo dentro de `projeto-web/`.

```
packages/shared/src/
├── auth.ts                     # exporta emailSchema (hoje privado) para reuso
├── users.ts                    # novo: contratos do perfil
└── index.ts                    # + export './users'
apps/api/
├── src/usuario/
│   ├── user-persistence.module.ts      # novo: só o UserRepository (ver Módulos)
│   ├── usuario.module.ts               # passa a ter controller, handlers e event
│   ├── users.controller.ts             # GET/PATCH users/me…
│   ├── user-messages.ts                # EMAIL_IN_USE_MESSAGE e CURRENT_PASSWORD_INCORRECT_MESSAGE
│   ├── to-user-profile.ts              # User → UserProfile (sem hash, datas em ISO)
│   ├── queries/get-profile/
│   │   ├── get-profile.query.ts
│   │   ├── get-profile.handler.ts
│   │   └── get-profile.handler.spec.ts
│   ├── commands/update-email/
│   │   ├── update-email.command.ts
│   │   ├── update-email.handler.ts
│   │   └── update-email.handler.spec.ts
│   ├── commands/change-password/
│   │   ├── change-password.command.ts
│   │   ├── change-password.handler.ts
│   │   └── change-password.handler.spec.ts
│   └── events/password-changed/
│       ├── password-changed.event.ts
│       ├── password-changed.handler.ts
│       └── password-changed.handler.spec.ts
├── src/auth/
│   ├── auth.module.ts                  # importa UserPersistenceModule no lugar de UsuarioModule
│   └── commands/register-user/register-user.handler.ts  # importa EMAIL_IN_USE_MESSAGE do usuario
├── src/app.module.ts                   # continua importando UsuarioModule e AuthModule
└── test/
    └── users.e2e-spec.ts               # novo
```

### Contrato no `packages/shared` (`users.ts`)

- `userProfileSchema` = `authUserSchema.extend({ createdAt, updatedAt })`,
  datas como string ISO 8601 (`z.iso.datetime()`); tipo `UserProfile`.
- `profileResponseSchema` = `{ user: userProfileSchema }`; tipo
  `ProfileResponse`. É a resposta de `GET /users/me` e de
  `PATCH /users/me/email`.
- `updateEmailRequestSchema` = `{ email: emailSchema }` (o mesmo schema do
  registro: aparado, "Informe o e-mail.", "Informe um e-mail válido.",
  máx. 254); tipo `UpdateEmailRequest`.
- `changePasswordRequestSchema` = `{ currentPassword, newPassword }`:
  - `currentPassword`: string, mín. 1 — "Informe a senha atual.";
  - `newPassword`: string, mín. 1 — "Informe a nova senha.", mín. 8 —
    "A senha deve ter pelo menos 8 caracteres.", máx. 72 (limite do bcrypt);
  - refinamento: `newPassword !== currentPassword`, com issue em
    `['newPassword']` — "A nova senha deve ser diferente da atual.";
  - senhas não são aparadas; a confirmação fica só no cliente (design).
  Tipo `ChangePasswordRequest`.
- Mensagens iguais às de `design/telas/05-perfil.md`, para a web reaproveitar
  o schema no cliente (etapa 12).

### Módulos (sem dependência circular)

Hoje o `AuthModule` importa o `UsuarioModule` (para o `UserRepository`). Se o
`UsuarioModule` passar a usar o `JwtAuthGuard` do `AuthModule`, os dois se
importariam. Para evitar `forwardRef`:

- `UserPersistenceModule` (novo, em `src/usuario/`) passa a registrar e
  exportar o `UserRepository` → `PrismaUserRepository` (o que o
  `UsuarioModule` faz hoje);
- `AuthModule` importa `UserPersistenceModule` em vez do `UsuarioModule`;
- `UsuarioModule` importa `UserPersistenceModule` e `AuthModule` (que exporta
  `JwtAuthGuard` e `SessionTokenService`), declara o `UsersController`, os
  três handlers, o `PasswordChangedHandler` e o `PasswordHasher` (sem
  estado; o `AuthModule` mantém o seu provider).

Com isso, o `@UseGuards(JwtAuthGuard)` do `UsersController` resolve as
dependências do guard no próprio `UsuarioModule` (`SessionTokenService` vem do
`AuthModule`, `UserRepository` do `UserPersistenceModule`).

### Query e commands

- `GetProfileQuery(userId)` estende `Query<ProfileResponse>`.
  `GetProfileHandler`: `findById`; encontrado → `{ user: toUserProfile(user) }`;
  ausente → `UnauthorizedException(INVALID_SESSION_MESSAGE)`, importada do
  guard, como no `GetSessionHandler`.
- `UpdateEmailCommand(userId, email)` estende `Command<ProfileResponse>`.
  `UpdateEmailHandler`:
  1. `findByEmail(email)`; existe **e** é de outro usuário →
     `ConflictException("Este e-mail já está cadastrado.")`;
  2. `update(userId, { email })`; `EmailAlreadyInUseError` (corrida com outro
     cadastro) → o mesmo 409;
  3. devolve `{ user: toUserProfile(updated) }`.
  E-mail igual ao atual (mesmo com outra caixa) é aceito e devolve 200: a
  regra "diferente do atual" é só do cliente, como diz o design. Sem evento
  (o plano só pede events para registro e troca de senha).
- `ChangePasswordCommand(userId, currentPassword, newPassword)` estende
  `Command<void>`. `ChangePasswordHandler`:
  1. `findById`; ausente → 401 de sessão;
  2. `passwordHasher.compare(currentPassword, user.passwordHash)`; falso →
     `ForbiddenException("A senha atual está incorreta.")`;
  3. `passwordHasher.hash(newPassword)` e `update(userId, { passwordHash })`;
  4. `eventBus.publish(new PasswordChangedEvent(userId))`.
- `PasswordChangedEvent(userId)` → `PasswordChangedHandler` registra em log só
  o id ("Senha alterada: <id>"), no mesmo padrão do `UserRegisteredHandler`.
- `toUserProfile(user)` devolve `{ id, email, createdAt, updatedAt }` com
  `toISOString()`, nunca o `passwordHash`.
- `EMAIL_IN_USE_MESSAGE` sai de `register-user.handler.ts` para
  `src/usuario/user-messages.ts` (o registro passa a importá-la de lá), para
  as duas regras de unicidade usarem o mesmo texto.

### HTTP (`UsersController`, `@Controller('users')`, `@UseGuards(JwtAuthGuard)` na classe)

| Rota | Corpo | Sucesso | Erros |
| --- | --- | --- | --- |
| `GET /api/users/me` | — | 200 `ProfileResponse` | 401 |
| `PATCH /api/users/me/email` | `UpdateEmailRequest` | 200 `ProfileResponse` | 400 (com `issues`), 401, 409 |
| `PATCH /api/users/me/password` | `ChangePasswordRequest` | 204 sem corpo | 400 (com `issues`), 401, 403 |

- O controller só valida com `ZodValidationPipe`, pega o `@CurrentUser()` e
  despacha para `QueryBus`/`CommandBus`.
- A sessão continua válida depois das duas alterações (o JWT guarda só o
  `sub` = id); nenhum cookie é regravado.

### Testes

- Unitários (mocks de `UserRepository`, `PasswordHasher`, `EventBus`):
  - `get-profile.handler.spec.ts`: perfil sem hash e com datas ISO; ausente → 401;
  - `update-email.handler.spec.ts`: sucesso; e-mail de outro usuário → 409
    sem chamar `update`; mesmo e-mail do próprio usuário → 200;
    `EmailAlreadyInUseError` no `update` → 409; outros erros repassados;
  - `change-password.handler.spec.ts`: sucesso grava o novo hash e publica o
    evento; senha atual errada → 403 sem `update` nem evento; usuário
    ausente → 401;
  - `password-changed.handler.spec.ts`: loga só o id;
  - `packages/shared` ainda não tem runner de testes (o script `test` só
    imprime uma mensagem); o refinamento "nova diferente da atual" é coberto
    pelo e2e (400 com issue em `newPassword`).
- e2e (`test/users.e2e-spec.ts`, supertest, `AppModule` + `setupApp`, mesmo
  SQLite e `globalSetup`, e-mail único por caso):
  - as três rotas sem cookie → 401 `{ statusCode, message }`;
  - `GET /users/me` com o cookie do registro → 200 sem `passwordHash`;
  - `PATCH /users/me/email`: sucesso 200 e `GET /auth/session` mostra o novo
    e-mail com o mesmo cookie; login com o novo e-mail funciona e com o
    antigo dá 401; e-mail de outro usuário → 409; inválido → 400 com
    `issues`; o próprio e-mail → 200;
  - `PATCH /users/me/password`: sucesso 204, login com a senha antiga → 401
    e com a nova → 200, cookie antigo continua válido; senha atual errada →
    403 com "A senha atual está incorreta."; nova curta e nova igual à atual
    → 400 com `issues` em `newPassword`.

## Critério de pronto

- `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test`
  passam em `projeto-web/` (se o ambiente continuar sem `node_modules`, como
  nas etapas anteriores, a verificação é registrada como inviável, sem
  contorno).
- As três rotas respondem conforme a tabela acima e exigem sessão.
- Cada handler (3 + o do evento) tem teste unitário; o e2e cobre os casos de
  erro 400, 401, 403 e 409.
- Nenhuma resposta expõe `passwordHash`; nada fora de `projeto-web/` muda.

## Fora desta etapa

- Cliente HTTP, `getSession()` e `useSession` da web: fica para a etapa 8.
- Tela de perfil e atualização da top bar com o novo e-mail: fica para a
  etapa 12 (e o layout privado, para a etapa 11).
- Revogar outras sessões após a troca de senha, exigir senha para trocar o
  e-mail, verificação ou recuperação por e-mail e exclusão de conta: fora do
  escopo do plano.

## Decisões tomadas sem consulta

- A proposta foi escrita antes da entrega da etapa 6 e revisada depois dela,
  contra o código: os nomes `JwtAuthGuard`, `@CurrentUser()`,
  `INVALID_SESSION_MESSAGE` e os exports do `AuthModule` conferem, e o
  `AuthModule` ainda importa o `UsuarioModule`, o que confirma o ciclo a
  evitar. O escopo não mudou.
- **Senha atual incorreta → 403** (`ForbiddenException`), não 401 nem 400: o
  design exige que seja distinguível da sessão expirada (401 leva a
  `/login`) e dos dados inválidos (400 vira Alert genérico); 403 deixa a web
  mapear direto para o erro de campo "Senha atual".
- E-mail igual ao atual é aceito pela api (200, sem conflito): a regra
  "Informe um e-mail diferente do atual" é de cliente no design, e a api fica
  idempotente.
- "Nova senha diferente da atual" é validada no schema compartilhado (400 com
  issue em `newPassword`), já que o design a declara como regra visível e o
  schema é reaproveitado pela web.
- Troca de e-mail **não** exige a senha atual: o design só pede o campo
  e-mail nesse formulário.
- `PATCH /users/me/password` devolve **204** sem corpo; `PATCH
  /users/me/email` devolve **200** com o perfil atualizado, para a web
  atualizar o campo e a top bar sem nova leitura.
- O perfil inclui `createdAt` e `updatedAt` (ISO) além de `id` e `email`:
  são campos do modelo `User` do plano e diferenciam a query de perfil da de
  sessão; nada sensível.
- `UpdateEmailCommand` não publica evento; só `PasswordChangedEvent` (pedido
  pelo plano), com log só do id, como o `UserRegisteredEvent`.
- A troca de senha não invalida o JWT atual nem outras sessões: a sessão é
  stateless e lista de revogação está fora do escopo (decisão da etapa 6).
- Para evitar o ciclo `AuthModule` ↔ `UsuarioModule`, o repositório vai para
  um `UserPersistenceModule` próprio em vez de usar `forwardRef`.
- `emailSchema` do `auth.ts` passa a ser exportado (sem mudar o
  comportamento) e `EMAIL_IN_USE_MESSAGE` muda de arquivo, para não duplicar
  regras nem textos; o comportamento do registro não muda.
- `PasswordHasher` é registrado também no `UsuarioModule` (classe sem
  estado), em vez de criar um módulo comum só para ele.
- Nenhum runner de testes novo no `packages/shared` (exigiria configurar
  vitest/jest no pacote, o que não é pedido nesta etapa); o e2e cobre os
  schemas.
- Nenhuma dependência nova: tudo já está no `apps/api/package.json` desde a
  etapa 5.
- Até a etapa 5.2 montar o `UsuarioModule` completo, ele só importa e
  re-exporta o `UserPersistenceModule` (lote 1), para o `AppModule` seguir
  igual e nada mudar de comportamento entre os lotes.
- O teste do `RegisterUserHandler` passa a importar `EMAIL_IN_USE_MESSAGE`
  de `src/usuario/user-messages.ts`, o novo endereço da constante (o texto
  não mudou).
- No `UpdateEmailHandler`, um `update` de usuário removido entre o guard e o
  command (erro do Prisma que não é `EmailAlreadyInUseError`) é repassado
  sem tradução, como pedem os testes ("outros erros repassados"); é uma
  corrida improvável e fica como 500.
- Ao montar o `UsuarioModule` completo (5.2), ele deixa de re-exportar o
  `UserPersistenceModule`: ninguém mais depende desse export (o `AuthModule`
  importa o `UserPersistenceModule` direto e o `AppModule` só registra o
  módulo).
- O e2e do lote 2 cria `test/users.e2e-spec.ts` só com os casos de 6.1 e
  6.2; o helper `changePassword` já existe (usado no 401 sem cookie) e os
  casos de sucesso e erro da senha ficam para a tarefa 6.3.
- O e2e do e-mail envia o novo e-mail em maiúsculas e com espaços para
  cobrir também a normalização (aparar no schema, minúsculas no
  repositório), e confere que a troca não regrava o cookie.
- Verificação do lote 2: o ambiente segue sem `node_modules` em
  `projeto-web/` e instalar dependências não é autorizado, então build,
  lint, typecheck e testes não puderam ser executados nesta sessão; o código
  foi revisado manualmente contra os padrões existentes (imports, tipos do
  `Command<T>`/`Query<T>`, regras do ESLint).
- O e2e da senha (lote 3) confere que o 204 vem sem corpo e sem
  `Set-Cookie`, que o 403 e o 400 de "nova igual à atual" não alteram a senha
  (o login com a senha original continua 200) e que a nova senha curta gera
  só a issue de tamanho (o refinamento do objeto não roda quando um campo já
  falhou, no zod 4).
- Verificação do lote 3: `npm run build|lint|typecheck|test` seguem
  inviáveis pelo mesmo motivo do lote 2 (sem `node_modules`, instalação não
  autorizada); a tarefa 6.4 foi reescrita como inviável, sem contorno.
- Conferência da 6.5: `toUserProfile` e `toAuthUser` montam a resposta campo
  a campo (sem `passwordHash`), e os e2e de perfil verificam que o corpo não
  contém `password`/`hash`; o registro só mudou o endereço do import de
  `EMAIL_IN_USE_MESSAGE` (mesmo texto) e o login não mudou. O repositório não
  é git nesta cópia, então a checagem de "nada fora de `projeto-web/`" foi
  feita por data de modificação: os arquivos de `cli/` e `desktop/` com data
  recente foram gravados no mesmo instante que arquivos do `projeto-web/`
  (sincronização da árvore) e não têm relação com esta spec; esta etapa não
  os editou.
