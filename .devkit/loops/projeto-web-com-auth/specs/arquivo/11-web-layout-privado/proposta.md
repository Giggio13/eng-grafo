# Guard de rota e layout privado

## Por quê

O login e o registro (etapa 10) levam a `/dashboard`, mas a área privada
ainda não existe: não há `middleware.ts`, não há grupo `app/(privado)` nem a
moldura da área logada. Esta etapa cria a proteção das rotas privadas e o
layout comum de `/dashboard` e `/perfil`, fiel a
`projeto-web/design/telas/04-layout-privado.md` (não existe `design/handoff/`,
então essa especificação é a fonte da verdade), com a top bar, a navegação
principal e o menu do usuário com "Sair".

O ponto de partida já oferece:

- em `@projeto-web/shared`: `SESSION_COOKIE_NAME` (`'session'`) e o tipo
  `AuthUser`;
- em `apps/web/lib/api` (etapa 8): `getSession()` server-side em
  `lib/api/session.ts` (sem cookie ou 401 → `null`; rede e 5xx lançam; com
  `cache()` por renderização), `SessionProvider`/`useSession` em
  `lib/api/session-context.tsx` (`initialUser`, `user`, `signOut()` que chama
  `POST /auth/logout`, zera o usuário e relança o erro) e `logout()`;
- em `@projeto-web/ui`: `Logo` (`responsive` = `compact` abaixo de `sm`,
  `full` a partir dele) e `logoLinkClassName()`; `Avatar` (`sm`/`md`,
  `aria-hidden`); `Spinner` (`sm`/`md`, `role="status"` com `label`, ou
  `decorative`); `Alert`; `Dropdown`, `DropdownHeader`, `DropdownItem`
  (`href` → `<a>`, sem `href` → `<button>`, `variant="danger"`, `onSelect`)
  e `DropdownSeparator`, já com o teclado e a acessibilidade de
  `componentes.md` (seção 8); a classe global `visually-hidden`, `caption` e
  os tokens `--layout-topbar-height`, `--layout-max-width`,
  `--layout-gutter-*` e `--z-sticky`;
- no web: `app/layout.tsx` raiz, o grupo `app/(publico)` (landing, e da
  etapa 10 o subgrupo `(autenticacao)` com `/login` e `/registro`), Next 16 +
  React 19, vitest com jsdom e imports relativos (o vitest não resolve o
  alias `@/*`).

Falta no `Dropdown`, para cumprir o design da tela 04: o estado "Saindo"
(gatilho `disabled` + `aria-busy` e o "▾" trocado por um Spinner `sm`), o
item da rota atual (`aria-current="page"` + fundo suave primário) e um jeito
de os itens-link navegarem pelo roteador do Next sem acoplar o pacote a ele.

## O que muda

### `packages/ui`: ajustes no Dropdown (componentes.md, 8; tela 04, blocos 4 e "Saindo")

- `Dropdown` ganha `busy?: boolean`: com `true`, o gatilho fica `disabled` e
  `aria-busy="true"`, o menu fecha se estiver aberto e o indicador "▾" dá
  lugar a um `Spinner size="sm" decorative`. Sem `busy`, nada muda.
- `DropdownItem` ganha `current?: boolean`: aplica `aria-current="page"` e
  a classe com fundo `--color-primary-soft` e texto
  `--color-primary-soft-text` (hover e foco iguais ao ativo, mantendo o
  contorno de foco interno).
- `onSelect` passa a receber o evento de clique
  (`onSelect?: (event: MouseEvent<HTMLElement>) => void`), compatível com os
  usos atuais. Assim a tela pode chamar `event.preventDefault()` e navegar
  com `router.push`, mantendo o `href` real no `<a>`.
- Testes novos em `Dropdown.test.tsx` para `busy`, `current` e o evento do
  `onSelect`; os testes atuais continuam passando.

### `apps/web`: guarda de rota

```
apps/web/
├── middleware.ts                 # só lê o cookie e redireciona
├── middleware.test.ts            # @vitest-environment node
└── lib/auth/
    ├── private-routes.ts         # PRIVATE_ROUTES, isPrivatePath(), isActivePath()
    └── private-routes.test.ts
```

