# Tela 04 — Layout privado

| Item | Valor |
| --- | --- |
| Rota | Layout de todas as rotas de `app/(privado)` (`/dashboard`, `/perfil`) |
| Grupo | `app/(privado)` (`layout.tsx`) |
| Título do documento (`<title>`) | Definido por cada página (`05-perfil.md`, `06-dashboard.md`) |
| Acesso | Só com sessão; sem sessão, `middleware.ts` e a checagem no layout redirecionam para `/login` |
| Implementação | Etapa 11 |

## Objetivo

Moldura comum da área logada: top bar fixa com o logo, a navegação entre
Dashboard e Perfil e o menu do usuário (e-mail, Perfil, Sair), e a área de
conteúdo onde cada página privada é renderizada.

## Wireframe — desktop (a partir de `md`)

Menu do usuário aberto, com a página Dashboard ativa.

```
┌──────────────────────────────────────────────────────────────────────────┐
│ [PW] Projeto Web   [Dashboard]  Perfil                           (MS) ▾  │ top bar 64px
├──────────────────────────────────────────────────────────────────────────┤
│                                              ┌───────────────────────────┐│
│                                              │ (MS) Conectado como       ││ cabeçalho
│                                              │      maria.silva@exemp... ││ do menu
│                                              ├───────────────────────────┤│
│                                              │ Perfil                    ││
│                                              ├───────────────────────────┤│
│                                              │ Sair                      ││ item de perigo
│                                              └───────────────────────────┘│
│                                                                          │
│   Conteúdo da página (cabeçalho de página + blocos)                      │ <main>
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

`[Dashboard]` marca o item ativo (fundo suave primário).

## Wireframe — mobile (abaixo de `md`)

Abaixo de `sm` o logo fica `compact`; entre `sm` e `md` o logo é `full` e o
resto é igual. A navegação passa para dentro do menu do usuário.

```
┌──────────────────────────────┐
│ [PW]                  (MS) ▾ │ top bar 64px
├──────────────────────────────┤
│ ┌──────────────────────────┐ │
│ │ (MS) Conectado como      │ │
│ │      maria.silva@exem... │ │
│ ├──────────────────────────┤ │
│ │ [Dashboard]              │ │ ← item ativo
│ │ Perfil                   │ │
│ ├──────────────────────────┤ │
│ │ Sair                     │ │
│ └──────────────────────────┘ │
│                              │
│ Conteúdo da página           │
│                              │
└──────────────────────────────┘
```

## Estrutura (ordem visual)

### Bloco 1 — Página

- `<body>` com fundo `--color-bg`; o layout renderiza `<header>` (top bar) e
  `<main>` (conteúdo). Sem rodapé na área privada.

### Bloco 2 — Top bar

- `<header>` com `position: sticky`, `top: 0`, `z-index: var(--z-sticky)`,
  altura `--layout-topbar-height`, fundo `--color-surface`, borda inferior
  `1px` `--color-border` e sombra `--shadow-sm`.
- Contêiner interno com largura máxima `--layout-max-width`, centralizado,
  padding lateral `--layout-gutter-desktop` a partir de `md` e
  `--layout-gutter-mobile` abaixo; itens alinhados ao centro na vertical.
- **Esquerda**: Logo (componentes, 10.1), link para `/dashboard`; `full` a
  partir de `sm`, `compact` abaixo.
- **Navegação principal** (só a partir de `md`): `--space-8` à direita do
  logo; lista horizontal com `gap: var(--space-1)`.
- **Direita** (`margin-left: auto`): gatilho do menu do usuário.

### Bloco 3 — Link de navegação

Cada link da navegação principal (`Dashboard` → `/dashboard`, `Perfil` →
`/perfil`):

- `inline-flex`, altura `--control-height-md`, padding horizontal
  `--space-3`, `border-radius: var(--radius-md)`, `--font-size-sm`,
  `--font-weight-medium`, sem sublinhado.

| Estado | Aparência |
| --- | --- |
| Padrão | Texto `--color-text-muted`, fundo transparente |
| Hover | Texto `--color-text`, fundo `--color-surface-muted` |
| Ativo (rota atual) | Texto `--color-primary-soft-text`, fundo `--color-primary-soft`; `aria-current="page"` |
| Ativo + hover | Igual ao ativo |
| Foco | Contorno de foco das regras gerais (componentes) |

O link é ativo quando o caminho atual é igual ao `href` ou começa com
`{href}/`. Transições em `--duration-fast` com `--ease-standard`.

### Bloco 4 — Menu do usuário

**Dropdown/Menu** (componentes, 8):

- **Gatilho**: Avatar `sm` com as iniciais do e-mail + indicador "▾".
  `aria-label="Menu do usuário"`.
- **Cabeçalho**: Avatar `md` à esquerda e, à direita (`gap: var(--space-3)`),
  duas linhas: "Conectado como" (estilo `caption`) e o e-mail completo
  (`--font-size-sm`, `--font-weight-medium`, `--color-text`, truncado com
  reticências; o e-mail completo também vai no atributo `title`).
- **Separador**.
- **Itens de navegação**:
  - abaixo de `md`: "Dashboard" (`/dashboard`) e "Perfil" (`/perfil`), links;
  - a partir de `md`: só "Perfil" (`/perfil`), link.
  O item da rota atual usa o fundo `--color-primary-soft` e o texto
  `--color-primary-soft-text`, com `aria-current="page"`.
- **Separador**.
- **Item de perigo** "Sair" (`<button>`): encerra a sessão.

### Bloco 5 — Conteúdo

- `<main>` com largura máxima `--layout-max-width`, centralizado.
- Padding: `--space-8` em cima e embaixo e `--layout-gutter-desktop` nas
  laterais a partir de `md`; `--space-6` em cima e embaixo e
  `--layout-gutter-mobile` nas laterais abaixo de `md`.
- Cada página começa pelo **Cabeçalho de página** (componentes, 10.2).

## Textos da interface

| Lugar | Texto |
| --- | --- |
| Logo | Projeto Web |
| Navegação | Dashboard |
| Navegação | Perfil |
| Rótulo acessível da navegação | Navegação principal |
| Rótulo acessível do gatilho | Menu do usuário |
| Cabeçalho do menu | Conectado como |
| Cabeçalho do menu | *(e-mail do usuário)* |
| Item do menu (abaixo de `md`) | Dashboard |
| Item do menu | Perfil |
| Item do menu | Sair |
| Saindo (texto para leitor de tela) | Saindo… |
| Erro ao sair (Alert `error`) | Não foi possível sair agora. Tente novamente em instantes. |
| Carregando página (texto do Spinner) | Carregando… |

## Estados

| Estado | Comportamento |
| --- | --- |
| Sem sessão | `middleware.ts` redireciona para `/login` antes de renderizar; o layout confere a sessão no servidor e também redireciona, sem mostrar a top bar |
| Sessão expirada durante o uso | Quando uma chamada da api da área privada responde 401, a página redireciona para `/login` |
| Carregando página | `loading.tsx` do grupo mostra, dentro do `<main>`, um Spinner `md` isolado e centralizado (`role="status"`, texto "Carregando…"), com a top bar já visível |
| Menu fechado / aberto | Conforme o Dropdown/Menu (componentes, 8) |
| Saindo | Ao escolher "Sair": o menu fecha, o gatilho fica desabilitado e troca o "▾" por um Spinner `sm`; um `role="status"` com texto `visually-hidden` "Saindo…" anuncia a ação; a web chama o logout da api |
| Saída concluída | Redireciona para `/login`, sem mensagem |
| Erro ao sair | O gatilho volta ao normal e um Alert `error` aparece no topo do `<main>`, antes do cabeçalho de página, com `--space-6` abaixo dele; some na próxima navegação ou na próxima tentativa de sair |
| Vazio | Não se aplica |

## Responsividade

| Faixa | Mudanças |
| --- | --- |
| Abaixo de `sm` (< 640 px) | Logo `compact`; navegação principal oculta; menu com Dashboard, Perfil e Sair; gutter `--layout-gutter-mobile`; conteúdo com padding vertical `--space-6` |
| De `sm` a `md` (640–767 px) | Logo `full`; demais itens como abaixo de `sm` |
| A partir de `md` (≥ 768 px) | Navegação principal visível ao lado do logo; menu só com Perfil e Sair; gutter `--layout-gutter-desktop`; conteúdo com padding vertical `--space-8` |

Não há menu hambúrguer: o menu do usuário é o único menu em todas as
larguras. A top bar tem sempre a mesma altura e não quebra linha. O painel do
menu respeita a largura máxima do Dropdown (componentes, 8) em telas
estreitas.

## Acessibilidade

- Landmarks: `<header>` (banner) com a top bar, `<nav aria-label="Navegação
  principal">` (só a partir de `md`) e `<main>` com o conteúdo.
