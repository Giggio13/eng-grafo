# Sessão, guard e logout

## Por quê

A etapa 5 (entregue) criou `POST /api/auth/register` e `POST /api/auth/login`, que gravam
o JWT (`{ sub: user.id }`, 7 dias) no cookie httpOnly `session`
(`SESSION_COOKIE_NAME` no `packages/shared`), com as opções de
`sessionCookieOptions(nodeEnv)` em `src/auth/session/session-cookie.ts`, o
`SessionTokenService.sign()`, o `toAuthUser` (`src/auth/auth-result.ts`) e o
`JwtModule.registerAsync` no `AuthModule`.
Ninguém ainda **lê** esse cookie: não há verificação do JWT, não há rota
protegida, não há como a web saber quem está logado nem como sair.

Esta etapa fecha o ciclo da sessão na api: um guard que valida o cookie e
injeta o usuário atual, `GET /api/auth/session` para a web descobrir a sessão
(base do `getSession()` da etapa 8 e do layout privado da etapa 11) e
`POST /api/auth/logout` para o "Sair" do menu do usuário. O guard e o
`@CurrentUser` são reutilizados pelas rotas de perfil da etapa 7.

## O que muda

Tudo dentro de `projeto-web/`.

```
packages/shared/src/
└── auth.ts                          # + sessionResponseSchema / SessionResponse
apps/api/
├── src/auth/
│   ├── auth.module.ts               # + handlers novos, guard exportado
│   ├── auth.controller.ts           # + GET auth/session e POST auth/logout
│   ├── session/
│   │   ├── session-token.service.ts       # + verify(token), comentário atualizado
│   │   ├── session-token.service.spec.ts  # novo
│   │   ├── session-cookie.ts              # + clearSessionCookieOptions, comentário atualizado
│   │   └── session-cookie.spec.ts         # + casos do clear
│   ├── guards/
│   │   ├── jwt-auth.guard.ts
│   │   └── jwt-auth.guard.spec.ts
│   ├── decorators/
│   │   ├── current-user.decorator.ts
│   │   └── current-user.decorator.spec.ts
│   ├── queries/
│   │   └── get-session/
│   │       ├── get-session.query.ts
│   │       ├── get-session.handler.ts
│   │       └── get-session.handler.spec.ts
│   └── commands/
│       └── logout/
│           ├── logout.command.ts
│           ├── logout.handler.ts
│           └── logout.handler.spec.ts
└── test/
    └── session.e2e-spec.ts          # ciclo login → session → logout → 401
```

### Contrato no `packages/shared`

- `sessionResponseSchema` = `authResponseSchema` (`{ user: { id, email } }`)
  e o tipo `SessionResponse`. Mesmo formato do login e do registro, para a web
  tratar as três respostas do mesmo jeito.

### Token (`SessionTokenService.verify`)

- `verify(token): Promise<{ userId: string } | null>` usa
  `JwtService.verifyAsync` (secret e algoritmo já configurados na etapa 5).
  Token malformado, assinatura inválida, expirado ou sem `sub` string →
  `null` (nunca lança). Assim o guard não conhece detalhes do `jsonwebtoken`.

### Guard e decorator

- `JwtAuthGuard` (`CanActivate`, injetável):
  1. lê `request.cookies[SESSION_COOKIE_NAME]` (o `cookie-parser` já está no
     `setupApp`); sem cookie → `UnauthorizedException`;
  2. `sessionTokenService.verify(token)`; `null` → 401;
  3. `userRepository.findById(userId)`; usuário apagado → 401;
  4. grava `request.user = toAuthUser(user)` (`AuthUser`, sem hash) e libera.
  Todos os 401 usam a mesma mensagem: "Sessão inválida ou expirada.".
- `@CurrentUser()` (`createParamDecorator`) devolve o `AuthUser` de
  `request.user`. A lógica fica numa função exportada
  (`currentUserFactory(data, ctx)`) para o teste unitário; se o guard não
  rodou (uso indevido), lança `UnauthorizedException`.
- O guard é aplicado por rota com `@UseGuards(JwtAuthGuard)`, não global, para
  não exigir um decorator `@Public()` em `health`, `register`, `login` e
  `logout`. O `AuthModule` exporta `JwtAuthGuard` e `SessionTokenService` para
  o `UsuarioModule` usar na etapa 7 (ou a etapa 7 decide mover o guard, se
  surgir dependência circular).

### Query e command

- `GetSessionQuery(userId)` estende `Query<SessionResponse>` do
  `@nestjs/cqrs` 11 (como os commands da etapa 5 estendem `Command<AuthResult>`),
  para o `QueryBus.execute` tipar a resposta sem cast.
  `GetSessionHandler` (`@QueryHandler`): `userRepository.findById`;
  encontrado → `{ user: toAuthUser(user) }`; não
  encontrado → `UnauthorizedException` com a mesma mensagem do guard.
