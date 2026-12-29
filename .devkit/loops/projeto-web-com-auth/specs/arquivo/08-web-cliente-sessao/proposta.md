# Cliente HTTP e sessão no web

## Por quê

A api já tem registro, login, sessão e logout (etapas 5 e 6) e as rotas de
perfil (etapa 7), mas o `apps/web` ainda é só a página placeholder
com um `Card` do `packages/ui`: não há como chamar a api. As telas de login e
registro (etapa 10), o layout privado (etapa 11) e o perfil (etapa 12)
precisam de um caminho único para falar com a api, com os mesmos contratos do
`packages/shared`, e de uma forma de saber quem está logado tanto no servidor
(layout privado) quanto em client components (top bar, formulários).

O ponto de partida já oferece:

- em `@projeto-web/shared`: `registerRequestSchema`, `loginRequestSchema`,
  `authResponseSchema`, `sessionResponseSchema`, `AuthUser`,
  `SESSION_COOKIE_NAME` (`'session'`), `apiErrorResponseSchema`
  (`{ statusCode, message, issues? }`) e `ValidationIssue`; em `users.ts` (etapa 7) `profileResponseSchema`
  (`{ user: { id, email, createdAt, updatedAt } }`), `updateEmailRequestSchema`,
  `changePasswordRequestSchema` e os tipos `ProfileResponse`,
  `UpdateEmailRequest` e `ChangePasswordRequest`;
- na api: `POST /api/auth/register` (201) e `POST /api/auth/login` (200)
  devolvem `{ user }` e gravam o cookie; `GET /api/auth/session` devolve
  `{ user }` ou 401 "Sessão inválida ou expirada."; `POST /api/auth/logout`
  é público, idempotente e devolve 204 sem corpo; `GET /api/users/me` e
  `PATCH /api/users/me/email` devolvem `{ user }` do perfil e
  `PATCH /api/users/me/password` devolve 204; CORS só para `WEB_ORIGIN`
  com `credentials: true`;
- no web: Next 16 (App Router), React 19, vitest 5 com jsdom e
  `@testing-library/react`, alias `@/*` no `tsconfig.json`, o `shared`
  consumido pelo `dist` (o turbo já roda `^build` antes de `test`,
  `typecheck` e `lint`).

## O que muda

Tudo dentro de `projeto-web/apps/web/`. Nenhuma tela nova, nenhuma rota nova
e nenhuma dependência nova.

```
apps/web/lib/api/
├── config.ts            # getApiBaseUrl(): NEXT_PUBLIC_API_URL sem barra final
├── errors.ts            # ApiError e mensagem genérica de falha
├── client.ts            # apiRequest<T>(): fetch + credentials + erros normalizados
├── auth.ts              # register, login, logout, getSessionUser (client side)
├── users.ts             # getProfile, updateEmail, changePassword
├── index.ts             # reexporta o que é seguro para client e server
├── session.ts           # getSession() server-side (next/headers)
├── session-context.tsx  # 'use client': SessionProvider e useSession
├── client.test.ts
├── auth.test.ts
├── users.test.ts
├── session.test.ts
└── session-context.test.tsx
```

### Base da api (`config.ts`)

- `getApiBaseUrl()` lê `process.env.NEXT_PUBLIC_API_URL` e remove a barra
  final. O valor **inclui** o prefixo `/api` (ex.: `http://localhost:4000/api`),
  e os caminhos do cliente são relativos a ele (`/auth/login`, `/users/me`).
- Sem a variável, usa `http://localhost:4000/api` (as portas fixas do plano),
  para o boilerplate rodar sem configuração em desenvolvimento. O
  `.env.example` do web fica para a etapa 14.

### Cliente (`client.ts` e `errors.ts`)

- `apiRequest<T>(path, options)` com `method`, `body` (objeto serializado em
  JSON, com `Content-Type: application/json` só quando há corpo), `headers`
  extras, `schema` zod da resposta e `signal`.
