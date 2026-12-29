# Registro e login

## Por quê

A etapa 4 (já entregue e conferida contra o código) deixou pronta a base
da api: `ConfigModule` validado (`NODE_ENV`, `PORT`, `JWT_SECRET`,
`DATABASE_URL`, `WEB_ORIGIN`), `CqrsModule.forRoot()`, Prisma 6 com SQLite e o
modelo `User` (tabela `users`), o `PrismaService` global, o `UsuarioModule`
exportando o `UserRepository` (classe abstrata com `findById`, `findByEmail`,
`create`, `update`, e-mail normalizado com `trim` + minúsculas), o
`ZodValidationPipe` (400 com `{ statusCode, message, issues[] }`), o contrato
de erro em `packages/shared/src/errors.ts`, CORS com credentials e o
`cookie-parser` no `setupApp`. Nenhum endpoint de negócio existe ainda (só
`GET /api/health`). O jest do `apps/api` já roda `src/**/*.spec.ts` e
`test/**/*.e2e-spec.ts`, com `test/setup-env.ts` em `setupFiles`
(`DATABASE_URL=file:./test.db`), e `supertest` já está nas dev dependencies.
Nas etapas 2 a 4 o `npm install` foi negado pelo ambiente: não existem
`node_modules/` nem `package-lock.json` em `projeto-web/`.

Esta etapa cria o primeiro fluxo real: alguém cria a conta ou entra com
e-mail e senha e sai com a sessão aberta num cookie httpOnly. É a base das
etapas 6 (guard, sessão e logout) e 10 (telas de login e registro), que
dependem do contrato definido aqui (schemas, nome do cookie, formato da
resposta e dos erros).

## O que muda

Tudo dentro de `projeto-web/`.

```
packages/shared/src/
├── index.ts                         # + re-exporta auth
└── auth.ts                          # schemas zod e tipos de registro/login
apps/api/
├── package.json                     # + @nestjs/jwt, bcryptjs; jest globalSetup
├── src/
│   ├── app.module.ts                # + AuthModule
│   ├── common/security/
│   │   ├── password-hasher.ts       # wrapper do bcryptjs (hash/compare)
│   │   └── password-hasher.spec.ts
│   ├── usuario/
│   │   ├── email-already-in-use.error.ts
│   │   └── prisma-user.repository.ts   # traduz P2002 → EmailAlreadyInUseError
│   └── auth/
│       ├── auth.module.ts
│       ├── auth.controller.ts       # POST /auth/register e /auth/login
│       ├── session/
│       │   ├── session-token.service.ts   # assina o JWT
│       │   ├── session-cookie.ts          # nome e opções do cookie
│       │   └── session-cookie.spec.ts
│       ├── commands/
│       │   ├── register-user/
│       │   │   ├── register-user.command.ts
│       │   │   ├── register-user.handler.ts
│       │   │   └── register-user.handler.spec.ts
│       │   └── login/
│       │       ├── login.command.ts
│       │       ├── login.handler.ts
│       │       └── login.handler.spec.ts
│       └── events/
│           └── user-registered/
│               ├── user-registered.event.ts
│               ├── user-registered.handler.ts
│               └── user-registered.handler.spec.ts
└── test/
    ├── global-setup.ts              # recria o SQLite de teste com as migrações
    └── auth.e2e-spec.ts
```

### Contrato no `packages/shared` (`auth.ts`)

- `SESSION_COOKIE_NAME = 'session'`: exportado para a api e, nas etapas 8 e
  11, para o `middleware.ts` da web.
