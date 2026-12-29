# Login e registro

## Por quê

A landing (etapa 9) aponta "Entrar" para `/login` e "Criar conta" para
`/registro`, mas essas rotas ainda não existem. A api já registra, autentica
e devolve a sessão (etapas 5 e 6), e o web já tem o cliente tipado (etapa 8).
Falta a ponte visível: as duas telas de autenticação, fiéis a
`projeto-web/design/telas/02-login.md` e `03-registro.md` (não existe
`design/handoff/`, então essas especificações são a fonte da verdade), com
validação no cliente pelos mesmos schemas do `packages/shared`, os estados de
carregamento e de erro da api e o redirecionamento para `/dashboard`.

O ponto de partida já oferece:

- em `@projeto-web/shared`: `loginRequestSchema` e `registerRequestSchema`
  com as mensagens exatas do design ("Informe o e-mail.", "Informe um e-mail
  válido.", "Informe a senha.", "A senha deve ter pelo menos 8
  caracteres."), `emailSchema` com `trim()` e os tipos `LoginRequest` e
  `RegisterRequest`;
- em `apps/web/lib/api` (etapa 8): `login()`, `register()`, `ApiError`
  (`status`, `message`, `issues?`), `isApiError()` e o `getSession()`
  server-side (sem cookie ou 401 → `null`; rede e 5xx lançam);
- na api: 401 "E-mail ou senha incorretos." no login e 409 "Este e-mail já
  está cadastrado." no registro; ambos gravam o cookie httpOnly no sucesso;
- em `@projeto-web/ui`: `Card` (`variant="raised"`, padding `--space-6` →
  `--space-8` em 768 px já embutido), `FormField` (ids `{id}-help` e
  `{id}-error`, `aria-describedby` e `aria-invalid` automáticos), `Input`
  (repassa `ref`, React 19), `Button` (`loading` + `loadingLabel`, com
  `aria-busy` e Spinner), `Alert` (`error` com `role="alert"`), as classes
  globais `heading-1` e `caption` e o token `--layout-auth-card-width`
  (400 px);
- da etapa 9 (entregue): `Logo` (`full`, `compact`, `responsive`) e
  `logoLinkClassName()` no `packages/ui`, e o grupo `app/(publico)` só com
  `page.tsx` (a landing monta o próprio header, sem `layout.tsx` no grupo);
  o `LandingHeader` já aponta para `/login` e `/registro`;
- no web, os imports entre arquivos são relativos (o alias `@/*` existe no
  `tsconfig`, mas o `vitest.config.mts` não o resolve).

## O que muda

### `packages/ui`: Link de texto (componentes.md, 10.3)

- `packages/ui/src/components/text-link/TextLink.ts` +
  `TextLink.module.css` + `TextLink.test.tsx`, exportando
  `textLinkClassName(className?)` no `src/index.ts`.
- Estilo: cor `--color-primary`, `--font-weight-medium`, sublinhado sempre
  visível com `text-underline-offset: var(--space-1)`, tamanho herdado; hover
  em `--color-primary-hover`; foco com o contorno das regras gerais e
  `border-radius: var(--radius-sm)`.
- Só a função de classe, no mesmo padrão de `buttonClassName` e
  `logoLinkClassName`: as telas usam `next/link` sem acoplar o pacote ao
  Next.

### `apps/web`: rotas e layout de autenticação

```
apps/web/
├── app/(publico)/(autenticacao)/
│   ├── layout.tsx              # redireciona quem tem sessão + moldura comum
│   ├── layout.module.css
│   ├── layout.test.tsx
│   ├── login/page.tsx          # metadata + <LoginForm />
│   └── registro/page.tsx       # metadata + <RegisterForm />
├── components/auth/
│   ├── AuthCard.tsx (+ .module.css)   # Card raised com h1 + descrição
│   ├── LoginForm.tsx (+ .test.tsx)
│   ├── RegisterForm.tsx (+ .test.tsx)
│   └── AuthForm.module.css            # espaçamentos do formulário
└── lib/forms/
    ├── validation.ts           # issues do zod → { campo: mensagem }
    └── validation.test.ts
```

- **Grupo aninhado `(autenticacao)`** dentro de `(publico)`: não muda as URLs
  (`/login`, `/registro`) e dá às duas telas um único `layout.tsx`, sem
  afetar a landing.
- **Layout (Server Component, `async`)**:
  - chama `getSession()`; com usuário, `redirect('/dashboard')` de
    `next/navigation` antes de renderizar qualquer coisa;
  - se `getSession()` lançar (api fora do ar), a tela é renderizada
    normalmente: quem tenta entrar recebe o erro genérico no envio;
  - moldura do design (bloco 1 e 2): `<main>` em `--color-bg`,
    `min-height: 100vh`, coluna centralizada e alinhada pelo topo, padding
    `--space-8` (topo e base) e margem lateral `--layout-gutter-mobile`; a
    partir de 768 px, topo `--space-12`; `<Link href="/">` com
    `logoLinkClassName()` e `Logo variant="full"`, `--space-8` até o Card.
- **`AuthCard`**: `Card variant="raised"` sem `title` (para não usar o
  `heading-3`), largura 100% com máximo `--layout-auth-card-width`, `<h1
  class="heading-1">`, descrição `<p class="caption">` a `--space-2`, e o
  conteúdo a `--space-6`.
- **Páginas**: Server Components que exportam `metadata.title`
  ("Entrar · Projeto Web" e "Criar conta · Projeto Web") e renderizam o
  formulário (client component).

### Formulários (`'use client'`)

Comum aos dois, exatamente como nas tabelas de "Campos", "Textos da
interface" e "Estados" das telas:

- `<form noValidate>`; `FormField` com os `id`, `type`, `autoComplete`,
  `inputMode` e placeholders da tabela "Campos"; sem `autoFocus`.
- **Validação no cliente** com `loginRequestSchema.safeParse` /
  `registerRequestSchema.safeParse` do shared, convertida por
  `lib/forms/validation.ts` em `{ [campo]: primeira mensagem }`. Envio com
  erro: mensagens abaixo dos campos, foco no primeiro campo inválido (na
  ordem visual), nada vai à api. Depois do primeiro envio, cada campo é
  revalidado no `onChange` e no `onBlur`.
- O valor enviado é o `data` do `safeParse` (e-mail aparado; a senha não).
- **Carregando**: `Button` `primary` `lg` `block` com `loading` e
  `loadingLabel` ("Entrando…" / "Criando conta…"); os campos continuam
  editáveis e um novo envio é ignorado por uma `ref` de "enviando".
- **Erro da api**: `Alert variant="error"` acima dos campos, a `--space-4`
  do primeiro; os valores são mantidos (senha inclusive); o Alert some no
  próximo envio ou ao editar qualquer campo; o botão volta ao rótulo normal.
- **Sucesso**: `router.replace('/dashboard')` (`useRouter` de
  `next/navigation`) seguido de `router.refresh()`; o botão segue carregando
  até a navegação.
- **Link no rodapé do Card**: parágrafo `caption` centralizado, a
  `--space-6` do botão, com só a palavra de ação em `<Link>` +
  `textLinkClassName()`.

**Login** (`LoginForm`): campos E-mail e Senha; 401 → "E-mail ou senha
incorretos."; qualquer outro erro (inclusive `status: 0`) → "Não foi
possível entrar agora. Tente novamente em instantes."; rodapé "Não tem uma
conta? **Criar conta**" → `/registro`.

**Registro** (`RegisterForm`): campos E-mail, Senha (ajuda "Use pelo menos 8
caracteres.") e Confirmar senha (`passwordConfirmation`). A confirmação é só
do cliente: vazia → "Confirme a senha."; diferente → "As senhas não
coincidem."; mudar a senha (depois do primeiro envio) revalida também a
confirmação. Erros da api: 409 → erro de campo "Este e-mail já está
cadastrado." em E-mail, com foco nele, que some ao editar o e-mail; 400 →
Alert "Verifique os dados informados e tente novamente."; outros → Alert
"Não foi possível criar a conta agora. Tente novamente em instantes.";
rodapé "Já tem uma conta? **Entrar**" → `/login`. A api recebe só `email` e
`password`.

### Testes (vitest + testing-library)

- `next/navigation` mockado (`useRouter` com `replace`/`refresh` e
  `redirect`) e `lib/api` mockado com `vi.mock` pelo caminho relativo
  (`login`, `register`; `ApiError` real); `lib/api/session` mockado no
  teste do layout.
- `LoginForm.test.tsx`: estado inicial (sem erros, sem Alert, sem foco);
  envio vazio mostra as duas mensagens, `aria-invalid`, foco no e-mail e não
  chama `login`; e-mail inválido; revalidação ao digitar depois do envio;
  e-mail aparado no envio; carregando ("Entrando…", `aria-busy`) e duplo
  envio ignorado; 401 e erro de rede com as mensagens do design, valores
  mantidos e Alert que some ao editar; sucesso chama `replace('/dashboard')`;
  link "Criar conta" para `/registro`.
- `RegisterForm.test.tsx`: ajuda da senha e `aria-describedby`
  `password-help` → `password-error`; senha curta; confirmação vazia e
  diferente; mudar a senha revalida a confirmação; 409 vira erro de campo
  com foco no e-mail e some ao editar; 400 e outros erros no Alert; o corpo
  enviado não tem `passwordConfirmation`; sucesso redireciona; link
  "Entrar" para `/login`.
- `layout.test.tsx`: com sessão chama `redirect('/dashboard')`; sem sessão
  e com `getSession()` lançando renderiza o `main`, o link do logo para `/`
  e os filhos.
- `validation.test.ts`: primeira mensagem por campo, campos sem erro
  ausentes, `data` repassado no sucesso.
- `TextLink.test.tsx` (`packages/ui`): `textLinkClassName()` devolve a classe
  do módulo e concatena a extra.

## O que fica de fora

- `middleware.ts`, layout `(privado)` e top bar: fica para a etapa 11. O
  redirecionamento de quem tem sessão nesta etapa é só no layout de
  autenticação.
- `/dashboard` só passa a existir nas etapas 11 e 13: até lá o
  redirecionamento de sucesso leva a um 404 do Next, sem erro de build.
- `SessionProvider`/`useSession` nas telas públicas: o provider é montado no
  layout privado (etapa 11); o login não precisa atualizar contexto.
- "Esqueci minha senha", verificação de e-mail, login social, termos de uso
  e testes e2e de navegador: fora do escopo do plano.
- `.env.example` do web: etapa 14.

## Critérios de aceite

- `/login` e `/registro` existem dentro de `app/(publico)`, com o layout de
  autenticação, os textos, campos, estados, mensagens, landmarks e tokens de
  `02-login.md` e `03-registro.md`, e as mudanças em 768 px.
- A validação do cliente usa `loginRequestSchema` e `registerRequestSchema`
  do `@projeto-web/shared`; o web não declara regras próprias de e-mail nem
  de senha (só a confirmação).
- Sucesso de login ou registro leva a `/dashboard`; quem já tem sessão e abre
  `/login` ou `/registro` é redirecionado para `/dashboard` no servidor.
- `textLinkClassName` exportado pelo `packages/ui`.
- Nenhuma dependência nova; nada fora de `projeto-web/` muda.
- Da pasta `projeto-web/`, `npm run build`, `npm run lint`,
  `npm run typecheck` e `npm run test` passam.

## Decisões tomadas sem consulta

- Proposta escrita antes da entrega da etapa 9 e revisada depois dela: os
  nomes `Logo`, `logoLinkClassName` e o grupo `app/(publico)` conferem com o
  código entregue; só mudaram o nome do arquivo do Link de texto
  (`TextLink.ts`, no padrão `PascalCase` dos outros componentes) e os
  imports e mocks, que passam a ser relativos como na landing, porque o
  vitest do web não resolve o alias `@/*`.
- Grupo aninhado `app/(publico)/(autenticacao)` com um `layout.tsx` comum:
  mantém as rotas no grupo `(publico)` exigido pelo plano, centraliza o
  redirecionamento e a moldura e não afeta a landing.
- Redirecionamento de quem tem sessão feito no servidor com `getSession()` +
  `redirect()`, e não no `middleware.ts` (que é da etapa 11) nem no cliente
  (o design pede o redirecionamento "antes de ver a tela").
- Se `getSession()` lançar (api fora do ar ou 5xx), o layout mostra a tela
  em vez de quebrar: é a opção menos destrutiva para uma página pública, e o
  erro aparece no envio com a mensagem genérica do design.
- Validação no cliente com `safeParse` dos schemas do shared, sem `zod` como
  dependência do web (os schemas chegam prontos do `@projeto-web/shared`,
  como já decidido na etapa 8). A confirmação de senha é uma checagem simples
  no `RegisterForm`, sem schema novo no shared: o design diz que ela é só do
  cliente e o shared guarda o contrato web ↔ api.
- Os formulários usam estado controlado do React e `ref` nos Inputs para o
  foco; nenhuma biblioteca de formulário (não está na lista de pacotes
  permitidos).
- Duplo envio bloqueado por uma `ref` além do `disabled` do `Button`
  carregando, porque o Enter em um campo ainda dispara `submit` no form.
- Sucesso usa `router.replace` (o login não fica no histórico) e
  `router.refresh()` (o servidor relê o cookie novo).
- O Link de texto vira `textLinkClassName()` no `packages/ui`, mesmo padrão
  do `buttonClassName` e do `logoLinkClassName`, já que esta é a primeira
  tela a usá-lo (a etapa 9 o deixou para cá).
- O título da página fica em `<h1 class="heading-1">` dentro de um `Card`
  sem `title`, porque o `title` do Card sempre aplica `heading-3`; nenhuma
  mudança no Card.
- O padding responsivo do Card `raised` (`--space-6` → `--space-8`) já é o
  do componente; o CSS da tela só cuida da largura máxima e da moldura.
- `metadata.title` é declarado como texto completo em cada página
  ("Entrar · Projeto Web"), sem criar um `title.template` no layout raiz,
  para não alterar o título da landing.
- `lib/forms/validation.ts` aceita qualquer objeto com `safeParse()` no
  formato do zod (tipo estrutural local), para o web não importar `zod`
  direto; devolve `{ success, data }` ou `{ success, errors }` com a primeira
  mensagem de cada campo.
- O espaço de `--space-8` entre o Logo e o Card é o `gap` da coluna do
  `<main>` no layout; o padding lateral do `<main>` é a margem
  `--layout-gutter-mobile` do design.
- `AuthCard` zera as margens do `h1` e do `p` (o reset do `packages/ui` não
  as remove) e aplica as distâncias do design só por `margin-top`.
- Lote 1 da aplicação: o `LoginForm` da tarefa 4.1 valida, mostra os erros e
  foca o primeiro inválido, mas ainda não chama a api; o envio, o carregando
  e os erros da api entram na tarefa 4.2 (lote seguinte).
- Sem `node_modules` nem `package-lock.json` em `projeto-web/` no momento do
  lote 1: as verificações (vitest, tsc, eslint) não puderam rodar e nenhuma
  dependência foi instalada, porque um `npm install` sem lockfile resolveria
  versões novas e criaria o lockfile do zero (mudança de ambiente fora desta
  spec). A verificação fica para o devkit/etapa 6.2 com o ambiente restaurado.
- Lote 2: o rodapé "Não tem uma conta? / Já tem uma conta?" é um
  `components/auth/AuthFooter.tsx` (parágrafo `caption` centralizado + `Link`
  com `textLinkClassName()`) renderizado pela página, depois do formulário,
  dentro do `AuthCard` (como pede a tarefa 4.3/5.3). Os testes dos
  formulários renderizam a página para conferir o link.
- O erro 409 ("Este e-mail já está cadastrado.") fica num estado próprio do
  `RegisterForm`, separado dos erros de validação: a revalidação ao sair do
  campo não o apaga (o design diz que ele some só quando o e-mail é editado).
  Ele também é limpo num novo envio, para a api responder de novo.
- Qualquer erro que não seja `ApiError` (ex.: exceção inesperada) cai na
  mensagem genérica do Alert, como "qualquer outro erro" do design.
- `lib/api` é mockado nos testes com `importOriginal` e só `login`/`register`
  trocados, para o `ApiError` e o `isApiError` serem os reais.
- Lote 2 também sem `node_modules`/`package-lock.json` em `projeto-web/`: os
  testes, o typecheck e o lint deste lote não puderam rodar nesta sessão e
  nenhuma dependência foi instalada; ficam para a tarefa 6.2/devkit.
- Lote 3 (6.2): o ambiente segue sem `node_modules`/`package-lock.json` e a
  instalação não é autorizada, então build, lint, typecheck e test foram
  registrados como inviáveis, sem contorno. Foi feita só a checagem de
  sintaxe com o `typescript` de `cli/node_modules` (leitura). Seis linhas de
  teste acima de 100 caracteres foram quebradas no formato do Prettier, e um
  título de teste do `RegisterForm` foi encurtado ("campo E-mail" → "E-mail")
  para caber na linha sem reindentar o corpo; o comportamento testado não
  mudou.