- `lib/auth/private-routes.ts`: `PRIVATE_ROUTES = ['/dashboard', '/perfil']`,
  `LOGIN_PATH = '/login'`, `isPrivatePath(pathname)` e
  `isActivePath(pathname, href)` (igual ao `href` ou começa com `{href}/`,
  regra do bloco 3 do design; usada pelo middleware e pela navegação).
- `middleware.ts` (raiz do `apps/web`): se o caminho é privado e a requisição
  não tem o cookie `SESSION_COOKIE_NAME` (ou ele está vazio),
  `NextResponse.redirect(new URL('/login', request.url))`; senão
  `NextResponse.next()`. `config.matcher` com `'/dashboard/:path*'` e
  `'/perfil/:path*'`. O middleware só confere a presença do cookie; a
  validade é confirmada pelo layout.
- O layout `(privado)` (abaixo) chama `getSession()`; `null` →
  `redirect('/login')` de `next/navigation` antes de renderizar a top bar.

### `apps/web`: layout privado

```
apps/web/
├── app/(privado)/
│   ├── layout.tsx               # Server Component async: getSession + providers
│   ├── layout.test.tsx
│   └── loading.tsx              # Spinner md "Carregando…" centralizado no <main>
├── components/private/
│   ├── PrivateShell.tsx (+ .module.css, .test.tsx)  # header + <main> + Alert de erro ao sair
│   ├── TopBar.tsx (+ .module.css)                   # logo, navegação, menu
│   ├── MainNav.tsx (+ .module.css, .test.tsx)       # links Dashboard/Perfil (a partir de md)
│   └── UserMenu.tsx (+ .module.css, .test.tsx)      # Dropdown do usuário + Sair
└── lib/hooks/
    ├── use-media-query.ts
    └── use-media-query.test.ts
```

- **`layout.tsx`** (Server Component, `async`): `getSession()`; sem usuário
  → `redirect('/login')`. Com usuário, renderiza
  `<SessionProvider initialUser={user}><PrivateShell>{children}</PrivateShell></SessionProvider>`.
  Se `getSession()` lançar (api fora do ar, 5xx), o erro sobe para o
  tratamento padrão do Next: a área privada não é mostrada sem sessão
  confirmada.
- **`PrivateShell`** (`'use client'`): guarda o estado de saída
  (`idle | signing-out | error`) e renderiza `<TopBar>` e o `<main>`. O
  `<main>` tem largura máxima `--layout-max-width`, centralizado, padding
  `--space-6` + `--layout-gutter-mobile`, e a partir de 768 px `--space-8` +
  `--layout-gutter-desktop`. Em erro, mostra no topo do `<main>`, antes dos
  filhos, um `Alert variant="error"` "Não foi possível sair agora. Tente
  novamente em instantes." com `--space-6` abaixo dele; o Alert some na
  próxima navegação (mudança de `usePathname()`) e na próxima tentativa de
  sair.
- **`TopBar`**: `<header>` `position: sticky`, `top: 0`,
  `z-index: var(--z-sticky)`, altura `--layout-topbar-height`, fundo
  `--color-surface`, borda inferior `1px` `--color-border` e
  `--shadow-sm`; contêiner interno com `--layout-max-width`, gutters do
  design e itens centralizados na vertical, sem quebra de linha. Esquerda:
  `<Link href="/dashboard">` com `logoLinkClassName()` e
  `Logo variant="responsive"`. Depois, `MainNav` a `--space-8` do logo. À
  direita (`margin-left: auto`): `UserMenu`.
- **`MainNav`** (`'use client'`, por causa do `usePathname()`):
  `<nav aria-label="Navegação principal">` oculto abaixo de 768 px
  (`display: none`), com `<ul>`/`<li>` em `gap: var(--space-1)` e
  `next/link` para "Dashboard" e "Perfil". Cada link: `inline-flex`, altura
  `--control-height-md`, padding `--space-3`, `--radius-md`,
  `--font-size-sm`, `--font-weight-medium`, sem sublinhado; padrão
  `--color-text-muted`, hover `--color-text` em `--color-surface-muted`,
  ativo (`isActivePath`) `--color-primary-soft-text` em
  `--color-primary-soft` com `aria-current="page"`, ativo + hover igual ao
  ativo; transições em `--duration-fast` / `--ease-standard`.
