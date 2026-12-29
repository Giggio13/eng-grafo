# Infraestrutura CQRS e persistência

## Por quê

A etapa 2 deixou o `apps/api` (`@projeto-web/api`) como um Nest 11 mínimo:
`AppModule` só com o `HealthModule`, `setupApp(app)` em `src/setup-app.ts`
aplicando o prefixo global `api`, `main.ts` escutando em `PORT ?? 4000` e um
teste e2e de `GET /api/health`. Não há CQRS, configuração validada, banco,
CORS nem leitura de cookies, e o `packages/shared` ainda exporta só `{}`.
Nas etapas 2 e 3 o `npm install` foi negado pelo ambiente (o devkit roda o
agente com `Bash(npm install:*)` bloqueado): continuam sem existir
`node_modules/` e `package-lock.json` em `projeto-web/`. A etapa 3 já foi
entregue e mexeu só em `packages/ui` e `apps/web`: `apps/api`,
`packages/shared` e o `.gitignore` estão como a etapa 2 os deixou.

As etapas 5 a 7 (registro/login, sessão/logout e perfil) dependem de uma base
comum: barramentos de command/query/event, variáveis de ambiente confiáveis
(o `JWT_SECRET` em especial), a tabela de usuários, um repositório para lê-la
e gravá-la, validação de entrada com os schemas zod do `shared` e o cookie da
sessão chegando ao Nest com CORS liberado para a web. Esta etapa monta essa
base uma única vez, sem nenhum endpoint de negócio.

## O que muda

Tudo dentro de `projeto-web/` (esta etapa não toca em `packages/ui` nem em
`apps/web`).

```
apps/api/
├── package.json                  # novas deps, scripts prisma, setupFiles do jest
├── prisma/
│   ├── schema.prisma             # datasource sqlite + modelo User
│   └── migrations/
│       ├── migration_lock.toml
│       └── <timestamp>_init/migration.sql
├── src/
│   ├── main.ts                   # porta vinda do ConfigService
│   ├── setup-app.ts              # prefixo, CORS com credentials, cookie-parser
│   ├── app.module.ts             # ConfigModule, CqrsModule, PrismaModule, UsuarioModule, HealthModule
│   ├── config/
│   │   ├── env.schema.ts         # schema zod das variáveis + validateEnv()
│   │   └── env.schema.spec.ts
│   ├── common/pipes/
│   │   ├── zod-validation.pipe.ts
│   │   └── zod-validation.pipe.spec.ts
│   ├── prisma/
│   │   ├── prisma.module.ts      # @Global, exporta PrismaService
│   │   └── prisma.service.ts
│   └── usuario/
│       ├── usuario.module.ts     # sem controllers; exporta UserRepository
│       ├── user.ts               # tipo de domínio User
│       ├── user.repository.ts    # classe abstrata (token de injeção)
│       ├── prisma-user.repository.ts
│       └── prisma-user.repository.spec.ts
└── test/
    ├── setup-env.ts              # variáveis de ambiente dos testes
    └── health.e2e-spec.ts        # + casos de CORS
packages/shared/
├── package.json                  # + zod
└── src/
    ├── index.ts                  # re-exporta errors
    └── errors.ts                 # contrato de erro de validação
```

### Configuração (`@nestjs/config` + zod)

- `ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv })`
  lê o `.env` do `apps/api` (quando existir) e as variáveis do processo.
- `env.schema.ts` define com zod:
  - `NODE_ENV`: `development | test | production`, padrão `development`;
  - `PORT`: inteiro positivo (coerção de string), padrão `4000`;
  - `JWT_SECRET`: string obrigatória com no mínimo 32 caracteres, sem padrão;
  - `DATABASE_URL`: string obrigatória iniciada por `file:` (SQLite);
  - `WEB_ORIGIN`: URL válida, padrão `http://localhost:3000`.
- `validateEnv(config)` devolve o objeto tipado (`Env`) ou lança `Error` com a
  lista legível das variáveis inválidas; a api não sobe com env inválido.
- O restante do código lê as variáveis por `ConfigService<Env, true>`, nunca
  por `process.env` direto (exceto o `test/setup-env.ts`).

### CQRS

