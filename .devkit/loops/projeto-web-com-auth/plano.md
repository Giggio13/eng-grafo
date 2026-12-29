# Boilerplate web com autenticação (Turborepo + Next.js + NestJS/CQRS)

Loop `projeto-web-com-auth` · gerado pelo devkit a partir do `loop.json` (não edite à mão).

## Objetivo

Objetivo
Criar o boilerplate de uma aplicação web genérica, sem domínio de negócio definido, que sirva como estrutura inicial reutilizável: monorepo com frontend, backend, autenticação e área administrativa. O visual é definido no Claude Design e implementado via handoff para o Claude Code.

Stack e arquitetura

Monorepo com Turborepo
apps/web: Next.js (App Router) na porta 3000
apps/api: NestJS na porta 4000, com CQRS habilitado (@nestjs/cqrs — commands, queries, handlers e events)
Comunicação web ↔ api via HTTP
Pacotes compartilhados (tipos/DTOs, configs de ESLint e TypeScript)

Etapa 1 — Claude Design (visual)
Criar um design system simples e neutro (cores, tipografia, componentes base) e, a partir dele, as telas:

Landing page simples
Login e registro
Layout da área privada com top bar e dropdown de usuário (opção Sair)
Página de perfil (editar e-mail e trocar senha)
Dashboard mockado com componentes visuais genéricos (cards de métricas, gráfico, tabela, lista de atividades)

Ao final, gerar o bundle de handoff para o Claude Code.

Etapa 2 — Claude Code (implementação)
A partir do bundle, construir o monorepo com:

Área pública (sem autenticação)

Homepage / landing page
Página de login
Página de registro

Área privada (protegida, integrada ao login)

Layout com top bar e menu de usuário com “Sair”
Perfil: editar e-mail e trocar senha
Dashboard mockado

Backend (NestJS + CQRS)

Auth: registro, login, sessão e logout
Usuário: obter perfil, atualizar e-mail, alterar senha
Cada operação modelada como command ou query com seu handler

Entregável esperado
Antes de escrever código, planejar um loop iterativo de construção, com fases ordenadas, escopo claro e critério de “pronto” em cada uma. Sugestão:

Design system e telas no Claude Design → handoff
Scaffold do monorepo (Turborepo, apps, pacotes, scripts, portas)
API: módulo de auth e usuário com CQRS
Web: área pública fiel ao design
Web: área protegida com guard de rota e top bar
Perfil ponta a ponta
Dashboard mockado
Integração final, variáveis de ambiente e README

Restrições

Genérico e simples; nada de regras de negócio
Fidelidade ao design gerado no Claude Design
Código organizado para servir de base para projetos futuros

## Regras

## Ponto de partida

- A raiz do repositório é o monorepo da aplicação web (`apps/`, `packages/`, `design/`, `package.json`, `turbo.json`). O **devkit** fica em `tools/` (`cli/` em Ink e `desktop/` em .NET/Avalonia).
- **Não toque** em `tools/` nem em `.devkit/`.
- Ainda não existe bundle de handoff do Claude Design no repositório. O loop roda sem pessoas, então ele não consegue operar o Claude Design. Regra de fidelidade:
  - se existir `design/handoff/` (bundle exportado pelo Claude Design), ele é a **fonte da verdade** visual e manda sobre qualquer decisão anterior;
  - se não existir, a etapa 1 produz em `design/` uma referência equivalente (tokens + especificação de cada tela), e as etapas seguintes seguem essa referência à risca.

## Arquitetura

- **Gerenciador:** npm workspaces (o mesmo padrão dos projetos irmãos) + Turborepo. Workspaces: `apps/*` e `packages/*`.
- **`apps/web`**: Next.js (App Router, TypeScript, React Server Components quando couber), porta **3000**. Rotas públicas no grupo `app/(publico)` (`/`, `/login`, `/registro`); rotas privadas no grupo `app/(privado)` (`/dashboard`, `/perfil`), protegidas por `middleware.ts` e checagem de sessão no layout.
- **`apps/api`**: NestJS, porta **4000**, prefixo global `/api`, com `@nestjs/cqrs`. Organização por módulo (`auth`, `usuario`), cada um com `commands/`, `queries/`, `events/`, `handlers` junto do command/query, `controllers` finos que só despacham para `CommandBus`/`QueryBus`. Toda operação vira command (escrita) ou query (leitura) com o seu handler; efeitos colaterais (log de registro, troca de senha) vão em events.
- **Pacotes compartilhados:**
  - `packages/tsconfig`: configs base (`base`, `nextjs`, `nestjs`);
  - `packages/eslint-config`: flat config do ESLint para Next e Nest;
  - `packages/shared`: tipos e DTOs de contrato web ↔ api (requisição e resposta), validados com **zod**; a api usa os mesmos schemas;
  - `packages/ui`: design system (tokens em CSS variables + componentes base React), consumido pelo web.
