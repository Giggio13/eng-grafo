# Integração, ambiente e README

## Por quê

Ao fim da etapa 13, `projeto-web/` tem as duas aplicações e os quatro pacotes
funcionando e verificados por `npm run build|lint|typecheck|test`, mas ainda
não dá para **rodar** o boilerplate seguindo instruções: não existe nenhum
`.env.example`, a raiz não tem script `dev`, o banco SQLite só é criado pelos
testes (`test/global-setup.ts` roda `prisma migrate deploy` num `test.db`),
não há usuário de demonstração e não existe `projeto-web/README.md`. Esta é a
última etapa do plano: fecha a integração web ↔ api no ambiente local,
documenta o projeto e faz uma revisão de consistência geral.

O ponto de partida observado (conferido com a entrega da etapa 13: `lib/mocks`,
`app/(privado)/dashboard` e `recharts` já existem):

- `apps/api`: `ConfigModule.forRoot({ validate: validateEnv })` lê o `.env`
  da pasta do app (cwd do `turbo run`); `src/config/env.schema.ts` exige
  `JWT_SECRET` (≥ 32 caracteres) e `DATABASE_URL` começando com `file:`, e
  tem padrões para `NODE_ENV` (`development`), `PORT` (`4000`) e
  `WEB_ORIGIN` (`http://localhost:3000`). O `schema.prisma` usa
  `env("DATABASE_URL")`, provider `sqlite`, uma migração
  (`20261027000000_init`). Scripts atuais: `dev`, `build`
  (`prisma generate && nest build`), `start`, `lint`, `typecheck`, `test`,
  `postinstall`, `prisma:generate`. `PasswordHasher` (bcryptjs, custo 10) fica
  em `src/common/security/password-hasher.ts`.
- `apps/web`: a única variável lida é `NEXT_PUBLIC_API_URL`
  (`lib/api/config.ts`, padrão `http://localhost:4000/api`); `dev` já usa
  `next dev -p 3000`.
- Raiz: scripts `build`, `lint`, `typecheck`, `test`, `format`; `turbo.json`
  com a tarefa `dev` (`cache: false`, `persistent: true`) sem `dependsOn`.
  Rodar `turbo run dev` em todos os workspaces subiria também o `vitest` em
  modo watch do `packages/ui` e o `tsc --watch` do `packages/shared`.
- `.gitignore` já ignora `.env*` e libera `!.env.example`, além de `*.db`.
- Resíduo visível: o `test` do `packages/shared` ainda imprime "ainda sem
  testes (schemas entram nas etapas 4 a 7)", texto que não vale mais.

## O que muda

### 1. Arquivos de ambiente

- `apps/api/.env.example`:
  ```
  NODE_ENV=development
  PORT=4000
  # Gere um valor aleatório com pelo menos 32 caracteres (ex.: openssl rand -base64 48).
  JWT_SECRET=troque-este-segredo-por-um-valor-aleatorio-de-32+
  # SQLite; o caminho é relativo a apps/api/prisma/.
  DATABASE_URL=file:./dev.db
  WEB_ORIGIN=http://localhost:3000
  ```
  Comentários em português, valores que passam no `validateEnv` (o
  segredo de exemplo tem ≥ 32 caracteres, mas o README manda trocá-lo).
- `apps/web/.env.example` com `NEXT_PUBLIC_API_URL=http://localhost:4000/api`
  e a instrução de copiá-lo para `.env.local` (padrão do Next).
- Teste em `apps/api/src/config/env.schema.spec.ts` que lê
  `apps/api/.env.example` (parser simples de `CHAVE=valor`, ignorando linhas
  vazias e comentários, sem pacote novo) e garante que `validateEnv` o
  aceita, para o exemplo não divergir do schema no futuro.

### 2. Scripts de banco na api

- `apps/api/package.json` ganha:
  - `db:migrate`: `prisma migrate deploy` (aplica as migrações versionadas,
    não interativo, cria `prisma/dev.db` se faltar);
  - `db:seed`: `npm run build && node dist/seed` (compila e roda o seed).
