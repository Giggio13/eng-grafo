# Projeto Web

Boilerplate de aplicação web com autenticação: uma web em Next.js e uma api em
NestJS (CQRS), num monorepo Turborepo com npm workspaces. Traz cadastro, login,
logout, sessão por cookie, perfil do usuário (troca de e-mail e de senha) e um
dashboard com dados mockados, sem nenhuma regra de negócio. É o ponto de
partida para um produto: troque os mocks e acrescente os seus módulos.

## Stack

| Camada       | Tecnologia                                                            |
| ------------ | --------------------------------------------------------------------- |
| Monorepo     | Turborepo + npm workspaces (`apps/*`, `packages/*`)                   |
| Web          | Next.js (App Router, React Server Components), React 19               |
| Estilo       | CSS Modules + tokens em CSS variables do `packages/ui` (sem Tailwind) |
| Gráfico      | recharts (dashboard)                                                  |
| Api          | NestJS + `@nestjs/cqrs`, `@nestjs/config`, `@nestjs/jwt`              |
| Persistência | Prisma + SQLite                                                       |
| Contratos    | zod (`packages/shared`, usado pela web e pela api)                    |
| Autenticação | bcryptjs + JWT em cookie httpOnly                                     |
| Testes       | vitest + Testing Library (web e ui), jest + ts-jest + supertest (api) |
| Qualidade    | TypeScript, ESLint (flat config), Prettier                            |

## Estrutura

```text
./                               # raiz do repositório
├── apps/
│   ├── web/                     # Next.js, porta 3000
│   │   ├── app/(publico)/       # rotas públicas: / , /login, /registro
│   │   ├── app/(privado)/       # rotas privadas: /dashboard, /perfil (layout confere a sessão)
│   │   ├── components/          # componentes das telas (auth, landing, private, profile, dashboard)
│   │   ├── lib/api/             # cliente único da api (lê NEXT_PUBLIC_API_URL)
│   │   ├── lib/mocks/           # dados mockados do dashboard
│   │   └── middleware.ts        # barra rotas privadas sem cookie de sessão
│   └── api/                     # NestJS, porta 4000, prefixo /api
│       ├── prisma/              # schema.prisma e migrações (SQLite)
│       ├── src/auth/            # registro, login, logout e sessão (commands, queries, events, guard)
│       ├── src/usuario/         # perfil: e-mail e senha (commands, queries, events, repositório)
│       ├── src/health/          # GET /api/health
│       ├── src/database/        # seed do usuário demo
│       └── test/                # testes e2e (supertest)
├── packages/
│   ├── tsconfig/                # configs base: base, nextjs, nestjs, react-library
│   ├── eslint-config/           # flat configs do ESLint: base, next, nest
│   ├── shared/                  # schemas zod e tipos de contrato web ↔ api
│   └── ui/                      # design system: tokens (CSS variables) e componentes React
├── design/                      # referência visual: tokens, componentes e especificação das telas
├── tools/                       # devkit: CLI (Ink) e desktop (.NET + Avalonia) que rodam os loops de IA
└── .devkit/                     # loops e deploys do devkit (o loop que gerou este projeto está aqui)
```

### Regra de fidelidade do `design/`

`design/` é a referência visual do projeto, e `packages/ui` e `apps/web`
seguem essa referência à risca (cores, espaçamentos, textos, estados e
responsividade).

- Se existir `design/handoff/` (bundle exportado pelo Claude Design), ele é a
  **fonte da verdade** e manda sobre os demais arquivos de `design/` e sobre
  qualquer decisão anterior.
- Sem handoff, valem `design/tokens.md`, `design/componentes.md` e
  `design/telas/*.md`. Detalhes em [`design/README.md`](design/README.md).

## Como rodar

Pré-requisitos: **Node.js ≥ 22** e **npm**.

```bash
npm install

# Variáveis de ambiente (os arquivos copiados não são versionados)
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
# Edite apps/api/.env e troque o JWT_SECRET (ex.: openssl rand -base64 48)

npm run db:migrate   # cria apps/api/prisma/dev.db e aplica as migrações
npm run db:seed      # cria (ou restaura) o usuário demo
npm run dev          # sobe a web e a api
```

- Web: <http://localhost:3000>
- Api: <http://localhost:4000/api/health> (responde `{ "status": "ok" }`)

**Usuário demo:** `demo@exemplo.com` / `demo12345`. É uma credencial pública
de desenvolvimento: não rode o seed em produção. Rodar o seed de novo é seguro
e só restaura a senha do usuário demo.