- Sempre `credentials: 'include'` (o cookie httpOnly vai e volta pelo
  navegador) e `cache: 'no-store'` (respostas de sessão nunca entram no cache
  de dados do Next).
- Sucesso: 204 (ou corpo vazio) → `undefined`; com corpo, o JSON é validado
  com o `schema` informado (`safeParse`); resposta fora do contrato →
  `ApiError` com o status recebido e a mensagem genérica.
- Erros normalizados em `ApiError extends Error`, com `status: number`,
  `message: string` e `issues?: ValidationIssue[]`:
  - resposta não-2xx com corpo que passa em `apiErrorResponseSchema` → status,
    `message` e `issues` da api (as mensagens da api já são as do design);
  - resposta não-2xx sem corpo válido → status da resposta e mensagem
    genérica;
  - falha de rede (o `fetch` rejeita) → `status: 0` e mensagem genérica;
    `AbortError` é relançado como está, para quem cancelou tratar.
- Utilitários: `isApiError(e)` e `ApiError.isNetworkError` (`status === 0`).
- Mensagem genérica: "Não foi possível falar com o servidor. Tente novamente
  em instantes." Cada tela continua livre para trocar o texto conforme o
  design (ex.: "Não foi possível entrar agora…" na etapa 10); o cliente não
  conhece telas.

### Funções tipadas (`auth.ts` e `users.ts`)

| Função | Chamada | Retorno |
| --- | --- | --- |
| `register(body: RegisterRequest)` | `POST /auth/register` | `AuthResponse` |
| `login(body: LoginRequest)` | `POST /auth/login` | `AuthResponse` |
| `logout()` | `POST /auth/logout` | `void` |
| `getSessionUser()` | `GET /auth/session` | `AuthUser \| null` (401 → `null`) |
| `getProfile()` | `GET /users/me` | `ProfileResponse` |
| `updateEmail(body: UpdateEmailRequest)` | `PATCH /users/me/email` | `ProfileResponse` |
| `changePassword(body: ChangePasswordRequest)` | `PATCH /users/me/password` | `void` |

- Os tipos e os schemas de resposta vêm do `@projeto-web/shared`; o cliente
  não redeclara contratos. O corpo não é revalidado antes do envio: a
  validação de formulário com os mesmos schemas é das telas (etapas 10 e 12)
  e a api valida de novo.
- Os nomes de `users.ts` são os entregues pela etapa 7 no `shared` (conferidos
  contra o código atual).

### `getSession()` server-side (`session.ts`)

- Para Server Components, layouts e route handlers. Lê o cookie
  `SESSION_COOKIE_NAME` com `await cookies()` de `next/headers`.
- Sem cookie → `null`, sem chamar a api.
- Com cookie → `GET {base}/auth/session` pelo `apiRequest`, repassando
  `Cookie: session=<valor>` no cabeçalho, `cache: 'no-store'`.
- 200 → `AuthUser`; 401 → `null`; qualquer outro erro (rede, 5xx) é
  relançado como `ApiError`, para não confundir api fora do ar com "não
  logado" (o tratamento visual fica com o Next e com a etapa 11).
- Embrulhado em `cache()` do React, para várias chamadas na mesma
  renderização (layout + página) fazerem uma única requisição.
- O arquivo não é importado por client components nem reexportado no
  `index.ts` (depende de `next/headers`).

### Contexto e hook (`session-context.tsx`)

- `'use client'`. `SessionProvider({ initialUser, children })` recebe o
  usuário que o servidor já leu com `getSession()` (ou `null`), sem refazer a
  requisição na montagem.
- `useSession()` devolve `{ user, status, refresh, setUser, signOut }`:
  - `status`: `'authenticated'` ou `'unauthenticated'`, derivado de `user`;
  - `refresh()`: chama `getSessionUser()` e atualiza o `user` (401 →
    `null`); erros de rede sobem para quem chamou e não apagam o usuário;
  - `setUser(user)`: atualização local, para o login, o registro e a troca
    de e-mail refletirem na hora (top bar, etapa 12);
  - `signOut()`: chama `logout()` e zera o `user`; em erro, mantém o usuário
    e relança (o Alert "Não foi possível sair agora." é da etapa 11).
