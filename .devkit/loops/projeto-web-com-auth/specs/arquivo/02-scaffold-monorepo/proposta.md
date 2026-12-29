# Scaffold do monorepo Turborepo

## Por quê

Depois da etapa 1, `projeto-web/` só contém a referência visual em `design/`.
Todas as etapas seguintes (pacote UI, API com CQRS, telas do web) precisam de um
monorepo que já instale, compile, rode lint, checagem de tipos e testes de forma
orquestrada. A partir desta etapa, `npm run build|lint|typecheck|test` precisa
passar da pasta `projeto-web/` ao fim de toda etapa, então o scaffold tem de
deixar esses quatro comandos verdes desde o início, com um teste real em cada app.

## O que muda

Cria o monorepo em `projeto-web/` (sem tocar em `projeto-web/design/`):

```
projeto-web/
├── package.json          # npm workspaces (apps/*, packages/*), scripts via turbo
├── package-lock.json     # lockfile próprio do monorepo
├── turbo.json            # tasks build, lint, typecheck, test, dev
├── .gitignore            # node_modules, .next, dist, .turbo, coverage, .env*, *.tsbuildinfo, next-env.d.ts
├── .prettierrc.json / .prettierignore
├── design/               # já existe (etapa 1), não é alterado
├── apps/
│   ├── web/              # @projeto-web/web — Next.js App Router, porta 3000
│   └── api/              # @projeto-web/api — NestJS, porta 4000, prefixo /api
└── packages/
    ├── tsconfig/         # @projeto-web/tsconfig — base.json, nextjs.json, nestjs.json
    ├── eslint-config/    # @projeto-web/eslint-config — flat config base, next, nest
    └── shared/           # @projeto-web/shared — só a estrutura (src/index.ts vazio)
```

### Raiz do monorepo

- `package.json` privado, `workspaces: ["apps/*", "packages/*"]`,
  `engines.node >= 22`, `packageManager` com a versão do npm local, e scripts
  `build`, `lint`, `typecheck` e `test`, cada um como `turbo run <task>`, e
  `format` (prettier). O `dev` da raiz, que sobe web e api juntos, fica para a
  etapa 14; o `turbo.json` já declara a task `dev` para os workspaces.
- `turbo.json`: `build` depende de `^build` com outputs `dist/**`, `.next/**`
  (exceto `.next/cache/**`); `lint`, `typecheck` e `test` dependem de `^build`
  (para consumirem os pacotes já compilados nas etapas seguintes); `dev` sem
  cache e `persistent`.

### Pacotes

- **`packages/tsconfig`**: `base.json` (strict, `ES2022`, `skipLibCheck`,
  `isolatedModules`, `forceConsistentCasingInFileNames`), `nextjs.json`
  (`moduleResolution: bundler`, `jsx: preserve`, `noEmit`, plugin `next`) e
  `nestjs.json` (`module/moduleResolution: node16` ou `commonjs`,
  `emitDecoratorMetadata`, `experimentalDecorators`, `outDir: dist`).
- **`packages/eslint-config`**: flat config do ESLint 9 exportada em
  `base.js` (`@eslint/js` + `typescript-eslint` recomendados), `next.js`
  (base + `eslint-config-next` core-web-vitals e typescript) e `nest.js`
  (base para Node/TS, aceitando decorators e classes vazias de módulo).
- **`packages/shared`**: `package.json`, `tsconfig.json` e `src/index.ts` sem
  conteúdo de contrato (`export {}`), compilado por `tsc` para `dist/` com
  `main`/`types` apontando para lá. Os schemas zod ficam para as etapas 4 a 7.
- Pacotes só de configuração (`tsconfig`, `eslint-config`) também têm os cinco
  scripts, como comandos que apenas terminam com sucesso.

### `apps/web`

- Next.js (App Router, TypeScript, React 19) com `app/layout.tsx` (`lang="pt-BR"`,
  título "Projeto Web") e `app/page.tsx`: página placeholder em português,
  sem estilo próprio (o design system entra na etapa 3).
- Os grupos `(publico)` e `(privado)` ainda não são criados; a página fica em
  `app/page.tsx` e é movida para `app/(publico)/` na etapa 9.
- Scripts: `dev` = `next dev -p 3000`, `build` = `next build`,
  `start` = `next start -p 3000`, `lint` = `eslint .`,
  `typecheck` = `next typegen && tsc --noEmit`, `test` = `vitest run`.