- `CqrsModule.forRoot()` no `AppModule`, deixando `CommandBus`, `QueryBus` e
  `EventBus` disponíveis para os módulos das etapas 5 a 7. Nenhum command,
  query ou event é criado nesta etapa.

### Persistência (Prisma + SQLite)

- `prisma/schema.prisma` com `provider = "sqlite"`, `url = env("DATABASE_URL")`,
  gerador `prisma-client-js` e o modelo:

  ```prisma
  model User {
    id           String   @id @default(cuid())
    email        String   @unique
    passwordHash String
    createdAt    DateTime @default(now())
    updatedAt    DateTime @updatedAt

    @@map("users")
  }
  ```

- Migração inicial versionada em `prisma/migrations/` (gerada com
  `prisma migrate diff --from-empty --to-schema-datamodel` quando o CLI
  estiver instalado; sem ele, escrita à mão no formato exato que o Prisma 6
  gera para SQLite — ver decisões), sem banco persistido no repositório.
- `PrismaService extends PrismaClient implements OnModuleDestroy`
  (`$disconnect` no destroy; conexão preguiçosa, ver decisões).
  `PrismaModule` é `@Global()` e exporta o `PrismaService`.
- Scripts do `apps/api`: `postinstall: prisma generate`, `build:
  prisma generate && nest build` e `prisma:generate`. Os scripts `db:migrate`
  e `db:seed` são da etapa 14.
- `projeto-web/.gitignore` passa a ignorar `*.db` e `*.db-journal`.

### Módulo `usuario` e repositório

- `user.ts`: `interface User { id; email; passwordHash; createdAt; updatedAt }`,
  desacoplada dos tipos gerados pelo Prisma.
- `user.repository.ts`: `abstract class UserRepository` com
  `findById(id)`, `findByEmail(email)` (ambos `Promise<User | null>`),
  `create({ email, passwordHash })` e `update(id, { email?, passwordHash? })`
  (ambos `Promise<User>`). A classe abstrata serve de token de injeção.
- `PrismaUserRepository` implementa com `prisma.user.*`; o e-mail é gravado e
  buscado normalizado (`trim().toLowerCase()`).
- `UsuarioModule` registra `{ provide: UserRepository, useClass:
  PrismaUserRepository }` e o exporta. Sem controllers, commands, queries nem
  events (ficam para a etapa 7; o `auth` é da etapa 5).

### Validação com zod (`ZodValidationPipe`)

- `common/pipes/zod-validation.pipe.ts`: `new ZodValidationPipe(schema)`
  implementa `PipeTransform`, faz `schema.safeParse(value)` e devolve o valor
  já parseado. Em caso de erro lança `BadRequestException` com o corpo
  `{ statusCode: 400, message: 'Dados inválidos', issues: [{ path, message }] }`.
- Uso previsto nas próximas etapas: `@Body(new ZodValidationPipe(registerSchema))`,
  com os schemas importados de `@projeto-web/shared`.
- `packages/shared/src/errors.ts` exporta `validationIssueSchema`,
  `apiErrorResponseSchema` e os tipos `ValidationIssue` e `ApiErrorResponse`,
  para a web interpretar os erros da api pelo mesmo contrato.

### HTTP: CORS e cookies

- `setupApp(app)` passa a: aplicar o prefixo `api`; `app.enableCors({ origin:
  WEB_ORIGIN, credentials: true })` lendo o `ConfigService`; `app.use(cookieParser())`.
  O `main.ts` lê `PORT` do `ConfigService`.

### Testes

- `env.schema.spec.ts`: env válido com padrões aplicados; falha sem
  `JWT_SECRET`, com segredo curto, com `DATABASE_URL` fora de `file:` e com
  `WEB_ORIGIN` inválida.
- `zod-validation.pipe.spec.ts`: devolve o valor parseado; lança 400 com
  `issues` no formato do `shared`.
- `prisma-user.repository.spec.ts`: `PrismaService` mockado; verifica as
  chamadas de `findUnique`, `create` e `update`, a normalização do e-mail e o
  retorno `null` quando não encontra.
- `test/setup-env.ts` (via `setupFiles` do jest) define `NODE_ENV=test`,
  `JWT_SECRET` de teste, `DATABASE_URL=file:./test.db` e `WEB_ORIGIN`.