- `useSession()` fora do provider lança um erro claro em inglês
  ("useSession must be used within a SessionProvider").
- O provider **não** é montado em nenhum layout nesta etapa: o layout
  privado (etapa 11) o monta com o resultado de `getSession()`. Montá-lo no
  layout raiz deixaria todas as páginas públicas dinâmicas.

### Testes (vitest, fetch mockado)

- `fetch` substituído com `vi.stubGlobal('fetch', vi.fn())` e restaurado com
  `vi.unstubAllGlobals()`; `NEXT_PUBLIC_API_URL` controlado com
  `vi.stubEnv`.
- `client.test.ts`: URL montada com a base (com e sem barra final, e o
  padrão sem variável); `credentials: 'include'`, `cache: 'no-store'`,
  `Content-Type` só com corpo; 204 → `undefined`; erro com corpo da api →
  `ApiError` com status, mensagem e `issues`; erro sem corpo JSON → mensagem
  genérica; resposta fora do schema → `ApiError`; `fetch` rejeitado →
  `status: 0`.
- `auth.test.ts` e `users.test.ts`: método, caminho e corpo de cada função;
  `getSessionUser` com 401 → `null` e com 500 → lança.
- `session.test.ts`: `next/headers` mockado com `vi.mock`; sem cookie não
  chama `fetch`; com cookie repassa `Cookie: session=…`; 200 → usuário,
  401 → `null`, 500 e rede → lança.
- `session-context.test.tsx`: `initialUser` exposto sem chamar `fetch`;
  `status` coerente; `setUser`, `refresh` (inclusive 401 → deslogado) e
  `signOut` (sucesso zera; erro mantém e relança); hook fora do provider
  lança.

## Critério de pronto

- Da pasta `projeto-web/`, `npm run build`, `npm run lint`,
  `npm run typecheck` e `npm run test` passam (se o ambiente continuar sem
  `node_modules`, como nas etapas anteriores, a verificação é registrada como
  inviável, sem contorno).
- Toda chamada à api do web passa por `apiRequest`, com `credentials:
  'include'` e base em `NEXT_PUBLIC_API_URL`.
- Os erros chegam às telas sempre como `ApiError` (status, mensagem,
  `issues` opcionais), inclusive falha de rede.
- `getSession()` repassa o cookie e devolve `AuthUser | null`;
  `useSession()` funciona dentro do `SessionProvider`.
- Nenhuma tela, rota, `middleware.ts` ou dependência nova; nada fora de
  `projeto-web/apps/web/` muda.

## Fora desta etapa

- Telas de login e registro, redirecionamento de quem já está logado: fica
  para a etapa 10.
- `middleware.ts`, layout `(privado)` que chama `getSession()` e monta o
  `SessionProvider`, top bar e "Sair": fica para a etapa 11.
- Formulários de perfil e atualização da top bar com o novo e-mail: fica para
  a etapa 12.
- `.env.example` do web e script `dev` da raiz: fica para a etapa 14.
- Renovação automática de token, retentativas e interceptadores: fora do
  escopo do plano.

## Decisões tomadas sem consulta

- A proposta foi esboçada antes da entrega da etapa 7 e revisada depois do
  arquivamento dela: nomes do `shared` (`ProfileResponse`,
  `UpdateEmailRequest`, `ChangePasswordRequest`, `profileResponseSchema`) e
  status das rotas (`PATCH /users/me/password` → 204) conferem com o código.
- O cliente de perfil entra já nesta etapa (e não na 12), porque o plano
  define `lib/api` como o cliente único tipado com os DTOs do shared; a
  etapa 12 só o consome.
- `NEXT_PUBLIC_API_URL` inclui o prefixo `/api`, com padrão
  `http://localhost:4000/api` quando ausente; o `.env.example` fica para a
  etapa 14.
- Respostas de sucesso são validadas com os schemas zod do shared (o mesmo
  contrato dos dois lados); falha de validação vira `ApiError`.
