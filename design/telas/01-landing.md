# Tela 01 — Landing page

| Item | Valor |
| --- | --- |
| Rota | `/` |
| Grupo | `app/(publico)` |
| Título do documento (`<title>`) | `Projeto Web` |
| Acesso | Público; a página é a mesma com ou sem sessão |
| Implementação | Etapa 9 |

## Objetivo

Apresentar o boilerplate e levar o visitante para criar conta ou entrar. A
página é estática: sem dados da api, sem formulários.

## Wireframe — desktop (a partir de `lg`)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ [PW] Projeto Web                                  [ Entrar ] [Criar conta]│ header 64px
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│                 Um ponto de partida para a sua aplicação web             │ hero
│                                                                          │
│        Autenticação, área privada e um painel de exemplo prontos para    │
│                    você adaptar ao seu próximo projeto.                  │
│                                                                          │
│                       [ Criar conta ]  [  Entrar  ]                      │
│                                                                          │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│                          O que já vem pronto                             │ recursos
│              Uma base enxuta para você não começar do zero.              │
│                                                                          │
│  ┌──────────────────────┐ ┌──────────────────────┐ ┌──────────────────────┐│
│  │ Autenticação         │ │ Área privada         │ │ Painel de exemplo    ││
│  │ Registro, login e    │ │ Rotas protegidas com │ │ Dashboard com        ││
│  │ logout com sessão... │ │ top bar, menu do...  │ │ métricas, gráfico... ││
│  └──────────────────────┘ └──────────────────────┘ └──────────────────────┘│
│                                                                          │
├──────────────────────────────────────────────────────────────────────────┤
│ © 2026 Projeto Web. Todos os direitos reservados.                        │ rodapé
└──────────────────────────────────────────────────────────────────────────┘
```

## Wireframe — mobile (abaixo de `md`)

```
┌──────────────────────────────┐
│ [PW]   [Entrar] [Criar conta]│ header 64px
├──────────────────────────────┤
│                              │
│  Um ponto de partida para    │ hero
│  a sua aplicação web         │
│                              │
│  Autenticação, área privada  │
│  e um painel de exemplo...   │
│                              │
│  [        Criar conta       ]│
│  [          Entrar          ]│
│                              │
├──────────────────────────────┤
│  O que já vem pronto         │ recursos
│  Uma base enxuta para...     │
│  ┌──────────────────────────┐│
│  │ Autenticação             ││
│  │ Registro, login e ...    ││
│  └──────────────────────────┘│
│  ┌──────────────────────────┐│
│  │ Área privada             ││
│  └──────────────────────────┘│
│  ┌──────────────────────────┐│
│  │ Painel de exemplo        ││
│  └──────────────────────────┘│
├──────────────────────────────┤
│ © 2026 Projeto Web.          │ rodapé
│ Todos os direitos reservados.│
└──────────────────────────────┘
```

Abaixo de `sm` o header mostra o Logo `compact` (só o monograma) para caber
os dois botões em uma linha de 64 px.

## Estrutura (ordem visual)

A página inteira usa fundo `--color-bg`. O conteúdo de cada bloco fica num
contêiner centralizado com largura máxima `--layout-max-width` e margem
lateral `--layout-gutter-mobile` (abaixo de `md`) ou `--layout-gutter-desktop`
(a partir de `md`).

### Bloco 1 — Header

- `<header>` com altura `--layout-topbar-height`, fundo `--color-surface`,
  borda inferior `1px` `--color-border`. Não é fixo (rola com a página).
- Esquerda: **Logo** `full` (componentes, 10.1), link para `/`.
- Direita: `<nav aria-label="Conta">` com dois links com aparência de
  **Button**, `gap: var(--space-2)`:
  - "Entrar" → `/login`, variante `ghost`, tamanho `md`;
  - "Criar conta" → `/registro`, variante `primary`, tamanho `md`.
- Abaixo de `sm`: o Logo passa para a variante `compact` e os botões continuam
  em `md` (alvo de toque mínimo `--control-height-md`).

### Bloco 2 — Hero

- `<section aria-labelledby="hero-titulo">`, fundo `--color-surface`, borda
  inferior `1px` `--color-border`.
- Padding vertical `--space-16` (a partir de `md`) ou `--space-10` (abaixo).
- Conteúdo centralizado (texto alinhado ao centro), largura máxima
  `--layout-form-max-width`.
- **Título** `<h1 id="hero-titulo">`, estilo `display` (`--font-size-4xl`;
  `--font-size-3xl` abaixo de `md`).
- **Subtítulo** `<p>`, estilo `body-lg` (`--font-size-lg`,
  `--color-text-muted`), `--space-4` abaixo do título.
- **Ações**, `--space-8` abaixo do subtítulo, `gap: var(--space-3)`,
  centralizadas:
  - "Criar conta" → `/registro`, link com aparência de Button `primary` `lg`;
  - "Entrar" → `/login`, link com aparência de Button `secondary` `lg`.
- Abaixo de `sm`: as ações empilham, com `block` (100% da largura), "Criar
  conta" em cima.

### Bloco 3 — Recursos

- `<section aria-labelledby="recursos-titulo">`, sem fundo próprio
  (`--color-bg`), padding vertical `--space-16` (a partir de `md`) ou
  `--space-10` (abaixo).
- **Título** `<h2 id="recursos-titulo">`, estilo `heading-2`, centralizado.
- **Descrição** `<p>`, estilo `caption`, centralizado, `--space-2` abaixo do
  título.
- **Grade** de 3 **Cards** `default`, `--space-8` abaixo da descrição,
  `gap: var(--space-6)`: 1 coluna abaixo de `md`, 3 colunas a partir de `md`,
  cards com a mesma altura na linha.
- Cada Card tem só cabeçalho: título `<h3>` (estilo `heading-3`) e descrição
  (estilo `caption`). Sem ícone e sem link.

### Bloco 4 — Rodapé

- `<footer>`, fundo `--color-surface`, borda superior `1px`
  `--color-border`, padding vertical `--space-6`.
- Texto único, estilo `caption`; alinhado à esquerda a partir de `md` e
  centralizado abaixo.
- O ano é o ano corrente, calculado na renderização.

## Textos da interface

| Lugar | Texto |
| --- | --- |
| Header — link | Entrar |
| Header — link | Criar conta |
| Hero — título | Um ponto de partida para a sua aplicação web |
| Hero — subtítulo | Autenticação, área privada e um painel de exemplo prontos para você adaptar ao seu próximo projeto. |
| Hero — ação primária | Criar conta |
| Hero — ação secundária | Entrar |
| Recursos — título | O que já vem pronto |
| Recursos — descrição | Uma base enxuta para você não começar do zero. |
| Card 1 — título | Autenticação |
| Card 1 — descrição | Registro, login e logout com sessão segura em cookie. |
| Card 2 — título | Área privada |
| Card 2 — descrição | Rotas protegidas com barra superior, menu do usuário e página de perfil. |
| Card 3 — título | Painel de exemplo |
| Card 3 — descrição | Dashboard com métricas, gráfico, tabela e atividades usando dados fictícios. |
| Rodapé | © {ano} Projeto Web. Todos os direitos reservados. |

## Estados

| Estado | Comportamento |
| --- | --- |
| Padrão | Única forma da página |
| Carregando | Não se aplica: página estática renderizada no servidor |
| Erro | Não se aplica: não há chamada à api |
| Vazio | Não se aplica: o conteúdo é fixo |

Não há variação com sessão: quem já está logado vê os mesmos links; `/login`
e `/registro` redirecionam para `/dashboard` (etapa 10).

## Responsividade

| Faixa | Mudanças |
| --- | --- |
| Abaixo de `sm` (< 640 px) | Logo `compact`; ações do hero empilhadas em largura total |
| `sm` a `md` (640–767 px) | Logo `full`; ações do hero lado a lado |
| Abaixo de `md` (< 768 px) | Título do hero em `--font-size-3xl`; seções com `--space-10` vertical; recursos em 1 coluna; margem lateral `--layout-gutter-mobile`; rodapé centralizado |
| A partir de `md` (≥ 768 px) | Título do hero em `--font-size-4xl`; seções com `--space-16`; recursos em 3 colunas; margem `--layout-gutter-desktop` |
| A partir de `lg` | Sem mudanças além da largura máxima `--layout-max-width` |

## Acessibilidade

- Landmarks: `<header>`, `<nav aria-label="Conta">`, `<main>` (hero e
  recursos) e `<footer>`.
- Hierarquia de títulos: um `<h1>` (hero), um `<h2>` (recursos) e três `<h3>`
  (cards).
- Ordem de foco: Logo → Entrar (header) → Criar conta (header) → Criar conta
  (hero) → Entrar (hero). Os cards de recursos não recebem foco.
- Todos os links mostram o contorno de foco (`--color-focus-ring`).
- Nenhum link para recuperação de senha, login social ou tema escuro.

## Tokens usados

`--color-bg`, `--color-surface`, `--color-border`, `--color-text`,
`--color-text-muted`, `--color-focus-ring`, `--layout-max-width`,
`--layout-gutter-mobile`, `--layout-gutter-desktop`,
`--layout-topbar-height`, `--layout-form-max-width`, `--control-height-md`,
`--font-size-4xl`, `--font-size-3xl`, `--font-size-lg`, `--space-2`,
`--space-3`, `--space-4`, `--space-6`, `--space-8`, `--space-10`,
`--space-16`.