- **`UserMenu`** (`'use client'`): usa `useSession()` e `usePathname()`.
  - `Dropdown aria-label="Menu do usuário"` com `trigger` = `Avatar sm` do
    e-mail e `busy` durante a saída.
  - `DropdownHeader`: `Avatar md` e, a `--space-3`, "Conectado como"
    (`caption`) e o e-mail (`--font-size-sm`, `--font-weight-medium`,
    `--color-text`, truncado com reticências e com `title` = e-mail).
  - Separador; itens-link: "Dashboard" só abaixo de 768 px e "Perfil"
    sempre, com `current` pela mesma `isActivePath`; o `onSelect` faz
    `preventDefault()` e `router.push(href)` (sem interceptar clique com
    Ctrl/Meta/Shift ou botão do meio).
  - Separador; `DropdownItem variant="danger"` "Sair".
  - Ao sair: o menu fecha, o estado vira `signing-out`, um `role="status"`
    com `<span class="visually-hidden">Saindo…</span>` anuncia a ação e
    `signOut()` é chamado. Sucesso → `router.replace('/login')` e
    `router.refresh()`, sem mensagem (o gatilho segue ocupado até a
    navegação). Erro → estado `error` no `PrivateShell` e o gatilho volta ao
    normal. Novo clique em "Sair" durante a saída é ignorado.
- **`useMediaQuery(query)`**: `useSyncExternalStore` sobre `matchMedia`, com
  `false` no servidor; o `UserMenu` usa `'(min-width: 768px)'` para decidir
  se renderiza o item "Dashboard" (o item não pode só ser escondido por CSS,
  porque o teclado do Dropdown focaria um item invisível).
- **`loading.tsx`**: `<div>` centralizado com `Spinner size="md"` (texto
  padrão "Carregando…"); como fica dentro do layout, a top bar continua
  visível.

### Testes (vitest + testing-library)

- `next/navigation` mockado (`useRouter` com `push`/`replace`/`refresh`,
  `usePathname`, `redirect` que lança como o real) e `lib/api/session` /
  `lib/api/auth` mockados pelo caminho relativo.
- `private-routes.test.ts`: `isPrivatePath` (`/dashboard`, `/perfil`,
  subcaminhos; `/`, `/login`, `/dashboards` não) e `isActivePath`.
- `middleware.test.ts` (ambiente `node`, `NextRequest` real): sem cookie em
  `/dashboard` e `/perfil/x` → 307 para `/login`; cookie vazio → redireciona;
  com cookie → segue; o `matcher` cobre as duas rotas.
- `layout.test.tsx`: sem sessão chama `redirect('/login')` e não renderiza a
  top bar; com sessão renderiza `banner`, `main`, o e-mail no menu e os
  filhos; `getSession()` lançando → o erro é propagado.
- `MainNav.test.tsx`: landmark "Navegação principal", links e
  `aria-current` em `/dashboard`, `/perfil` e `/perfil/algo`.
- `UserMenu.test.tsx` (testes do dropdown): gatilho "Menu do usuário" com as
  iniciais; abrir mostra "Conectado como", o e-mail com `title`, Perfil e
  Sair; "Dashboard" só com `matchMedia` falso; item atual com
  `aria-current`; escolher Perfil chama `router.push('/perfil')`; Sair chama
  `signOut`, mostra "Saindo…", deixa o gatilho `disabled`/`aria-busy` e, no
  sucesso, `router.replace('/login')`; no erro, o gatilho volta ao normal.
- `PrivateShell.test.tsx`: erro ao sair mostra o Alert do design antes do
  conteúdo; o Alert some ao mudar o `pathname` e numa nova tentativa.
- `use-media-query.test.ts`: valor inicial e atualização ao disparar o
  `change` do `matchMedia` mockado.
- `packages/ui/.../Dropdown.test.tsx`: `busy`, `current` e o evento no
  `onSelect`.

## O que fica de fora

- Páginas `/perfil` e `/dashboard` e o Cabeçalho de página (componentes,
  10.2): ficam para as etapas 12 e 13. Até lá, com sessão, as rotas
  privadas dão 404 do Next; sem sessão, o middleware já redireciona.
- Atualizar a top bar quando o e-mail muda (`setUser` no formulário de
  perfil) e o redirecionamento para `/login` quando uma chamada da área
  privada responde 401 ("Sessão expirada durante o uso"): fica para a
  etapa 12, que faz as primeiras chamadas da api na área privada.