- `apps/api/src/database/seed-demo-user.ts`: função
  `seedDemoUser(prisma, passwordHasher)` que faz `upsert` por e-mail do
  usuário demo, gravando o hash da senha demo (idempotente: rodar de novo só
  restaura a senha). Constantes exportadas `DEMO_USER_EMAIL =
  'demo@exemplo.com'` e `DEMO_USER_PASSWORD = 'demo12345'` (passa no
  `registerRequestSchema`: 8 a 72 caracteres).
- `apps/api/src/seed.ts`: ponto de entrada que valida o ambiente com
  `validateEnv(process.env)` (falha clara se o `.env` faltar), instancia
  `PrismaClient` e `PasswordHasher`, chama `seedDemoUser`, imprime
  "Usuário demo pronto: demo@exemplo.com / demo12345" e desconecta. Como o
  script roda fora do Nest, ele carrega o `.env` com `process.loadEnvFile()`
  do Node (≥ 22, sem pacote novo) quando o arquivo existir.
- Teste unitário `seed-demo-user.spec.ts` com o Prisma mockado (chama
  `upsert` com o e-mail demo, grava hash e não a senha em texto puro, confere
  o hash com `PasswordHasher.compare`).

### 3. Scripts e turbo na raiz

- `projeto-web/package.json`:
  - `dev`: `turbo run dev --filter=@projeto-web/web --filter=@projeto-web/api`
    (sobe web na 3000 e api na 4000, sem os watchers de pacotes);
  - `db:migrate`: `npm run db:migrate -w @projeto-web/api`;
  - `db:seed`: `npm run db:seed -w @projeto-web/api`.
- `turbo.json`:
  - tarefa `dev` com `"dependsOn": ["^build"]`, para `shared` e `ui` estarem
    compilados antes de web e api subirem;
  - tarefa `build` com `"env": ["NEXT_PUBLIC_API_URL"]`, já que o Next
    embute a variável no bundle e o cache do turbo precisa considerá-la.

### 4. README

`projeto-web/README.md`, em português, com:

1. **Visão geral** e **stack** (Turborepo + npm workspaces, Next.js App
   Router, NestJS + `@nestjs/cqrs`, Prisma + SQLite, zod, CSS Modules +
   tokens do `packages/ui`, recharts, vitest/jest/supertest).
2. **Estrutura** em árvore (`apps/web`, `apps/api`, `packages/*`, `design/`)
   com uma linha por pasta relevante, incluindo grupos `(publico)` e
   `(privado)`, `lib/api`, `lib/mocks`, módulos `auth`/`usuario` e a regra
   de fidelidade de `design/` (`design/handoff/` manda se existir).