- `registerRequestSchema`: `email` (string, `trim`, não vazio → "Informe o
  e-mail.", formato → "Informe um e-mail válido.", máximo 254) e `password`
  (string sem `trim`, não vazia → "Informe a senha.", mínimo 8 → "A senha
  deve ter pelo menos 8 caracteres.", máximo 72). As mensagens são as de
  `design/telas/03-registro.md`, para a etapa 10 reutilizar o schema.
- `loginRequestSchema`: `email` (mesmas regras) e `password` (não vazia →
  "Informe a senha."; sem regra de tamanho, como em `02-login.md`).
- `authUserSchema` (`{ id, email }`) e `authResponseSchema` (`{ user }`).
- Tipos inferidos: `RegisterRequest`, `LoginRequest`, `AuthUser`,
  `AuthResponse`.
- A confirmação de senha **não** entra no schema da api (o design diz que ela
  é só do cliente); a etapa 10 estende o schema na web.

### Senhas (`common/security/password-hasher.ts`)

- `PasswordHasher` injetável com `hash(plain)` (bcryptjs, custo 10) e
  `compare(plain, hash)`. Fica em `common/` porque a etapa 7
  (`ChangePasswordCommand`) também precisa dele, sem criar dependência
  circular entre `auth` e `usuario`.

### Sessão (JWT + cookie)

- `JwtModule.registerAsync` no `AuthModule`, com `secret` vindo de
  `ConfigService<Env, true>` (`JWT_SECRET`) e `expiresIn: '7d'`.
- `SessionTokenService.sign(user)` gera o JWT com payload `{ sub: user.id }`
  (sem e-mail, que pode mudar na etapa 7). A verificação fica para o guard da
  etapa 6.
- `session-cookie.ts` exporta `SESSION_MAX_AGE_MS` (7 dias) e
  `sessionCookieOptions(nodeEnv)`: `httpOnly: true`, `sameSite: 'lax'`,
  `secure: nodeEnv === 'production'`, `path: '/'`, `maxAge`. A etapa 6
  reaproveita as mesmas opções para limpar o cookie no logout.

### Commands, handlers e event

- `RegisterUserCommand(email, password)` → `RegisterUserHandler`:
  1. `userRepository.findByEmail(email)`; se existir, `ConflictException`
     com a mensagem "Este e-mail já está cadastrado.";
  2. `passwordHasher.hash(password)` e `userRepository.create(...)`; se o
     repositório lançar `EmailAlreadyInUseError` (corrida no índice único),
     mesma `ConflictException`;
  3. `eventBus.publish(new UserRegisteredEvent(user.id, user.email))`;
  4. devolve `{ user: { id, email }, token }` (token do `SessionTokenService`).
- `LoginCommand(email, password)` → `LoginHandler`:
  1. `findByEmail`; se não existir, ainda executa `compare` contra um hash
     fixo (tempo de resposta parecido) e lança `UnauthorizedException`
     "E-mail ou senha incorretos.";
  2. senha errada → a mesma `UnauthorizedException`;
  3. devolve `{ user: { id, email }, token }`.
- `UserRegisteredEvent(userId, email)` → `UserRegisteredHandler`
  (`@EventsHandler`) registra com o `Logger` do Nest
  `Usuário registrado: <userId>` (sem o e-mail no log).
- `PrismaUserRepository.create`/`update` passam a capturar
  `Prisma.PrismaClientKnownRequestError` com código `P2002` e lançar
  `EmailAlreadyInUseError` (erro de domínio do `usuario`, reaproveitado na
  etapa 7).

### HTTP (`AuthController`, rota base `auth`)

- `POST /api/auth/register` — corpo validado com
  `ZodValidationPipe(registerRequestSchema)`; despacha
  `RegisterUserCommand`; grava o cookie e responde **201** com
  `{ user: { id, email } }`.
- `POST /api/auth/login` — `ZodValidationPipe(loginRequestSchema)`;
  despacha `LoginCommand`; `@HttpCode(200)`; grava o cookie e responde
  `{ user: { id, email } }`.
- O controller só despacha para o `CommandBus` e usa
  `@Res({ passthrough: true })` para `res.cookie(SESSION_COOKIE_NAME, token,
  sessionCookieOptions(...))`. O token nunca vai no corpo.
- Erros: 400 no formato do `shared` (pipe da etapa 4), 409 e 401 com
  `{ statusCode, message }` (compatível com `apiErrorResponseSchema`).

### Testes

- Unitários (mocks de `UserRepository`, `PasswordHasher`,
  `SessionTokenService` e `EventBus`):
  - `register-user.handler.spec.ts`: sucesso (hash usado, usuário criado,
    evento publicado, token devolvido, sem `passwordHash` na saída); e-mail
    existente → 409 sem criar nem publicar; `EmailAlreadyInUseError` do
    repositório → 409.
  - `login.handler.spec.ts`: sucesso; e-mail inexistente → 401 (e `compare`
    chamado mesmo assim); senha errada → 401 com a mesma mensagem.
  - `user-registered.handler.spec.ts`: loga o id e não o e-mail.
  - `password-hasher.spec.ts`: o hash difere da senha e `compare` confere.
  - `session-cookie.spec.ts`: `secure` só em `production`; `httpOnly`,
    `sameSite: 'lax'`, `path` e `maxAge`.
  - `prisma-user.repository.spec.ts` (da etapa 4) ganha o caso `P2002`.
- e2e (`auth.e2e-spec.ts`, supertest, `AppModule` + `setupApp`, SQLite real):
  - registro com sucesso → 201, corpo `{ user }` sem senha nem hash, header
    `Set-Cookie` com `session=`, `HttpOnly`, `SameSite=Lax`, `Path=/` e sem
    `Secure` (em `test`);
  - registro com e-mail duplicado (inclusive com maiúsculas e espaços) → 409;
  - registro inválido (e-mail malformado, senha curta) → 400 com `issues`;
  - login com sucesso → 200 com cookie;
  - login com senha errada e com e-mail inexistente → 401, mesma mensagem,
    sem `Set-Cookie`.
- `test/global-setup.ts` (jest `globalSetup`) apaga o arquivo SQLite de teste
  e roda `prisma migrate deploy` com a `DATABASE_URL` de teste, uma vez por
  execução. Como o `globalSetup` roda antes dos `setupFiles`, ele importa o
  `test/setup-env.ts` para usar a mesma `DATABASE_URL` (o caminho
  `file:./test.db` é relativo a `prisma/`). Cada caso usa e-mails únicos, sem depender de ordem nem limpar a
  tabela.

### Dependências novas

- `apps/api`: `@nestjs/jwt` (^11) e `bcryptjs` (^3, já traz os tipos). Ambos
  estão na lista de pacotes permitidos.

## Critério de pronto

- `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test`
  passam em `projeto-web/`.
- `POST /api/auth/register` e `POST /api/auth/login` funcionam como descrito,
  gravando o cookie httpOnly `session` com o JWT e sem expor o hash.
- E-mail duplicado responde 409; credenciais inválidas respondem 401 com
  mensagem única; corpo inválido responde 400 no contrato do `shared`.
- Cada handler (dois commands e um event) tem teste unitário; o e2e cobre
  sucesso, e-mail duplicado e senha errada.

## Fora desta etapa

- `JwtAuthGuard`, verificação do JWT, `@CurrentUser`, `GetSessionQuery`
  (`GET /api/auth/session`) e `LogoutCommand`: fica para a etapa 6.
- `GetProfileQuery`, `UpdateEmailCommand`, `ChangePasswordCommand` e
  `PasswordChangedEvent`: fica para a etapa 7.
- Cliente HTTP da web e telas de login/registro: etapas 8 e 10.
- `.env.example`, `db:migrate`/`db:seed` e README: etapa 14.
- Recuperação de senha, verificação de e-mail, OAuth, 2FA e limitação de
  tentativas: fora do escopo do plano.

## Decisões tomadas sem consulta

- Escrita antes da entrega da etapa 4 e revisada depois dela: os nomes
  (`UserRepository`, `PrismaUserRepository`, `ZodValidationPipe`,
  `Env`/`ConfigService<Env, true>`, `test/setup-env.ts`, `ApiErrorResponse`)
  conferem com o código entregue, então o escopo e o desenho ficaram iguais.
- A mensagem do 400 continua a do pipe da etapa 4 (`Dados inválidos`); o
  texto do Alert genérico do design ("Verifique os dados informados e tente
  novamente.") é responsabilidade da web (etapa 10), não da api.
- Registro também abre a sessão (grava o cookie), como pede o plano e como
  diz `design/telas/03-registro.md` ("a api já abre a sessão").
- O token é emitido dentro dos handlers por um `SessionTokenService` e
  devolvido ao controller, que só grava o cookie: o controller continua fino
  e a lógica de sessão fica testável no handler.
- `ConflictException` (409) e `UnauthorizedException` (401) do Nest são
  lançadas direto pelos handlers, com as mensagens do design em português;
  o repositório lança um erro de domínio (`EmailAlreadyInUseError`) para o
  `P2002`, como a etapa 4 deixou previsto.
- Mesma mensagem e mesmo status para e-mail inexistente e senha errada, e
  `compare` contra um hash fixo quando o usuário não existe, para não revelar
  quais e-mails estão cadastrados (o registro revela, como exige o design).
- JWT com payload só `{ sub }`, validade de 7 dias igual ao `maxAge` do
  cookie; sem refresh token (fora do escopo de um boilerplate simples).
- Nome do cookie `session`, exportado do `shared` para a web usar no
  `middleware.ts` sem duplicar a string.
- Senha com máximo de 72 caracteres no schema, porque o bcrypt ignora o que
  passa de 72 bytes; e-mail com máximo de 254. Esses limites não aparecem no
  design: violá-los cai no 400 genérico ("Verifique os dados informados...").
- Custo do bcrypt fixo em 10 (padrão do bcryptjs), sem variável de ambiente.
- `PasswordHasher` em `src/common/security/` (e não no `auth`), para a etapa 7
  reutilizá-lo sem dependência circular entre `auth` e `usuario`.
- Resposta `{ user: { id, email } }` sem datas: é o mínimo que a web precisa
  para a top bar; a etapa 6/7 pode ampliar o tipo se o design pedir.
- O log do `UserRegisteredEvent` registra só o id do usuário, para não
  gravar e-mail (dado pessoal) em log.
- O e2e usa o SQLite real migrado por um `globalSetup` do jest com
  `prisma migrate deploy` (CLI já é dev dependency desde a etapa 4) e e-mails
  únicos por caso, em vez de mockar o Prisma, para exercitar o índice único
  de verdade. Se o CLI do Prisma ou o `npm install` estiverem indisponíveis
  no ambiente, a verificação é registrada como inviável, sem contorno.
- O `packages/shared` continua sem runner de testes próprio: os schemas são
  exercitados pelos testes da api (400 no e2e), mesma decisão da etapa 4.
- (Aplicação, lote 1) A reconferência da etapa 4 não encontrou diferenças de
  nomes: `UserRepository`, `PrismaUserRepository`, `ZodValidationPipe`,
  `Env`, `test/setup-env.ts`, `errors.ts` e a migração `init` estão como a
  proposta descreve.
- O `JwtModule.registerAsync` e o `SessionTokenService` já ficam no
  `auth/auth.module.ts` desde a tarefa 3.4; o módulo só passa a importar o
  `UsuarioModule`, registrar handlers/controller e entrar no `AppModule` na
  tarefa 5.2.
- No schema, o "não vazio" do e-mail e da senha de registro aborta as demais
  regras (`abort: true` e `pipe` para o formato), para cada campo trazer uma
  só mensagem, a mesma do design.
- A tradução do `P2002` vale para `create` e `update` (o único índice único
  do `User` é o e-mail), e outros erros do Prisma são repassados sem mudança.
- `bcryptjs` importado como `import * as bcrypt`, que funciona com os tipos
  ESM e UMD do pacote no `module: CommonJS` da api.
- (Aplicação, lote 2) O resultado comum dos dois commands (`{ user, token }`)
  e o `toAuthUser` (que tira o hash) ficam em `src/auth/auth-result.ts`, um
  arquivo a mais que a árvore da proposta, para registro e login não
  duplicarem o tipo nem a conversão.
- Os commands estendem `Command<AuthResult>` do `@nestjs/cqrs` 11, para o
  `CommandBus.execute` devolver o tipo certo no controller sem cast.
- O hash fixo do login é uma constante bcrypt de custo 10
  (`UNKNOWN_USER_PASSWORD_HASH`), sem conta associada, em vez de ser gerado
  na inicialização: não pesa no boot e não depende do `PasswordHasher`.
- O `PasswordHasher` é registrado como provider no `AuthModule` (é quem o usa
  nesta etapa); a etapa 7 decide se ele vira um módulo comum exportado.
- O `test/global-setup.ts` roda `npx --no-install prisma migrate deploy`
  (nunca baixa o CLI) e apaga `prisma/test.db` e `prisma/test.db-journal`
  antes; ambos já estão no `.gitignore` (`*.db`, `*.db-journal`).
- (Aplicação, lote 3) O e2e confere o corpo com `authResponseSchema` e
  `apiErrorResponseSchema` do `shared` (que descartam o campo `error` que o
  Nest acrescenta nas exceções), checa que o corpo de sucesso só tem `user`
  com `id` e `email` e que não contém a senha nem um hash bcrypt, e usa
  e-mails únicos (`Date.now()` + contador) por caso.
- (Aplicação, lote 3) O `npm install` foi negado pelo ambiente também nesta
  etapa; a tarefa 6.3 foi registrada como inviável, sem contorno, e
  build/lint/typecheck/test não rodaram.
