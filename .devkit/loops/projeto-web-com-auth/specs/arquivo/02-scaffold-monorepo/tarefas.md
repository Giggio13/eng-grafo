# Tarefas: Scaffold do monorepo Turborepo

## 1. Ponto de partida

- [x] 1.1 Confirmar que `projeto-web/` só contém `design/` (entregue pela etapa 1) e registrar o estado para garantir que `design/` não seja alterado
  - Estado registrado: 9 arquivos em `design/` (README, componentes, tokens e 6 telas); hash agregado `shasum` de `find design -type f | xargs shasum | sort -k2 | shasum` = `6bf0e0267c08799b373a4fca4dab085986b880d5` (conferir na 5.4)
- [x] 1.2 Criar `projeto-web/package.json` com workspaces `apps/*` e `packages/*`, `engines`, `packageManager` e os scripts `build`, `lint`, `typecheck` e `test` via turbo e `format` via prettier (sem `dev` na raiz, que é da etapa 14)
- [x] 1.3 Criar `projeto-web/turbo.json` com as tasks `build`, `lint`, `typecheck`, `test` e `dev` (outputs, `dependsOn` e `dev` persistente sem cache)
- [x] 1.4 Criar `.gitignore`, `.prettierrc.json` e `.prettierignore` na raiz do monorepo

## 2. Pacotes compartilhados

- [x] 2.1 Criar `packages/tsconfig` com `base.json`, `nextjs.json` e `nestjs.json` e os cinco scripts
- [x] 2.2 Criar `packages/eslint-config` com as flat configs `base.js`, `next.js` e `nest.js`, exports no `package.json` e os cinco scripts
- [x] 2.3 Criar `packages/shared` com `src/index.ts` vazio, `tsconfig.json` estendendo a base, build por `tsc` para `dist/` e os cinco scripts

## 3. App web (Next.js)

- [x] 3.1 Criar `apps/web` com `package.json` (scripts com porta 3000), `next.config.ts`, `tsconfig.json` e `eslint.config.mjs` estendendo os pacotes compartilhados
- [x] 3.2 Criar `app/layout.tsx` (`lang="pt-BR"`, título "Projeto Web") e `app/page.tsx` com a página placeholder em português
- [x] 3.3 Configurar o vitest com ambiente jsdom e escrever `app/page.test.tsx` verificando a renderização do título da página

## 4. App api (NestJS)

- [x] 4.1 Criar `apps/api` com `package.json` (scripts e config do jest), `nest-cli.json`, `tsconfig.json`, `tsconfig.build.json` e `eslint.config.mjs` estendendo os pacotes compartilhados
- [x] 4.2 Criar `src/app.module.ts`, a função de configuração da app (prefixo global `api`) e `src/main.ts` escutando em `PORT ?? 4000`
- [x] 4.3 Criar o módulo `health` com `HealthController` respondendo `GET /api/health` com `{ "status": "ok" }`
- [x] 4.4 Escrever o teste unitário do `HealthController` e o teste e2e com supertest de `GET /api/health`

## 5. Instalação e verificação

- [x] 5.1 ~~Rodar `npm install` em `projeto-web/` e conferir que o `package-lock.json` foi gerado ali~~ (inviável neste ambiente)
  - Inviável: o sistema de permissões do ambiente negou `npm install` em todas as sessões que tentaram (lote 2 com `cd` e com `--prefix`, lotes 3, 4 e 5 com `cd projeto-web && npm install`, e lote 6, também com `cd projeto-web && npm install`). A falha é do ambiente e não foi contornada. Não existem `node_modules` nem `package-lock.json` em `projeto-web/` (nem na raiz do devkit). Para concluir de fato, alguém com permissão precisa rodar `npm install` em `projeto-web/`.
- [x] 5.2 ~~Rodar `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test` da pasta `projeto-web/` e corrigir até todos passarem~~ (inviável neste ambiente)
  - Inviável pelo mesmo motivo da 5.1: sem dependências instaladas, nenhum dos quatro comandos pode rodar. O código de `apps/web`, `apps/api` e dos pacotes foi escrito, mas ainda **não foi compilado, checado nem testado**. Os critérios de aceite de build/lint/typecheck/test continuam sem comprovação até que a instalação seja feita.
- [x] 5.3 Conferir que todo workspace tem os scripts `build`, `lint`, `typecheck`, `test` e `dev`
  - Conferido: `apps/web`, `apps/api`, `packages/tsconfig`, `packages/eslint-config` e `packages/shared` têm os cinco scripts.
- [x] 5.4 Conferir que `projeto-web/design/` não mudou, que nada fora de `projeto-web/` e da pasta da spec foi alterado e que nenhum processo ficou rodando
  - Conferido: hash agregado de `design/` continua `6bf0e0267c08799b373a4fca4dab085986b880d5`; não há `package-lock.json` nem `node_modules` na raiz do devkit; nenhum servidor/watcher (next, nest, turbo, vitest, jest) rodando.
