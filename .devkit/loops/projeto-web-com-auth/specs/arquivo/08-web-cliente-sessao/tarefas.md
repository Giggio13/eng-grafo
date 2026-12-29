# Tarefas: Cliente HTTP e sessão no web

## 1. Ponto de partida

- [x] 1.1 Reconferir os contratos de `packages/shared` (`auth.ts`, `users.ts`, `errors.ts`) e as rotas e status de `auth` e `users` na api contra os nomes usados nesta spec

## 2. Cliente HTTP

- [x] 2.1 Criar `apps/web/lib/api/config.ts` com `getApiBaseUrl()` (lê `NEXT_PUBLIC_API_URL`, tira a barra final, padrão `http://localhost:4000/api`)
- [x] 2.2 Criar `apps/web/lib/api/errors.ts` com `ApiError` (`status`, `message`, `issues?`, `isNetworkError`), `isApiError` e a mensagem genérica
- [x] 2.3 Criar `apps/web/lib/api/client.ts` com `apiRequest<T>()`: `credentials: 'include'`, `cache: 'no-store'`, JSON só com corpo, 204 → `undefined`, validação da resposta com o schema e erros normalizados (corpo da api, sem corpo, rede com `status: 0`, `AbortError` relançado)
- [x] 2.4 Escrever `client.test.ts` com fetch mockado cobrindo URL, opções, 204, erros da api, erro sem JSON, resposta fora do schema e falha de rede

## 3. Funções tipadas

- [x] 3.1 Criar `apps/web/lib/api/auth.ts` com `register`, `login`, `logout` e `getSessionUser` (401 → `null`) e o `auth.test.ts`
- [x] 3.2 Criar `apps/web/lib/api/users.ts` com `getProfile`, `updateEmail` e `changePassword` e o `users.test.ts`
- [x] 3.3 Criar `apps/web/lib/api/index.ts` reexportando cliente, erros, `auth` e `users` (sem `session.ts`)

## 4. Sessão no servidor

- [x] 4.1 Criar `apps/web/lib/api/session.ts` com `getSession()` em `cache()` do React: lê o cookie com `await cookies()`, sem cookie → `null`, repassa `Cookie` para `GET /auth/session`, 401 → `null`, outros erros relançados
- [x] 4.2 Escrever `session.test.ts` com `next/headers` e fetch mockados (sem cookie, 200, 401, 500, rede)

## 5. Sessão em client components

- [x] 5.1 Criar `apps/web/lib/api/session-context.tsx` (`'use client'`) com `SessionProvider({ initialUser })` e `useSession()` (`user`, `status`, `refresh`, `setUser`, `signOut`, erro fora do provider)
- [x] 5.2 Escrever `session-context.test.tsx` com testing-library cobrindo usuário inicial sem fetch, `setUser`, `refresh` (inclusive 401), `signOut` (sucesso e erro) e uso fora do provider

## 6. Verificação

- [x] 6.1 Confirmar que não há tela, rota, `middleware.ts` nem dependência nova e que nada fora de `projeto-web/apps/web/` mudou
- [x] 6.2 Inviável nesta sessão: `projeto-web/` continua sem `node_modules` (`npm run test` falha com `turbo: command not found`) e instalar dependências não é permitido; o código foi revisado à mão e a verificação completa fica para o devkit