- **Comunicação:** HTTP/JSON. A web chama a api por um cliente único (`apps/web/lib/api`) que lê `NEXT_PUBLIC_API_URL`. CORS na api liberado só para a origem da web, com credentials.
- **Autenticação:** senha com hash (bcrypt), sessão por **JWT em cookie httpOnly** (`SameSite=Lax`, `Secure` em produção). O logout limpa o cookie. Um guard do Nest protege as rotas de usuário.
- **Persistência:** Prisma com **SQLite** (`apps/api/prisma`), para o boilerplate rodar sem infraestrutura externa. O modelo `User` tem só id, email (único), passwordHash e as datas de criação e atualização.

## Pacotes permitidos

turbo, typescript, next, react, react-dom, @nestjs/* (core, common, platform-express, cqrs, config, jwt, testing), prisma/@prisma/client, bcryptjs, cookie-parser, zod, recharts (gráfico do dashboard), eslint e plugins oficiais (typescript-eslint, eslint-config-next), prettier, vitest e @testing-library/react (web), jest/ts-jest + supertest (api, padrão Nest). Estilo: CSS Modules + CSS variables do `packages/ui` (sem Tailwind e sem kit de componentes de terceiros, para ficar fiel ao design). Qualquer outro pacote precisa de justificativa na proposta da spec.

## Convenções

- Código e identificadores em inglês; textos da interface e README em português.
- Scripts em todo workspace: `build`, `lint`, `typecheck`, `test`, `dev`. O `turbo.json` orquestra esses scripts. Da raiz do repositório, `npm run build|lint|typecheck|test` precisa passar ao fim de **toda** etapa a partir da etapa 2.
- Cada handler de command/query da api ganha teste unitário; cada fluxo HTTP de auth ganha teste e2e com supertest.
- Nada de regra de negócio: o dashboard usa dados mockados de `apps/web/lib/mocks`.
- Segredos só via `.env` (nunca commitados); cada app tem um `.env.example`.

## Fase 1 · Fundamentos: design e monorepo

1. **Design system e telas de referência** · `01-design-system-referencia` · ✔ — Cria `design/`: se houver `design/handoff/` do Claude Design, extrai dele os tokens (cores, tipografia, espaçamento, raios, sombras) e o inventário de telas; se não houver, define um design system neutro e simples e especifica, em markdown, cada tela (landing, login, registro, layout privado com top bar e dropdown, perfil e dashboard com cards de métricas, gráfico, tabela e atividades). Nenhum código de app nesta etapa; o resultado é a referência visual das etapas seguintes.
2. **Scaffold do monorepo Turborepo** · `02-scaffold-monorepo` · ✔ — Cria `` com npm workspaces, `turbo.json` e os pacotes `tsconfig`, `eslint-config` e `shared` (vazio, só a estrutura). Inclui `apps/web` (Next.js App Router, porta 3000, página placeholder) e `apps/api` (NestJS, porta 4000, prefixo `/api`, rota `GET /api/health`). Todo workspace com scripts build/lint/typecheck/test/dev; `npm run build|lint|typecheck|test` passa da raiz do monorepo e há um teste mínimo em cada app.
3. **Pacote UI com componentes base** · `03-pacote-ui-base` · ✔ — Cria `packages/ui` com os tokens da referência em CSS variables e os componentes base em React + CSS Modules: Button, Input, Label/FormField, Card, Avatar, Dropdown/Menu, Alert, Spinner e Table. Fiel aos tokens de `design/`. O web importa os estilos globais e usa um componente na página placeholder. Testes de renderização com vitest.

## Fase 2 · API: autenticação e usuário com CQRS

4. **Infraestrutura CQRS e persistência** · `04-api-infra-cqrs` · ✔ — Configura no `apps/api` o `CqrsModule`, o `@nestjs/config` com validação de env (porta, JWT_SECRET, DATABASE_URL, WEB_ORIGIN), o Prisma com SQLite e o modelo `User`, mais o `PrismaService`, o ValidationPipe com schemas zod do `packages/shared`, CORS com credentials e o cookie-parser. Cria o módulo `usuario` vazio com o repositório de usuário. Sem endpoints de negócio ainda.
5. **Registro e login** · `05-api-registro-login` · ✔ — Módulo `auth`: `RegisterUserCommand` (cria o usuário com hash bcrypt, e-mail único, publica `UserRegisteredEvent` com handler de log) e `LoginCommand` (valida as credenciais e emite o JWT). `POST /api/auth/register` e `POST /api/auth/login` gravam o cookie httpOnly. DTOs no `packages/shared`. Testes unitários dos handlers e e2e com supertest (sucesso, e-mail duplicado, senha errada).
6. **Sessão, guard e logout** · `06-api-sessao-logout` · ✔ — `JwtAuthGuard` lê o cookie e injeta o usuário atual (decorator `@CurrentUser`). `GetSessionQuery` em `GET /api/auth/session` retorna o usuário logado ou 401. `LogoutCommand` em `POST /api/auth/logout` limpa o cookie. Testes unitários e e2e do ciclo login → session → logout → session 401.
7. **Perfil do usuário** · `07-api-perfil-usuario` · ✔ — Módulo `usuario`: `GetProfileQuery` (`GET /api/users/me`), `UpdateEmailCommand` (`PATCH /api/users/me/email`, valida a unicidade) e `ChangePasswordCommand` (`PATCH /api/users/me/password`, exige a senha atual e publica `PasswordChangedEvent`). Todas as rotas passam pelo guard. DTOs no shared; testes unitários dos handlers e e2e com os casos de erro.

## Fase 3 · Web: área pública

8. **Cliente HTTP e sessão no web** · `08-web-cliente-sessao` · ✔ — Cria `apps/web/lib/api`, um cliente fetch tipado com os DTOs do shared, `credentials: include` e erros normalizados, base em `NEXT_PUBLIC_API_URL`. Inclui o helper server-side `getSession()`, que repassa o cookie para `GET /api/auth/session`, e um contexto/hook `useSession` para client components. Testes com fetch mockado. Sem telas novas.
9. **Landing page** · `09-web-landing-page` · ✔ — Implementa `/` no grupo `(publico)` fiel à referência de `design/`: header com links Entrar/Criar conta, hero, seção de recursos genéricos e rodapé, com os componentes do `packages/ui`. Layout responsivo. Teste de renderização dos elementos principais.
10. **Login e registro** · `10-web-login-registro` · ✔ — Telas `/login` e `/registro` fiéis ao design, com validação zod no cliente (mesmos schemas do shared), estados de carregamento e erro vindos da api, e redirecionamento para `/dashboard` em caso de sucesso. Usuário já logado que acessa essas páginas também é redirecionado. Testes de formulário com vitest + testing-library.

## Fase 4 · Web: área privada

11. **Guard de rota e layout privado** · `11-web-layout-privado` · ✔ — `middleware.ts` redireciona para `/login` quem não tem o cookie de sessão; o layout `(privado)` confirma a sessão com `getSession()`. Top bar fiel ao design, com logo, navegação (Dashboard, Perfil) e dropdown do usuário (e-mail, Perfil, Sair). Sair chama o logout e volta para `/login`. Testes do dropdown e da lógica de redirecionamento.
12. **Perfil ponta a ponta** · `12-web-perfil-usuario` · ✔ — Página `/perfil` fiel ao design com dois formulários independentes: editar e-mail (chama `PATCH /users/me/email` e atualiza a top bar) e trocar senha (senha atual, nova e confirmação; chama `PATCH /users/me/password`). Feedback de sucesso e erro com Alert. Testes dos formulários com o cliente mockado.
13. **Dashboard mockado** · `13-web-dashboard-mock` · ✔ — Página `/dashboard` fiel ao design com dados de `lib/mocks`: linha de cards de métricas, gráfico (recharts) com as cores dos tokens, tabela genérica e lista de atividades recentes. Componentes de dashboard reutilizáveis em `apps/web/components/dashboard`. Sem chamadas à api. Testes de renderização.

## Fase 5 · Integração e acabamento

14. **Integração, ambiente e README** · `14-integracao-env-readme` · ✔ — Cria `.env.example` em cada app e um script `dev` na raiz do monorepo que sobe web (3000) e api (4000) via turbo, além de `db:migrate`/`db:seed` com usuário demo. Escreve o `README.md` (stack, estrutura, como rodar, como adicionar um command/query, como trocar o SQLite) e revisa a consistência geral (lint, tipos e código morto). Todos os comandos de verificação passam.

## Fora do escopo

- Operar o **Claude Design** em si e exportar o bundle de handoff: isso é trabalho humano fora do loop. O loop só **consome** o bundle, se ele for colocado em `design/handoff/`.
- Qualquer regra de negócio ou domínio específico; dados reais no dashboard.
- Recuperação de senha por e-mail, verificação de e-mail, login social/OAuth, 2FA, papéis e permissões (RBAC), multi-tenant.
- Envio de e-mails, upload de arquivos e avatar, internacionalização, tema escuro (a menos que o design o defina).
- Banco de produção (Postgres etc.), Docker, CI/CD e deploy.
- Testes e2e de navegador (Playwright/Cypress).
- Alterações em `tools/` e `.devkit/`.

## Verificações

- Tipos: `npm run typecheck` (em `.`)
- Lint: `npm run lint` (em `.`)
- Testes: `npm run test` (em `.`)
- Build: `npm run build` (em `.`)