3. **Como rodar**: pré-requisitos (Node ≥ 22, npm), `npm install`, copiar os
   `.env.example` (`apps/api/.env`, `apps/web/.env.local`), trocar o
   `JWT_SECRET`, `npm run db:migrate`, `npm run db:seed`, `npm run dev`,
   endereços (http://localhost:3000, http://localhost:4000/api/health) e
   credenciais do usuário demo.
4. **Scripts** da raiz (`dev`, `build`, `lint`, `typecheck`, `test`,
   `format`, `db:migrate`, `db:seed`) e variáveis de ambiente de cada app
   (tabela com nome, padrão e descrição).
5. **Autenticação**: fluxo resumido (bcrypt, JWT em cookie httpOnly
   `SameSite=Lax`, `Secure` em produção, guard, `middleware.ts` + checagem
   no layout privado) e as rotas HTTP existentes.
6. **Como adicionar um command/query**: passo a passo com os caminhos reais
   (`<modulo>/commands/<nome>/<nome>.command.ts`, `.handler.ts`,
   `.handler.spec.ts`; registro do handler no módulo; controller fino que só
   chama `CommandBus`/`QueryBus`; schema de contrato em `packages/shared`;
   event opcional em `events/`; teste e2e com supertest), com um exemplo
   curto de código no padrão do projeto.
7. **Como trocar o SQLite**: provider no `schema.prisma`, `DATABASE_URL`, a
   restrição `file:` do `env.schema.ts`, `migration_lock.toml` e migrações a
   recriar (`prisma migrate dev --name init`), o `test/global-setup.ts` que
   apaga `test.db`. Só documentação: nenhum código de outro banco entra.
8. **Testes e convenções** (onde ficam, o que cada app usa, idioma do código
   e da interface, segredos só em `.env`) e o que ficou **fora do escopo**.

### 5. Revisão de consistência

- Rodar `npm run lint`, `npm run typecheck`, `npm run build` e `npm run test`
  na raiz e corrigir o que falhar.
- Procurar código morto com as ferramentas já instaladas (busca de exports
  sem uso com `grep`, `tsc --noUnusedLocals` já ativo se estiver no
  `base.json`, arquivos que nenhum import alcança, comentários que citam
  etapas futuras já entregues) e removê-lo; o que for API pública dos
  pacotes (`ui`, `shared`) e estiver documentado fica.
- Atualizar o texto do `test` do `packages/shared` para não citar etapas
  (os schemas de contrato são exercitados pelos testes da api e da web).
- Conferir que cada workspace tem `build`, `lint`, `typecheck`, `test` e
  `dev`, e rodar `npm run format` só se o `prettier --check` acusar
  diferença nos arquivos desta etapa.
- Sem servidores deixados rodando: o `npm run dev` é conferido subindo em
  segundo plano, testando `GET /api/health` e a página `/` e encerrando os
  processos em seguida. `db:migrate`/`db:seed` são conferidos com um `.env`
  local (ignorado pelo git) apagado ao fim, junto do `dev.db`.

## Fora desta etapa

- Docker, CI/CD, deploy e banco de produção (fora do escopo do plano; o
  README só explica como trocar o provider).
- Novas telas, endpoints ou regras de negócio; o dashboard continua com os
  mocks da etapa 13.
- Testes e2e de navegador.

## Critérios de aceite

- `apps/api/.env.example` e `apps/web/.env.example` existem e o primeiro
  passa no `validateEnv` (coberto por teste).
- Da pasta `projeto-web/`, `npm run db:migrate` cria o SQLite de
  desenvolvimento, `npm run db:seed` cria o usuário demo (e pode ser repetido)
  e `npm run dev` sobe a web na 3000 e a api na 4000.
- Com o usuário demo, o login pela web leva a `/dashboard` (conferido via
  `POST /api/auth/login` retornando 200 e o cookie de sessão).
- `projeto-web/README.md` cobre stack, estrutura, como rodar, como adicionar
  um command/query e como trocar o SQLite.
- `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test`
  passam na raiz de `projeto-web/`.

## Decisões tomadas sem consulta

- **`db:migrate` usa `prisma migrate deploy`, não `migrate dev`**: aplica as
  migrações versionadas sem prompts e sem gerar migrações novas por acidente;
  o README ensina `npx prisma migrate dev --name <nome>` (em `apps/api`) para
  quem mudar o schema.
- **Seed compilado pelo `nest build` (`src/seed.ts` → `dist/seed.js`)**: o
  plano não permite `ts-node`/`tsx`, e assim o seed reaproveita o
  `PasswordHasher` e passa pelo mesmo lint e typecheck. Ele usa o
  `PrismaClient` direto (sem subir o contexto do Nest nem disparar o
  `RegisterUserCommand`) para ser idempotente com `upsert` e não publicar o
  evento de registro a cada execução.
- **Carga do `.env` no seed com `process.loadEnvFile()`** do Node, em vez de
  `dotenv` (não permitido); a api continua usando o `ConfigModule`.
- **Usuário demo `demo@exemplo.com` / `demo12345`**: credencial pública de
  desenvolvimento, documentada no README com o aviso de não usar em produção.
- **`dev` da raiz filtra só web e api** e o `turbo.json` ganha
  `dependsOn: ["^build"]` no `dev`: evita subir o `vitest` em watch do `ui`
  e o `tsc --watch` do `shared`; mudanças nesses pacotes exigem reiniciar o
  `dev` (registrado no README).
- **`NEXT_PUBLIC_API_URL` em `env` da tarefa `build`** do turbo, para o cache
  não reaproveitar um bundle gerado com outra url.
- **Web usa `.env.local`** (convenção do Next) copiado do `.env.example`; a
  api usa `.env`, que é o que o `ConfigModule` e o Prisma CLI leem por padrão.
- **Nenhum pacote novo** nesta etapa.
- **`packages/shared` continua sem testes próprios**: só o texto do `echo`
  muda. Os schemas já são cobertos pelos specs e e2e da api e pelos testes
  de formulário da web; criar uma suíte nova seria antecipar trabalho que o
  plano não pede nesta etapa.
- **Lote 1 sem `node_modules`**: como nas etapas anteriores, `projeto-web/`
  não tem dependências instaladas e o `npm install` não é autorizado; os
  arquivos novos (`seed.ts`, `seed-demo-user.ts` e spec, teste do
  `.env.example`) passaram só pela checagem de sintaxe do `typescript` de
  `cli/node_modules` (0 diagnósticos), e o parser do teste foi conferido com
  `node` sobre o `.env.example` real.
- **`.env` do seed resolvido a partir de `dist/`** (`join(__dirname, '..',
  '.env')`, ou seja, `apps/api/.env`), e não do cwd, para o
  `node dist/seed` funcionar de qualquer pasta; se o arquivo não existir, o
  `validateEnv` falha com a mensagem padrão das variáveis inválidas.
- **`seedDemoUser` recebe tipos estreitos** (`{ user: Pick<..., 'upsert'> }`
  e `Pick<PasswordHasher, 'hash'>`) em vez do `PrismaClient` inteiro, para o
  teste mockar só o `upsert`; o `PrismaClient` real satisfaz o tipo.
- **`.env.example` da api com comentários por variável** e a instrução de
  cópia para `apps/api/.env` no topo; o teste também confere que o exemplo
  tem exatamente as cinco chaves do schema.
- **Lote 2, revisão de código morto**: a busca por exports sem uso
  encontrou só tipos de props e de API pública usados no próprio arquivo
  (`*Props`, tipos do cliente e dos mocks) e schemas exportados do
  `packages/shared`; todos ficam. A busca por arquivos que nenhum import
  alcança só encontrou os `index.ts` de entrada do `shared` e do `ui`. Saíram
  apenas o "(etapa 7)" do comentário do `auth.module.ts` e o texto antigo do
  `test` do `packages/shared`.
- **Lote 2, Prettier sem `node_modules`**: o `prettier --check` não pôde
  rodar (não há Prettier instalado e `npx` baixaria o pacote); as tabelas do
  README foram alinhadas no formato que o Prettier gera e o
  `projeto-web/package.json` foi escrito no formato do `JSON.stringify`
  (parser `json-stringify` que o Prettier usa para `package.json`).
- **Lote 2, README cita só o que existe**: o exemplo de query é o
  `GetProfileQuery` real (trechos do handler e do controller, sem os imports
  no handler e no controller para ficar curto), e o caminho de command aponta
  para `change-password/`, que já publica um event.
- **Tarefa 7.1 inviável nesta sessão**: sem `node_modules` não há `prisma`
  nem `@nestjs/cli` para `db:migrate`/`db:seed`; nenhum `.env` ou `dev.db`
  temporário foi criado.
- **Lote 3, tarefas 7.2 a 7.4 sem ambiente**: sem `node_modules` não há como
  subir o `npm run dev` nem fazer o login do usuário demo; não foi iniciado
  nenhum processo, não havia `.env`/`dev.db` para apagar e
  `npm run build|lint|typecheck|test` seguem saindo com 127
  (`turbo: command not found`). As tarefas foram reescritas no `tarefas.md`
  com o motivo, em vez de instalar dependências sem autorização.