- `health.e2e-spec.ts`: o caso existente continua passando com o `AppModule`
  completo; novo caso verifica que uma requisição com `Origin` igual a
  `WEB_ORIGIN` recebe `Access-Control-Allow-Origin` e
  `Access-Control-Allow-Credentials: true`, e que outra origem não recebe.

### Dependências novas

- `apps/api`: `@nestjs/cqrs` (^11), `@nestjs/config` (^4), `@prisma/client`
  (^6), `cookie-parser` (^1.4), `zod` (^4); dev: `prisma` (^6),
  `@types/cookie-parser` (só tipos do pacote permitido `cookie-parser`).
- `packages/shared`: `zod` (^4).

## Critério de pronto

- `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test`
  passam na pasta `projeto-web/`.
- A api recusa subir com env inválido e, com env válido, responde
  `GET /api/health` com CORS restrito à `WEB_ORIGIN` e `credentials`.
- Existe o modelo `User` com a migração inicial e o `UserRepository` injetável
  exportado pelo `UsuarioModule`, coberto por teste.
- Nenhum endpoint além de `/api/health`.

## Fora desta etapa

- `auth` (registro, login, JWT, cookie de sessão, bcrypt): etapa 5.
- `JwtAuthGuard`, `@CurrentUser`, sessão e logout: etapa 6.
- Commands/queries/events e controller do `usuario`: etapa 7.
- `.env.example` dos apps, `dev` da raiz, `db:migrate`/`db:seed` e README:
  etapa 14.
- Tradução do erro de e-mail duplicado (Prisma `P2002`) para erro de
  aplicação: etapa 5 (registro), reaproveitado na etapa 7.

## Decisões tomadas sem consulta

- Prisma fixado em `^6` (gerador clássico `prisma-client-js`, `url` no
  `schema.prisma`), mesmo que a 7.x já exista: a 7 exige driver adapter para
  SQLite (`@prisma/adapter-*`, fora da lista do plano) e `prisma.config.ts`.
  Mesmo critério da etapa 2 ao fixar Nest 11 e TypeScript 5.9.
- O "ValidationPipe com schemas zod" é um `ZodValidationPipe` próprio, por
  parâmetro: o `ValidationPipe` nativo do Nest depende de `class-validator` e
  `class-transformer`, fora da lista. Não há pipe global porque cada rota
  valida contra o seu schema do `shared`.
- O formato do erro 400 (`statusCode`, `message`, `issues[]`) é definido aqui
  e publicado no `shared`, para web e api usarem o mesmo contrato.
- `NODE_ENV` entra na validação além das quatro variáveis do plano, porque o
  `Secure` do cookie em produção (etapa 5) depende dele. `PORT` e `WEB_ORIGIN`
  têm padrão (4000 e `http://localhost:3000`); `JWT_SECRET` e `DATABASE_URL`
  são obrigatórios, para nenhum segredo ter valor embutido no código.
- `JWT_SECRET` exige no mínimo 32 caracteres, para evitar segredos triviais.
- `PrismaService` não chama `$connect` no `onModuleInit`: o Prisma conecta de
  forma preguiçosa na primeira consulta. Assim o e2e de health e os testes
  sem banco não dependem de um arquivo SQLite migrado.
- `.env.example` fica para a etapa 14 (o plano o atribui a ela); até lá, as
  variáveis estão documentadas nesta proposta e no `env.schema.ts`, e os
  testes usam o `test/setup-env.ts`.
- `prisma generate` roda no `postinstall` e no `build` do `apps/api`, sem
  alterar o `turbo.json`, para que `typecheck` e `test` encontrem o client
  gerado logo após o `npm install`.
- Repositório como classe abstrata usada como token (em vez de string/symbol),
  com o tipo `User` próprio do domínio; métodos limitados ao necessário para
  as etapas 5 a 7 (`findById`, `findByEmail`, `create`, `update`).
- E-mail normalizado (`trim` + minúsculas) no repositório, para a unicidade
  não depender de maiúsculas; a validação de formato fica nos schemas do
  `shared` das etapas 5 e 7.