- Falha de rede é `ApiError` com `status: 0`, para as telas tratarem um único
  tipo de erro; `AbortError` não é convertido.
- `getSession()` devolve `null` só para "sem cookie" e 401; rede e 5xx
  lançam, para não deslogar o usuário quando a api está fora do ar.
- `getSession()` usa `cache()` do React para deduplicar por renderização, sem
  o pacote `server-only` (não está na lista de pacotes permitidos); a
  separação fica por arquivo e por não ser reexportado no `index.ts`.
- `SessionProvider` recebe o usuário inicial do servidor e não é montado em
  nenhum layout nesta etapa, para não tornar dinâmicas as páginas públicas
  nem antecipar a etapa 11.
- Sem dependência nova: `zod` chega pelo `@projeto-web/shared` (os schemas já
  vêm prontos de lá) e os testes usam só vitest e testing-library, já
  instalados.
- `apiRequest` tem duas assinaturas: com `schema` devolve `Promise<T>` e,
  sem `schema`, `Promise<void>` (o corpo de sucesso é ignorado). Com `schema`,
  um 204 ou corpo vazio não passa no contrato e vira `ApiError` com a
  mensagem genérica, em vez de devolver `undefined` tipado como `T`.
- O tipo do `schema` é estrutural (`ResponseSchema<T>`, só `safeParse`), para
  o web não importar `zod` diretamente (ele não é dependência do web; os
  schemas chegam prontos do `@projeto-web/shared`).
- `getApiBaseUrl()` trata `NEXT_PUBLIC_API_URL` vazia como ausente e remove
  todas as barras finais. Além de `getApiBaseUrl`, `config.ts` exporta
  `DEFAULT_API_BASE_URL` e `errors.ts` exporta `GENERIC_ERROR_MESSAGE`, para
  os testes e as telas não repetirem os literais.
- Falha ao ler o corpo da resposta (stream interrompido) é tratada como falha
  de rede (`status: 0`); `AbortError` é reconhecido pelo `name` (o
  `DOMException` do jsdom nem sempre herda de `Error`) e relançado.
- O cliente envia `Accept: application/json` em toda requisição; os
  cabeçalhos extras de quem chama vêm por último e podem sobrescrevê-lo.
- 1.1 conferido: nomes do `shared` batem com a spec; na api, `POST
  /auth/register` (201, padrão do `@Post`), `POST /auth/login` (200), `GET
  /auth/session`, `POST /auth/logout` (204), `GET /users/me`, `PATCH
  /users/me/email` e `PATCH /users/me/password` (204), com prefixo global
  `/api`. As mensagens usadas nos testes (409 e senha atual incorreta) são as
  de `apps/api/src/usuario/user-messages.ts`.
- Lote 1: o ambiente continua sem `node_modules` em `projeto-web/`, então
  vitest, tsc e eslint não puderam rodar nesta sessão; o código foi revisado
  à mão contra o `tsconfig` (strict) e o ESLint (`recommended`). A
  verificação completa fica para a tarefa 6.2.
- Lote 2: `getSession()` reaproveita o `apiRequest` com o cabeçalho
  `Cookie: session=<valor>` (cookie vazio conta como ausente) e trata o 401
  como em `getSessionUser()`, sem chamá-la, porque precisa do cabeçalho extra.
- `refresh()` devolve o usuário lido (`AuthUser | null`), além de atualizar o
  estado, para quem chama decidir o próximo passo sem esperar a renderização.
- Os testes do contexto usam `renderHook` do testing-library (o hook é a API
  pública); o erro fora do provider é verificado com `console.error`
  silenciado.
- 6.1 conferido: só arquivos novos em `apps/web/lib/api/`; nenhuma tela,
  rota, `middleware.ts` ou dependência nova; `package.json` do web intocado.
- 6.2: o ambiente continua sem `node_modules` (`npm run test` falha com
  `turbo: command not found`); build, lint, typecheck e test não rodaram
  nesta sessão e ficam para a verificação do devkit.