O `npm run dev` compila antes `packages/shared` e `packages/ui` e sobe só a
web e a api. Se você alterar algo em `packages/*`, reinicie o `dev`.

## Scripts da raiz

| Script               | O que faz                                                   |
| -------------------- | ----------------------------------------------------------- |
| `npm run dev`        | Sobe a web (3000) e a api (4000) em modo de desenvolvimento |
| `npm run build`      | Compila todos os workspaces                                 |
| `npm run lint`       | ESLint em todos os workspaces                               |
| `npm run typecheck`  | Checagem de tipos em todos os workspaces                    |
| `npm run test`       | Testes de todos os workspaces (vitest e jest)               |
| `npm run format`     | Formata o repositório com o Prettier                        |
| `npm run db:migrate` | Aplica as migrações do Prisma (`prisma migrate deploy`)     |
| `npm run db:seed`    | Compila a api e cria ou restaura o usuário demo             |

Todo workspace tem os scripts `build`, `lint`, `typecheck`, `test` e `dev`,
orquestrados pelo `turbo.json`.

## Variáveis de ambiente

Os segredos ficam só nos arquivos `.env`, que nunca são versionados. Cada app
tem um `.env.example` com os valores de desenvolvimento.

### `apps/api/.env`

Validadas na subida pelo `src/config/env.schema.ts`: com algum valor inválido,
a api não sobe e lista o problema.

| Variável       | Padrão                  | Descrição                                                                   |
| -------------- | ----------------------- | --------------------------------------------------------------------------- |
| `NODE_ENV`     | `development`           | `development`, `test` ou `production` (em produção o cookie ganha `Secure`) |
| `PORT`         | `4000`                  | Porta HTTP da api                                                           |
| `JWT_SECRET`   | — (obrigatória)         | Segredo que assina o JWT da sessão; no mínimo 32 caracteres                 |
| `DATABASE_URL` | — (obrigatória)         | URL do SQLite, começando com `file:`; relativa a `apps/api/prisma/`         |
| `WEB_ORIGIN`   | `http://localhost:3000` | Origem da web liberada no CORS (com credentials)                            |

### `apps/web/.env.local`

| Variável              | Padrão                      | Descrição                                                                      |
| --------------------- | --------------------------- | ------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api` | Base da api, já com o prefixo `/api`; o Next embute o valor no bundle no build |

## Autenticação

1. **Registro e login:** a web envia e-mail e senha para a api. A senha é
   guardada só como hash bcrypt (`PasswordHasher`, custo 10).
2. **Sessão:** a api assina um JWT (validade de 7 dias) e o grava no cookie
   `session`, `httpOnly`, `SameSite=Lax`, `path=/` e `Secure` em produção. O
   corpo da resposta leva só o usuário, nunca o token.
3. **Api:** o `JwtAuthGuard` lê o cookie, valida o JWT e protege as rotas de
   sessão e de perfil.
4. **Web:** o `middleware.ts` redireciona para `/login` quem acessa
   `/dashboard` ou `/perfil` sem o cookie; o layout `app/(privado)` confirma a
   sessão na api (`GET /api/auth/session`) antes de renderizar a página.
5. **Logout:** a api limpa o cookie (com ou sem sessão válida).

Rotas HTTP da api (todas sob `/api`):

| Método  | Rota                 | Protegida | Descrição                              |
| ------- | -------------------- | --------- | -------------------------------------- |
| `GET`   | `/health`            | não       | Verificação de saúde                   |
| `POST`  | `/auth/register`     | não       | Cria a conta e abre a sessão           |
| `POST`  | `/auth/login`        | não       | Confere as credenciais e abre a sessão |
| `POST`  | `/auth/logout`       | não       | Limpa o cookie de sessão               |
| `GET`   | `/auth/session`      | sim       | Usuário da sessão atual                |
| `GET`   | `/users/me`          | sim       | Perfil do usuário logado               |
| `PATCH` | `/users/me/email`    | sim       | Troca o e-mail                         |
| `PATCH` | `/users/me/password` | sim       | Troca a senha (exige a senha atual)    |

## Como adicionar um command ou query

Toda operação da api é um **command** (escrita) ou uma **query** (leitura),
com o seu handler. Os controllers são finos: validam o corpo e só despacham
para o `CommandBus` ou o `QueryBus`. Efeitos colaterais vão em **events**.

Passo a passo, dentro de um módulo (`src/<modulo>/`):

1. **Contrato** (se houver corpo ou resposta novos): crie o schema zod e o
   tipo em `packages/shared/src/` e exporte em `packages/shared/src/index.ts`.
2. **Command ou query:** `commands/<nome>/<nome>.command.ts` (ou
   `queries/<nome>/<nome>.query.ts`), estendendo `Command<Resultado>` (ou
   `Query<Resultado>`) do `@nestjs/cqrs`.
3. **Handler:** `commands/<nome>/<nome>.handler.ts`, com
   `@CommandHandler(...)` (ou `@QueryHandler(...)`).
4. **Teste unitário do handler:** `commands/<nome>/<nome>.handler.spec.ts`,
   com as dependências mockadas pelo `Test.createTestingModule`.
5. **Registro:** acrescente o handler em `providers` do `<modulo>.module.ts`.
6. **Rota:** no controller do módulo, valide o corpo com
   `ZodValidationPipe(<schema>)` e chame `commandBus.execute(...)` (ou
   `queryBus.execute(...)`).
7. **Event (opcional):** `events/<nome>/<nome>.event.ts` e
   `<nome>.handler.ts` com `@EventsHandler(...)`, publicado pelo handler do
   command com o `EventBus`; registre o handler do event no módulo.
8. **Teste e2e:** cubra a rota em `apps/api/test/<assunto>.e2e-spec.ts` com
   supertest.

Exemplo: a query que lê o perfil do usuário logado
(`src/usuario/queries/get-profile/`).

```ts
// get-profile.query.ts
import { Query } from '@nestjs/cqrs';
import type { ProfileResponse } from '@projeto-web/shared';