- Tabela mapeada como `users` (`@@map`) e id `cuid()` em string.
- As pastas `commands/`, `queries/` e `events/` do `usuario` não são criadas
  vazias (o git não versiona pastas vazias); nascem na etapa 7.
- Instalação: o plano autoriza os pacotes da lista, então a verificação roda
  `npm install` em `projeto-web/`. Se o ambiente negar de novo (como na etapa
  2), nada é contornado: a tarefa é registrada como inviável, com a causa.
- Conferido contra o código após a entrega da etapa 3: ela não alterou
  `apps/api`, `packages/shared`, `.gitignore` nem criou lockfile, então a
  proposta segue válida sem ajustes de escopo.
- Se o CLI do Prisma não estiver disponível (sem `npm install`), o
  `migration.sql` e o `migration_lock.toml` são escritos à mão reproduzindo a
  saída do Prisma 6 para SQLite (`CREATE TABLE "users"` com `DATETIME`,
  `DEFAULT CURRENT_TIMESTAMP` e `CREATE UNIQUE INDEX "users_email_key"`);
  quem tiver o CLI confere com `prisma migrate diff` na etapa 14.
- O `packages/shared` ganha só tipos/schemas de erro nesta etapa; seu script
  `test` continua o placeholder (os schemas são exercitados pelo teste do
  `ZodValidationPipe` na api), para não adicionar runner de testes ao pacote.
- Sem `node_modules/` (o `npm install` só roda na tarefa 6.3), o CLI do Prisma
  não estava disponível no lote 1: a migração foi escrita à mão em
  `prisma/migrations/20261027000000_init/` (timestamp da data da entrega) com
  o `migration_lock.toml` padrão do Prisma para `provider = "sqlite"`.
- O `env.schema.spec.ts` cobre também `NODE_ENV` desconhecido e `PORT` não
  numérica, além dos casos listados, e a coerção de `PORT` vinda como string.
- `ValidationIssue.path` é um array de `string | number` (o mesmo formato do
  `issue.path` do zod, ex.: `['items', 0, 'name']`); chaves `symbol`, que não
  existem em JSON, são convertidas para string. `issues` é opcional no
  `apiErrorResponseSchema`, para o mesmo contrato servir a erros sem detalhes
  de campo (401, 404, 409 das próximas etapas).
- `UserRepository.update` só envia ao Prisma os campos informados (nenhum
  `undefined` explícito), e os tipos de entrada `CreateUserData` e
  `UpdateUserData` ficam em `user.repository.ts`, junto da porta.
- O teste do repositório monta o provider pelo token `UserRepository` num
  `TestingModule` com o `PrismaService` substituído por `useValue`, conferindo
  também a ligação token → `PrismaUserRepository`.
- `setupApp` lê `WEB_ORIGIN` do `ConfigService` via `app.get`, então todo
  chamador (o `main.ts` e os e2e) precisa do `ConfigModule` carregado, o que o
  `AppModule` já garante. `test/setup-env.ts` atribui as variáveis de forma
  fixa (sem `??=`) para os testes não variarem conforme o shell de quem roda.
- Lote 2 escrito sem `node_modules/` (o `npm install` é da tarefa 6.3), então
  build, lint, typecheck e testes deste código só rodam na 6.3.
- CORS configurado com `origin: [WEB_ORIGIN]` (lista) em vez de string: com
  string, o pacote `cors` devolve `Access-Control-Allow-Origin` fixo para
  qualquer requisição; com lista, ele só envia o cabeçalho quando a `Origin`
  bate. Assim o e2e consegue afirmar que outra origem não recebe o cabeçalho.
- Lote 3: o `npm install` foi negado de novo pelo ambiente, então a tarefa
  6.3 ficou registrada como inviável. Build, lint, typecheck e testes desta
  etapa (incluindo os casos de CORS do e2e) ainda não rodaram nenhuma vez.
- 6.4 conferida por leitura: o único controller é o `HealthController`
  (`GET /api/health`). O diretório não é repositório git (`git status` falha),
  então a ausência de mudanças fora de `projeto-web/` foi conferida por data de
  modificação: nenhum arquivo fora de `projeto-web/` e da pasta do loop é mais
  recente que os arquivos da etapa 2.
