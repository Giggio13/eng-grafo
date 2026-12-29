# Tarefas: Sessão, guard e logout

## 1. Contrato

- [x] 1.1 Adicionar `sessionResponseSchema` (igual ao `authResponseSchema`) e o tipo `SessionResponse` em `packages/shared/src/auth.ts`

## 2. Sessão e cookie

- [x] 2.1 Adicionar `verify(token)` ao `SessionTokenService` (devolve `{ userId }` ou `null`, nunca lança) e atualizar o comentário da classe
- [x] 2.2 Escrever `session-token.service.spec.ts` (token válido → `userId`; outro segredo, expirado, lixo e sem `sub` → `null`)
- [x] 2.3 Adicionar `clearSessionCookieOptions(nodeEnv)` em `session-cookie.ts` (sem `maxAge`), ajustar o comentário de `sessionCookieOptions` e incluir os casos no `session-cookie.spec.ts`

## 3. Guard e decorator

- [x] 3.1 Criar `JwtAuthGuard` (cookie → `verify` → `findById` → `request.user = toAuthUser(user)`, 401 "Sessão inválida ou expirada.")
- [x] 3.2 Escrever `jwt-auth.guard.spec.ts` (sem cookie, token inválido, usuário inexistente → 401; sucesso grava `request.user` sem hash e retorna `true`)
- [x] 3.3 Criar `@CurrentUser()` com `currentUserFactory` exportada e `current-user.decorator.spec.ts` (devolve `request.user`; ausente → 401)

## 4. Query e command

- [x] 4.1 Criar `GetSessionQuery` (`Query<SessionResponse>`) e `GetSessionHandler` (usuário → `{ user }` sem hash, ausente → 401) com `get-session.handler.spec.ts`
- [x] 4.2 Criar `LogoutCommand` (`Command<void>`) e `LogoutHandler` (sem estado, sem evento) com `logout.handler.spec.ts`

## 5. HTTP

- [x] 5.1 Adicionar ao `AuthController` o `GET auth/session` (`@UseGuards(JwtAuthGuard)` + `@CurrentUser` + `QueryBus`, 200)
- [x] 5.2 Adicionar ao `AuthController` o `POST auth/logout` (público, `CommandBus`, `clearCookie` com `clearSessionCookieOptions`, 204 sem corpo)
- [x] 5.3 Registrar `GetSessionHandler`, `LogoutHandler` e `JwtAuthGuard` no `AuthModule` e exportar `JwtAuthGuard` e `SessionTokenService` para a etapa 7

## 6. Testes e2e e verificação

- [x] 6.1 Escrever `test/session.e2e-spec.ts` com o ciclo registro → login → session 200 (mesmo `user`) → logout 204 com `Set-Cookie` expirado, `HttpOnly` e `Path=/` → session sem cookie 401
- [x] 6.2 Completar o e2e: session sem cookie, com cookie adulterado e com token de outro segredo → 401 com `{ statusCode, message }`; logout sem cookie → 204
- [x] 6.3 ~~Rodar `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test` em `projeto-web/` e corrigir até passarem~~ **Inviável nesta sessão:** `projeto-web/` continua sem `node_modules/` e sem `package-lock.json`, e as regras do loop não autorizam o `npm install`. Por isso nenhum dos quatro comandos roda (faltam `turbo`, `tsc`, `eslint` e `jest`). Sem contorno: a verificação fica com o devkit. Foi feita só uma revisão manual de tipos, imports e regras do ESLint (`argsIgnorePattern: '^_'`).
- [x] 6.4 Confirmar que as rotas são só `health`, `register`, `login`, `session` e `logout`, que nenhuma resposta expõe o hash e que nada fora de `projeto-web/` foi alterado