- Parâmetro de retorno (`?next=`) no redirecionamento para `/login`: o design
  não o define.
- `.env.example` do web: etapa 14.
- Testes e2e de navegador: fora do escopo do plano.

## Critérios de aceite

- Sem o cookie `session`, `/dashboard` e `/perfil` (e subcaminhos) redirecionam
  para `/login` no `middleware.ts`; com cookie inválido, o layout
  `(privado)` redireciona para `/login` via `getSession()` sem renderizar a
  top bar.
- O layout privado tem a top bar, a navegação principal, o menu do usuário,
  o `<main>`, o `loading.tsx` e os estados "Saindo", "Saída concluída" e
  "Erro ao sair" com os textos, tokens, landmarks e mudanças em 640 e 768 px
  de `04-layout-privado.md`.
- "Sair" chama `POST /auth/logout` pelo `signOut()` do `SessionProvider` e
  volta para `/login`.
- `Dropdown` com `busy`, `DropdownItem` com `current` e `onSelect(event)`
  exportados pelo `packages/ui`, sem quebrar os testes existentes.
- Nenhuma dependência nova; nada fora de `projeto-web/` muda.
- Da pasta `projeto-web/`, `npm run build`, `npm run lint`,
  `npm run typecheck` e `npm run test` passam.

## Decisões tomadas sem consulta

- Proposta escrita antes da entrega da etapa 10 e revisada depois dela,
  contra o código entregue: o subgrupo `app/(publico)/(autenticacao)`, o
  `getSession()` com `cache()`, o `SessionProvider` ainda não montado em
  nenhuma rota, o `Dropdown` sem `busy`/`current` e com `onSelect: () => void`,
  e o padrão de testes com `vi.mock('next/navigation')` e caminhos relativos
  (`LoginForm.test.tsx`) estão como a proposta supõe. Nada precisou mudar.
- O repositório está sem `node_modules` neste momento; a etapa não adiciona
  dependências, então a instalação a partir do lockfile existente é só o
  pré-requisito para rodar build, lint, typecheck e test.
- `middleware.ts`, como pedem o plano e o design, mesmo o Next 16 preferindo
  o novo nome `proxy.ts`. Se a versão instalada não aceitar mais
  `middleware.ts` (erro de build, não só aviso), a mesma lógica vai para
  `proxy.ts` e a troca é registrada aqui.
- O middleware só checa a presença do cookie (sem chamar a api nem validar o
  JWT): é barato, roda em toda navegação e não exige o segredo do JWT no web.
  A validação real fica no layout, com `getSession()`.
- `getSession()` lançando no layout privado não é tratado: diferente das
  telas públicas (etapa 10), mostrar a área logada sem sessão confirmada
  seria pior que a página de erro padrão do Next.
- O estado de saída mora num `PrivateShell` client que envolve header e
  `<main>`, porque o design põe o Alert de erro dentro do `<main>`, longe do
  menu que dispara a ação. O `SessionProvider` (etapa 8) é montado aqui, como
  a etapa 10 já previa.
- Ajustes no `Dropdown` do `packages/ui` (`busy`, `current`, evento no
  `onSelect`) em vez de recriar o menu no web: o design do estado "Saindo" e
  do item atual pertence ao componente, e as mudanças são compatíveis com os
  usos e testes atuais. O pacote continua sem depender do Next.
- O item "Dashboard" do menu é renderizado ou não por `useMediaQuery`, e não
  escondido por CSS, para o teclado do Dropdown não focar um item invisível.
  No servidor o valor é `false` (mostra o item), e o ajuste vem na hidratação.
- O link do logo leva a `/dashboard` (bloco 2 do design) e usa
  `Logo variant="responsive"`, que já faz `compact` abaixo de 640 px e `full`
  a partir dele.
- "Sair" usa `router.replace('/login')` + `router.refresh()` (a área privada
  não fica no histórico e o servidor relê o cookie limpo), no mesmo padrão
  do sucesso do login.
- Sem `?next=` no redirecionamento para `/login`, porque o design e o plano
  não o pedem e a etapa 10 sempre leva a `/dashboard`.