- `eslint.config.mjs` importando `@projeto-web/eslint-config/next`;
  `tsconfig.json` estendendo `@projeto-web/tsconfig/nextjs.json`.
- Teste mínimo: `app/page.test.tsx` com vitest + @testing-library/react
  (ambiente jsdom) verificando o título da página placeholder.

### `apps/api`

- NestJS 11: `src/main.ts` com `setGlobalPrefix('api')` e porta
  `process.env.PORT ?? 4000`; `src/app.module.ts`; módulo `health` com
  `HealthController` respondendo `GET /api/health` → `200 { "status": "ok" }`.
- Scripts: `dev` = `nest start --watch`, `build` = `nest build`,
  `start` = `node dist/main`, `lint` = `eslint .`, `typecheck` =
  `tsc --noEmit`, `test` = `jest` (unitários `*.spec.ts` em `src/` e e2e
  `*.e2e-spec.ts` em `test/`, ambos com ts-jest).
- Testes mínimos: unitário do `HealthController` e e2e com supertest de
  `GET /api/health` (app criada com o mesmo prefixo global do `main.ts`, via uma
  função compartilhada de configuração da app).
- `eslint.config.mjs` importando `@projeto-web/eslint-config/nest`;
  `tsconfig.json`/`tsconfig.build.json` estendendo
  `@projeto-web/tsconfig/nestjs.json`; `nest-cli.json` padrão.

### Dependências

Versões estáveis atuais: `turbo` 2, `typescript` 5.9, `next` 16, `react`/`react-dom`
19, `@nestjs/core|common|platform-express|testing` 11, `eslint` 9,
`typescript-eslint` 8, `@eslint/js`, `eslint-config-next`, `prettier` 3,
`vitest`, `@testing-library/react`, `jest` 30, `ts-jest`, `supertest`.
Pacotes fora da lista do plano, com justificativa:

- `@nestjs/cli`: comandos `nest build`/`nest start --watch` (família `@nestjs/*`,
  padrão do Nest).
- `reflect-metadata` e `rxjs`: dependências obrigatórias (peer) do `@nestjs/core`.
- `@types/node`, `@types/react`, `@types/react-dom`, `@types/jest`,
  `@types/supertest`, `@types/express`: só tipos, exigidos pelo TypeScript.
- `jsdom` e `@testing-library/dom`: ambiente DOM do vitest e peer do
  `@testing-library/react`, necessários para o teste de renderização.

## O que fica de fora

- `packages/ui`, tokens em CSS variables e componentes base: etapa 3.
- `CqrsModule`, `@nestjs/config` com validação de env, Prisma/SQLite, CORS,
  cookie-parser, ValidationPipe com zod: etapa 4. O health é um controller
  simples, sem command/query.
- Schemas e DTOs no `packages/shared`: etapas 4 a 7.
- Grupos de rotas `(publico)`/`(privado)`, `middleware.ts` e telas: etapas 9 a 13.
- `.env.example`, script `dev` na raiz do monorepo, `db:migrate`/`db:seed` e
  `README.md` do monorepo: etapa 14.
- Docker, CI/CD, Tailwind e testes de navegador (fora do escopo do plano).

## Critérios de aceite

- Da pasta `projeto-web/`, `npm install` conclui e `npm run build`,
  `npm run lint`, `npm run typecheck` e `npm run test` terminam com código 0.
- Existem os workspaces `apps/web`, `apps/api`, `packages/tsconfig`,
  `packages/eslint-config` e `packages/shared`, todos com os scripts `build`,
  `lint`, `typecheck`, `test` e `dev`.
- `apps/web` e `apps/api` estendem as configs de `packages/tsconfig` e
  `packages/eslint-config` (nenhuma config de TS/ESLint duplicada nos apps).
- `apps/web` usa a porta 3000 nos scripts `dev`/`start`; `apps/api` usa a
  porta 4000 por padrão e o prefixo global `/api`.
- O teste e2e da api comprova `GET /api/health` → 200 com `{ "status": "ok" }`;
  o teste do web comprova a renderização da página placeholder.
- `projeto-web/` tem `package-lock.json` próprio; `.gitignore` impede versionar
  `node_modules`, builds, `.turbo`, `coverage` e `.env`.
- `projeto-web/design/` permanece igual ao entregue na etapa 1, e nada fora de
  `projeto-web/` e da pasta da spec é alterado; nenhum processo fica rodando.