/** Lê o perfil do usuário logado. */
export class GetProfileQuery extends Query<ProfileResponse> {
  constructor(readonly userId: string) {
    super();
  }
}
```

```ts
// get-profile.handler.ts
@QueryHandler(GetProfileQuery)
export class GetProfileHandler implements IQueryHandler<GetProfileQuery> {
  constructor(private readonly userRepository: UserRepository) {}

  async execute({ userId }: GetProfileQuery): Promise<ProfileResponse> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedException(INVALID_SESSION_MESSAGE);
    }
    return { user: toUserProfile(user) };
  }
}
```

```ts
// users.controller.ts
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get('me')
  profile(@CurrentUser() user: AuthUser): Promise<ProfileResponse> {
    return this.queryBus.execute(new GetProfileQuery(user.id));
  }
}
```

Para um command, o padrão é o mesmo: veja
`src/usuario/commands/change-password/` (command, handler, spec e o event
`PasswordChangedEvent` publicado depois da troca).

## Como trocar o SQLite

O SQLite existe para o boilerplate rodar sem infraestrutura externa. Para usar
outro banco suportado pelo Prisma (por exemplo, PostgreSQL):

1. Em `apps/api/prisma/schema.prisma`, troque o `provider` do `datasource`
   (ex.: `"postgresql"`).
2. Ajuste a `DATABASE_URL` em `apps/api/.env` e no `.env.example`.
3. Em `apps/api/src/config/env.schema.ts`, troque a regra que exige
   `DATABASE_URL` começando com `file:`.
4. As migrações atuais são de SQLite: apague `apps/api/prisma/migrations/`
   (inclusive o `migration_lock.toml`) e gere a migração inicial do novo banco
   com `npx prisma migrate dev --name init`, dentro de `apps/api`.
5. Ajuste os testes: `apps/api/test/setup-env.ts` define
   `DATABASE_URL=file:./test.db` e `apps/api/test/global-setup.ts` apaga o
   `test.db` e reaplica as migrações antes de cada execução do jest.

Para mudar o modelo de dados mantendo o SQLite, edite o `schema.prisma` e rode
`npx prisma migrate dev --name <nome>` em `apps/api`; o `npm run db:migrate`
só aplica migrações já versionadas.

## Testes e convenções

- **Web** (`apps/web`) e **ui** (`packages/ui`): vitest + Testing Library,
  com os testes ao lado do código (`*.test.ts`, `*.test.tsx`).
- **Api** (`apps/api`): jest + ts-jest. Testes unitários ao lado do código
  (`src/**/*.spec.ts`; todo handler de command, query e event tem o seu) e
  testes e2e com supertest em `test/*.e2e-spec.ts`, num SQLite próprio
  (`prisma/test.db`).
- Código e identificadores em inglês; textos da interface e documentação em
  português.
- Segredos só em `.env` (nunca versionados); cada app tem um `.env.example`.
- O dashboard usa dados mockados de `apps/web/lib/mocks`.

## Fora do escopo

Recuperação de senha e verificação de e-mail, login social/OAuth, 2FA, papéis
e permissões, multi-tenant, envio de e-mails, upload de arquivos e avatar,
internacionalização, tema escuro, banco de produção, Docker, CI/CD, deploy e
testes e2e de navegador.