- Lote 1 da aplicação: o layout `(privado)` (tarefa 3.1) importa o
  `PrivateShell`, que só é feito na tarefa 4.5. Para o layout existir e
  compilar agora, foi criada uma versão mínima de
  `components/private/PrivateShell.tsx` (`<header>` vazio + `<main>` com os
  filhos), sem `'use client'` nem estado; as tarefas 3.4 e 4.5 a substituem
  pela top bar e pelo estado de saída. Pelo mesmo motivo, o `layout.test.tsx`
  confere agora `banner`, `main` e os filhos; a checagem do e-mail no menu
  entra quando o `UserMenu` existir (tarefa 4.4), e o mock de
  `next/navigation` do teste já traz `usePathname`/`useRouter`.
- `Dropdown` com `busy`: além de fechar o menu num efeito, o painel e o
  `aria-expanded` usam `open && !busy`, para o menu sumir já na renderização
  em que `busy` liga; ao sair de `busy` o menu continua fechado.
- O middleware também deixa passar caminhos não privados (`NextResponse.next()`)
  mesmo se o `matcher` mudar, porque usa `isPrivatePath()`; o teste do
  `matcher` confere a lista exportada em `config` (sem a API experimental de
  teste do Next).
- Neste ambiente `projeto-web/` não tem `node_modules` nem
  `package-lock.json`. Como as regras proíbem instalar dependências e não há
  lockfile para reproduzir a instalação, os testes e o typecheck do lote 1
  não puderam ser rodados aqui; ficam para a verificação do devkit (tarefa 5.2).
- Lote 2 da aplicação: o estado "Saindo" (gatilho ocupado, `role="status"`
  "Saindo…", bloqueio de clique repetido) mora no próprio `UserMenu`; o
  `PrivateShell` só recebe os avisos `onSignOutStart` (para esconder o Alert
  anterior) e `onSignOutError(error)` (para mostrá-lo), repassados pela
  `TopBar`. Assim o `PrivateShell` guarda só o erro, e o menu pode ser
  testado sozinho. A região `role="status"` fica sempre montada (vazia fora
  da saída), para o leitor de tela anunciar a mudança.
- O `PrivateShell` mínimo do lote 1 passou a renderizar a `TopBar` (tarefa
  3.4), ainda sem os callbacks de saída e sem o `<main>` do design, que entram
  na tarefa 4.5. O `layout.test.tsx` agora também confere o gatilho "Menu do
  usuário" e o e-mail no menu.
- Como o `signOut()` zera o usuário antes da navegação para `/login`, o
  `UserMenu` guarda o e-mail no início da saída e continua mostrando as
  iniciais no gatilho ocupado até a troca de página.
- `useMediaQuery` também devolve `false` quando não existe `matchMedia` (como
  no jsdom sem mock), além do servidor; assim os testes que não simulam a
  largura renderizam o menu como abaixo de 768 px.
- Os links Dashboard/Perfil ficam numa lista única
  (`components/private/nav-links.ts`), usada pelo `MainNav` e pelo `UserMenu`.
- O `loading.tsx` usa um `loading.module.css` próprio (flex centralizado com
  `--space-8` vertical), já que o `<main>` do layout dá o restante do espaço.
- Lote 2: `projeto-web/` continua sem `node_modules` e sem lockfile, então
  testes, lint e typecheck deste lote também não puderam ser rodados aqui;
  ficam para a tarefa 5.2 e a verificação do devkit.
- Lote 3 da aplicação: o `PrivateShell` virou client (`'use client'`) e guarda
  só um booleano de erro ao sair. A limpeza na troca de rota compara o
  `usePathname()` atual com o da renderização anterior (guardado em estado),
  no padrão do React para derivar estado de props, sem `useEffect`; assim o
  Alert não aparece nem por um quadro na página nova. A nova tentativa de
  sair limpa o Alert pelo `onSignOutStart` do `UserMenu`.
- O espaço de `--space-6` abaixo do Alert é uma margem inferior aplicada pela
  classe do `PrivateShell` (`className` do `Alert`), sem mudar o componente.
- Lote 3: `projeto-web/` continua sem `node_modules` e sem lockfile; build,
  lint, typecheck e test (tarefa 5.2) não puderam ser rodados nesta sessão e
  ficam para a verificação do devkit.
