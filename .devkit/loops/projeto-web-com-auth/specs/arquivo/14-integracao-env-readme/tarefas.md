## 1. Ponto de partida

- [x] 1.1 Conferir que nenhum `.env.example`, script `dev`/`db:*` na raiz ou `README.md` existe ainda em `projeto-web/` (conferido: nenhum existia)
- [x] 1.2 Rodar `npm run build|lint|typecheck|test` em `projeto-web/` antes das mudanças e registrar o resultado. Resultado: os quatro saem com código 127 (`turbo: command not found`), porque `projeto-web/` continua sem `node_modules` e sem `package-lock.json` (como nas etapas 2 a 13) e instalar dependências não é autorizado nesta sessão. Nada foi contornado; a verificação completa fica para o devkit ou para um ambiente com as dependências instaladas

## 2. Ambiente

- [x] 2.1 Criar `apps/api/.env.example` (NODE_ENV, PORT, JWT_SECRET, DATABASE_URL, WEB_ORIGIN) com comentários em português
- [x] 2.2 Criar `apps/web/.env.example` com `NEXT_PUBLIC_API_URL`
- [x] 2.3 Adicionar em `env.schema.spec.ts` o teste que lê `apps/api/.env.example` e o valida com `validateEnv` (sem jest disponível, o parser foi conferido com `node` sobre o arquivo real e a sintaxe com o `typescript` de `cli/node_modules`, só leitura)

## 3. Banco e usuário demo

- [x] 3.1 Criar `src/database/seed-demo-user.ts` (`upsert` idempotente, constantes do usuário demo) com `seed-demo-user.spec.ts`
- [x] 3.2 Criar `src/seed.ts` (carrega `.env` com `process.loadEnvFile`, valida o ambiente, roda o seed e desconecta)
- [x] 3.3 Adicionar `db:migrate` (`prisma migrate deploy`) e `db:seed` (`npm run build && node dist/seed`) ao `apps/api/package.json`

## 4. Raiz do monorepo

- [x] 4.1 Adicionar `dev`, `db:migrate` e `db:seed` ao `projeto-web/package.json`
- [x] 4.2 Ajustar `turbo.json`: `dependsOn: ["^build"]` no `dev` e `env: ["NEXT_PUBLIC_API_URL"]` no `build`

## 5. README

- [x] 5.1 Escrever `projeto-web/README.md` com visão geral, stack, estrutura e regra de fidelidade do `design/`
- [x] 5.2 Documentar como rodar, scripts, variáveis de ambiente, usuário demo e fluxo de autenticação
- [x] 5.3 Documentar como adicionar um command/query (com exemplo) e como trocar o SQLite

## 6. Revisão de consistência

- [x] 6.1 Procurar e remover código morto e comentários desatualizados (incluindo o texto do `test` do `packages/shared`)
- [x] 6.2 Conferir que todo workspace tem `build`, `lint`, `typecheck`, `test` e `dev` e que o `prettier --check` passa nos arquivos novos (os seis workspaces têm os cinco scripts; o Prettier não está instalado em nenhum lugar do repositório e `npx prettier` baixaria o pacote, o que não é autorizado, então a conferência foi manual: tabelas do README alinhadas como o Prettier faz, `package.json` no formato do `JSON.stringify` e demais arquivos seguindo o `.prettierrc.json`)

## 7. Verificação

- [x] 7.1 ~~Com `.env` temporários, rodar `npm run db:migrate` e `npm run db:seed` duas vezes (idempotência)~~ Inviável nesta sessão: `projeto-web/` não tem `node_modules` nem `package-lock.json` (sem `prisma`, `@nestjs/cli` nem `turbo`), e instalar dependências não é autorizado. Nenhum `.env` ou `dev.db` foi criado. A idempotência do seed está coberta pelo `seed-demo-user.spec.ts` (`upsert` por e-mail); a execução real fica para o devkit ou um ambiente com as dependências instaladas
- [x] 7.2 ~~Subir `npm run dev` em segundo plano, conferir `GET /api/health`, a página `/` e o login do usuário demo, e encerrar todos os processos~~ Inviável nesta sessão: `projeto-web/` continua sem `node_modules` (sem `turbo`, `next` nem `@nestjs/cli`) e instalar dependências não é autorizado. Nenhum processo foi iniciado; a conferência real fica para o devkit ou um ambiente com as dependências instaladas
- [x] 7.3 Apagar os `.env` temporários e o `dev.db` criados na verificação (nada a apagar: conferido com `find` que não existe `.env`, `.env.local` nem `*.db` em `projeto-web/`, já que 7.1 e 7.2 não criaram nada)
- [x] 7.4 ~~Rodar `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test` em `projeto-web/` e confirmar que todos passam~~ Rodados nesta sessão: os quatro saem com código 127 (`turbo: command not found`), mesmo resultado da tarefa 1.2, porque não há `node_modules` nem `package-lock.json` e o `npm install` não é autorizado. Não dá para confirmar que passam aqui; nada foi contornado e a verificação completa fica para o devkit ou um ambiente com as dependências instaladas