- `LogoutCommand()` estende `Command<void>` → `LogoutHandler` (`@CommandHandler`): devolve
  `void`. Como a sessão é um JWT sem estado no servidor, não há o que apagar
  no banco; o handler existe para manter a regra "toda operação é command" e
  é o ponto de extensão para quem quiser lista de revogação. Não publica
  evento (o plano só pede events para registro e troca de senha).

### HTTP (`AuthController`)

- `GET /api/auth/session` — `@UseGuards(JwtAuthGuard)`; despacha
  `GetSessionQuery(user.id)` com o `@CurrentUser()`; responde **200** com
  `{ user: { id, email } }`. Sem cookie, cookie inválido ou expirado → **401**
  `{ statusCode, message }`.
- `POST /api/auth/logout` — **público** e idempotente; despacha
  `LogoutCommand`; `res.clearCookie(SESSION_COOKIE_NAME,
  clearSessionCookieOptions(nodeEnv))` via `@Res({ passthrough: true })`;
  `@HttpCode(204)`, sem corpo. Funciona com ou sem cookie válido.
- `clearSessionCookieOptions(nodeEnv)` em `session-cookie.ts`: as mesmas
  `httpOnly`, `sameSite`, `secure` e `path` de `sessionCookieOptions`, **sem**
  `maxAge`/`expires` (o Express 5 do Nest 11 ignora/desaconselha `maxAge` no
  `clearCookie`, e o navegador só remove o cookie se `path` e atributos
  coincidirem). O comentário de `sessionCookieOptions` ("também usadas para
  limpá-lo no logout") e o do `SessionTokenService` ("a verificação fica com
  o guard (etapa 6)") passam a refletir o código.

### Testes

- Unitários:
  - `session-token.service.spec.ts`: token assinado volta com `userId`;
    assinatura de outro segredo, token expirado, lixo e payload sem `sub` →
    `null`;
  - `jwt-auth.guard.spec.ts` (mocks de `SessionTokenService` e
    `UserRepository`, `ExecutionContext` falso): sem cookie, token inválido e
    usuário inexistente → 401; sucesso grava `request.user` sem
    `passwordHash` e retorna `true`;
  - `current-user.decorator.spec.ts`: devolve `request.user`; sem usuário →
    401;
  - `get-session.handler.spec.ts`: usuário encontrado → `{ user }` sem hash;
    não encontrado → 401;
  - `logout.handler.spec.ts`: executa sem erro e sem tocar no repositório;
  - `session-cookie.spec.ts` ganha os casos de `clearSessionCookieOptions`
    (sem `maxAge`, `secure` só em `production`).
- e2e (`session.e2e-spec.ts`, supertest, `AppModule` + `setupApp`, mesmo
  SQLite de teste e `globalSetup` da etapa 5, e-mail único por caso):
  - ciclo: registra → login (200, cookie) → `GET /session` com o cookie →
    200 com `{ user }` igual ao do login → `POST /logout` → 204 e
    `Set-Cookie` com `session=;` expirado (`Expires` no passado), `HttpOnly`
    e `Path=/` → `GET /session` sem cookie (o que o navegador faria) → 401;
  - `GET /session` sem cookie → 401 com `{ statusCode: 401, message }`;
  - `GET /session` com cookie adulterado e com token assinado por outro
    segredo → 401;
  - `POST /logout` sem cookie → 204 (idempotente).

## Critério de pronto

- `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test`
  passam em `projeto-web/` (se o ambiente continuar sem `node_modules`, como
  nas etapas 2 a 5, a verificação é registrada como inviável, sem contorno).
- `GET /api/auth/session` responde 200 com o usuário logado e 401 sem sessão
  válida; `POST /api/auth/logout` responde 204 e expira o cookie `session`.
- O e2e cobre login → session → logout → session 401.
- Guard, decorator, query handler, command handler e `verify` têm teste
  unitário.

## Fora desta etapa

- Rotas de perfil (`GET /api/users/me`, troca de e-mail e de senha) usando o
  guard: fica para a etapa 7.
- `getSession()`, `useSession` e cliente HTTP da web: fica para a etapa 8.
- `middleware.ts`, layout privado e o "Sair" do menu: fica para a etapa 11.
- Refresh token, renovação deslizante da sessão e lista de revogação de JWT:
  fora do escopo do plano (boilerplate simples).

## Decisões tomadas sem consulta

- Escrita antes da entrega da etapa 5 e revisada depois dela: os nomes
  `SESSION_COOKIE_NAME`, `SessionTokenService`, `sessionCookieOptions`,
  `authResponseSchema`/`AuthUser`, `UserRepository.findById`,
  `apiErrorResponseSchema` e o `globalSetup` do jest conferem com o código
  entregue; o escopo ficou igual. Entraram só o reuso do `toAuthUser` e o
  `Query<T>`/`Command<T>` tipados, seguindo o padrão da etapa 5.
- O e2e da sessão fica num arquivo próprio (`session.e2e-spec.ts`), com
  helpers locais (`uniqueEmail`, leitura do `Set-Cookie`) copiados do
  `auth.e2e-spec.ts` em vez de extraídos para um módulo comum, para não
  mexer no teste já entregue da etapa 5.
- `projeto-web/` continua sem `node_modules/` e sem `package-lock.json` (o
  `npm install` foi negado nas etapas 2 a 5); a tarefa de verificação prevê
  registrar a inviabilidade sem contorno, caso persista.
- O guard carrega o usuário do banco (e não só confia no `sub` do JWT), para
  que um usuário removido perca a sessão e para que `@CurrentUser()` entregue
  `{ id, email }` atualizado (o e-mail pode mudar na etapa 7).
- `GetSessionHandler` relê o usuário pelo id em vez de devolver o que o guard
  injetou: a query fica autossuficiente e testável, ao custo de uma leitura a
  mais no SQLite, aceitável num boilerplate.
- Mensagem única "Sessão inválida ou expirada." para todo 401 de sessão, sem
  distinguir ausência, expiração ou adulteração do cookie.
- Guard por rota (`@UseGuards`), não global com `@Public()`: menos mecanismo
  e as rotas públicas já existentes não mudam.
- Logout público, idempotente e com **204** sem corpo: a web consegue sair
  mesmo com o cookie já expirado, e o "Erro ao sair" do design fica só para
  falha de rede ou 5xx.
- `LogoutCommand` sem dados e sem evento: JWT sem estado não tem o que
  revogar; o handler existe para seguir a regra de CQRS do plano.
- O cookie inválido não é limpo pelo guard no 401 (o guard não mexe na
  resposta); quem limpa é o logout ou a expiração natural. A web trata 401
  redirecionando para `/login` (design `04-layout-privado.md`).
- Nenhuma dependência nova: `@nestjs/jwt`, `cookie-parser` e `supertest` já
  entram até a etapa 5.
- Implementação (lote 1): a mensagem "Sessão inválida ou expirada." virou a
  constante `INVALID_SESSION_MESSAGE`, exportada do `jwt-auth.guard.ts` (como o
  `INVALID_CREDENTIALS_MESSAGE` do login) e reutilizada pelo decorator e pelo
  `GetSessionHandler`. O mesmo arquivo exporta `AuthenticatedRequest`
  (`Request` com `user?: AuthUser`), já que o Express não tipa `request.user`
  sem o passport.
- `sessionCookieOptions` passou a ser `clearSessionCookieOptions` + `maxAge`,
  para os atributos das duas nunca divergirem.
- `verify` também devolve `null` para `sub` vazio. No teste, o token
  expirado é assinado com `expiresIn: -60`.
- Os testes do lote 1 não foram executados nesta sessão: `projeto-web/` segue
  sem `node_modules/` (sem `npm install`, como nas etapas 2 a 5). A
  verificação completa fica para a tarefa 6.3.
- Implementação (lote 2): `LogoutHandler.execute(_command)` não é `async` e
  devolve `Promise.resolve()`, porque não há nada a aguardar. O parâmetro
  prefixado com `_` segue o `argsIgnorePattern` do ESLint e mantém a
  assinatura do `ICommandHandler`. O spec injeta um `UserRepository` falso
  só para provar que ele não é tocado.
- `JwtAuthGuard` entrou como provider do `AuthModule` (além de exportado), para
  o `@UseGuards` do `AuthController` resolver o guard pelo injetor do próprio
  módulo.
- No e2e, o cookie adulterado troca o **primeiro** caractere da assinatura do
  JWT: o último pode cair nos bits de padding do base64url. O teste também
  manda `session=lixo`. O token de outro segredo usa o id de um usuário real,
  para garantir que o 401 vem da assinatura e não da falta do usuário.
- O e2e do logout sem cookie também confere que a resposta traz o
  `Set-Cookie` de limpeza, porque o `clearCookie` roda sempre.
- Tarefa 6.3 inviável nesta sessão pelo mesmo motivo das etapas 2 a 5: não há
  `node_modules/` nem autorização para instalar. Os comandos não foram
  executados.
- Tarefa 6.4: só existem as rotas `GET /api/health`,
  `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/session`
  e `POST /api/auth/logout`, e todo usuário que sai na resposta passa por
  `toAuthUser`. O repositório não é git (não dá para usar `git status`). Nesta
  sessão só houve escrita em `projeto-web/apps/api` e na pasta desta spec.