## Decisões tomadas sem consulta

- Escopo npm `@projeto-web/*` para todos os workspaces, coerente com o nome da
  pasta e a marca provisória "Projeto Web" da etapa 1.
- O pacote de configs de TypeScript se chama `packages/tsconfig`, como diz o
  plano (o projeto irmão usa `typescript-config`).
- A instalação de dependências em `projeto-web/` é considerada autorizada pelo
  plano, que lista os pacotes permitidos e exige que build e testes passem.
- O script de checagem de tipos se chama `typecheck` (plano), não `check-types`
  (projeto irmão).
- `GET /api/health` é um controller simples, sem CQRS, porque o `CqrsModule`
  só entra na etapa 4; o formato da resposta é `{ "status": "ok" }`.
- O teste e2e da api roda junto no script `test` (um único `jest`), para que
  `npm run test` da raiz cubra os dois tipos de teste.
- `typecheck` do web roda `next typegen` antes do `tsc` para não depender de
  um `next build` anterior nem versionar `next-env.d.ts`.
- Pacotes só de configuração têm scripts que apenas terminam com sucesso, para
  cumprir a convenção de "scripts em todo workspace" sem trabalho artificial.
- A página placeholder fica em `app/page.tsx`, fora de grupos de rota; a
  criação de `(publico)` fica para a etapa 9, junto da landing.
- `jsdom` e `@testing-library/dom` entram já nesta etapa porque o plano pede
  testes com @testing-library/react no web e eles são pré-requisito técnico.
- A raiz do monorepo não ganha o script `dev` nesta etapa: o plano atribui à
  etapa 14 o `dev` da raiz que sobe web e api via turbo. Cada workspace já tem
  o seu `dev` (exigência da convenção) e roda isolado com `npm run dev -w`.
- Versões fixadas para casar com a proposta, mesmo havendo majors mais novas no
  npm: `typescript ~5.9.3` (a 7.x já existe, mas `typescript-eslint` 8 aceita só
  `<6.1`), `eslint`/`@eslint/js` `^9.39.5` (a 10.x já existe), `@types/node ^22`
  (alinhado a `engines.node >= 22`). `packageManager` = `npm@11.19.0` (npm local).
- `packages/shared` compila para CommonJS (`module: CommonJS`), consumível tanto
  pela api (Nest em CommonJS) quanto pelo web (bundler do Next), e tem
  `eslint.config.mjs` estendendo `@projeto-web/eslint-config/base`; o `test`
  dele só imprime aviso até os schemas chegarem (etapas 4 a 7).
- `base.json` usa `NodeNext`; `nextjs.json` sobrescreve para `ESNext`/`Bundler` e
  `nestjs.json` para `CommonJS`/`Node10`, com `strictPropertyInitialization: false`
  (padrão de DTOs/classes Nest).
- `.prettierignore` exclui `design/` para que `npm run format` nunca altere a
  referência visual da etapa 1.
- A configuração comum da api fica em `src/setup-app.ts` (`setupApp(app)`, que
  aplica `setGlobalPrefix('api')`), usada pelo `main.ts` e pelo teste e2e.
- Nest fixado em `^11` (`@nestjs/*` 11.2.x, `@nestjs/cli` 11.0.x), como diz a
  proposta, mesmo com a 12.x já publicada. `ts-jest` 29.4 (aceita jest 30).
- O vitest do web não usa `@vitejs/plugin-react` (fora da lista do plano): o JSX
  dos testes é transformado pelo próprio vitest com runtime `automatic`
  (`vitest.config.mts`). Os testes do web ficam em `**/*.test.{ts,tsx}` e os da
  api em `src/**/*.spec.ts` e `test/**/*.e2e-spec.ts`, num único `jest`.
- `apps/api/tsconfig.json` inclui `src` e `test` (para o `typecheck` cobrir os
  testes); o `tsconfig.build.json` compila só `src`, sem os `*.spec.ts`.
- As tarefas 5.1 (`npm install`) e 5.2 (build/lint/typecheck/test) foram
  reescritas como inviáveis e marcadas, conforme a regra do loop para tarefas
  inviáveis: o ambiente negou a permissão de `npm install` em todas as sessões
  (lotes 2 a 6). Nada foi instalado nem contornado; o scaffold não foi compilado
  nem testado e precisa de `npm install` em `projeto-web/` feito por quem tiver
  permissão.