- A navegação principal é uma lista (`<ul>`/`<li>`) de links; o link ativo
  tem `aria-current="page"` (o destaque não depende só da cor: muda também o
  fundo).
- Ordem de foco: Logo → Dashboard → Perfil (a partir de `md`) → gatilho do
  menu → conteúdo da página.
- Gatilho do menu: `aria-haspopup="menu"`, `aria-expanded`, `aria-controls` e
  `aria-label="Menu do usuário"`; teclado conforme o Dropdown/Menu
  (`Esc` fecha e devolve o foco ao gatilho).
- No menu, o item da rota atual também tem `aria-current="page"`.
- O Avatar é `aria-hidden="true"`; o e-mail é texto legível no cabeçalho do
  menu.
- Durante a saída, o gatilho fica com `disabled` e `aria-busy="true"`.
- Sem upload de avatar, troca de tema ou outras opções no menu.

## Tokens usados

`--color-bg`, `--color-surface`, `--color-border`, `--shadow-sm`,
`--z-sticky`, `--layout-topbar-height`, `--layout-max-width`,
`--layout-gutter-desktop`, `--layout-gutter-mobile`, `--space-1`,
`--space-3`, `--space-6`, `--space-8`, `--control-height-md`,
`--radius-md`, `--font-size-sm`, `--font-weight-medium`, `--color-text`,
`--color-text-muted`, `--color-surface-muted`, `--color-primary-soft`,
`--color-primary-soft-text`, `--duration-fast`, `--ease-standard`.
