# Tela 06 — Dashboard

| Item | Valor |
| --- | --- |
| Rota | `/dashboard` |
| Grupo | `app/(privado)` (dentro do layout de `04-layout-privado.md`) |
| Título do documento (`<title>`) | `Dashboard · Projeto Web` |
| Acesso | Só com sessão (ver `04-layout-privado.md`); destino depois do login e do registro |
| Implementação | Etapa 13 |

## Objetivo

Mostrar um painel de exemplo com métricas, um gráfico, uma tabela e uma lista
de atividades. **Todos os valores são ilustrativos**: vêm de
`apps/web/lib/mocks`, não da api, e não representam regra de negócio. Os
valores desta página são a base desses mocks.

## Wireframe — desktop (a partir de `lg`)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ [PW] Projeto Web   [Dashboard]  Perfil                           (MS) ▾  │ top bar
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Dashboard                                                               │ cabeçalho
│  Resumo de exemplo com dados ilustrativos.                               │ de página
│                                                                          │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐     │
│  │ Visitas      │ │ Novos        │ │ Taxa de      │ │ Sessões      │     │ métricas
│  │ 12.480       │ │ cadastros    │ │ conversão    │ │ ativas       │     │ (4 colunas)
│  │ ▲ 8,2%       │ │ 342          │ │ 2,74%        │ │ 87           │     │
│  │ em relação...│ │ ▲ 12,5%      │ │ ▼ 0,4%       │ │ ▲ 3,1%       │     │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘     │
│                                                                          │
│  ┌──────────────────────────────────────────┐ ┌──────────────────────┐   │
│  │ Visitas nos últimos 30 dias              │ │ Atividades recentes  │   │ gráfico (2/3)
│  │ Total diário de visitas.                 │ │ Ações mais recentes  │   │ + atividades
│  │  500┤          ╱╲                        │ │ (AC) ana.costa@...   │   │ (1/3)
│  │  400┤╱╲───╲   ╱  ╲╱╲                     │ │      criou uma conta │   │
│  │  300┤      ╲_╱      ╲                    │ │      27/10 às 09:42  │   │
│  │     └┬─────┬─────┬─────┬─────┬─────┬     │ │ (CM) carla.mendes... │   │
│  │    28/09 03/10 08/10 13/10 18/10 23/10   │ │ ...                  │   │
│  └──────────────────────────────────────────┘ └──────────────────────┘   │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │ Registros recentes                                                 │  │ tabela
│  │ Últimos cadastros de exemplo.                                      │  │ (largura total)
│  │ ┌────────────────────────────────────────────────────────────────┐ │  │
│  │ │ E-MAIL                   DATA DE CADASTRO   STATUS     VISITAS │ │  │
│  │ │ ana.costa@exemplo.com    27/10/2026         [Ativo]         18 │ │  │
│  │ │ bruno.lima@exemplo.com   26/10/2026         [Pendente]       3 │ │  │
│  │ │ ...                                                            │ │  │
│  │ └────────────────────────────────────────────────────────────────┘ │  │
│  └────────────────────────────────────────────────────────────────────┘  │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

## Wireframe — mobile (abaixo de `md`)

```
┌──────────────────────────────┐
│ [PW]                  (MS) ▾ │
├──────────────────────────────┤
│ Dashboard                    │
│ Resumo de exemplo com dados  │
│ ilustrativos.                │
│                              │
│ ┌──────────────────────────┐ │
│ │ Visitas                  │ │ métricas
│ │ 12.480                   │ │ (1 coluna)
│ │ ▲ 8,2% em relação aos 30 │ │
│ │ dias anteriores          │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ Novos cadastros  ...     │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ Taxa de conversão ...    │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ Sessões ativas ...       │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ Visitas nos últimos 30   │ │ gráfico
│ │ dias                     │ │
│ │  ╱╲   ╱╲                 │ │
│ │ ╱  ╲_╱  ╲╱               │ │
│ │ 28/09   13/10      27/10 │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ Atividades recentes      │ │ atividades
│ │ (AC) ana.costa@exemplo...│ │
│ │ ...                      │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ Registros recentes       │ │ tabela
│ │ E-MAIL         DATA DE ▸ │ │ (rola na
│ │ ana.costa@...  27/10/2.. │ │ horizontal)
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

## Estrutura (ordem visual)

### Bloco 1 — Cabeçalho de página

**Cabeçalho de página** (componentes, 10.2) com título "Dashboard" e
descrição "Resumo de exemplo com dados ilustrativos.", sem ações.

### Bloco 2 — Grid da página

Grid CSS com `gap: var(--space-6)` a partir de `md` e `--space-4` abaixo.
As linhas, de cima para baixo:

| Linha | Conteúdo | Abaixo de `md` | De `md` a `lg` | A partir de `lg` |
| --- | --- | --- | --- | --- |
| 1 | 4 cards de métricas | 1 coluna | 2 colunas | 4 colunas |
| 2 | Gráfico + Atividades recentes | empilhados (gráfico primeiro) | empilhados (gráfico primeiro) | grid de 3 colunas: gráfico ocupa 2, atividades 1 |
| 3 | Registros recentes | largura total | largura total | largura total |

Os cards de uma mesma linha têm a mesma altura (`align-items: stretch`).

### Bloco 3 — Card de métrica

**Card** `default` sem título de cabeçalho; conteúdo em coluna:

1. **Rótulo** `<h3>`, estilo `caption` com `--font-weight-medium`
   (`--font-size-sm`, `--color-text-muted`).
2. **Valor**, estilo `metric` (`--font-size-3xl`, `--font-weight-bold`,
   `--line-height-tight`, `--color-text`), com
   `font-variant-numeric: tabular-nums`; `--space-2` abaixo do rótulo.
3. **Variação**, `--space-2` abaixo do valor, em `--font-size-sm`:
   - seta e percentual em `--font-weight-medium`: "▲" e
     `--color-success` quando positiva; "▼" e `--color-danger` quando
     negativa; a seta é `aria-hidden="true"` e antes do número vem o texto
     `visually-hidden` "Aumento de" ou "Queda de";
   - seguido de " em relação aos 30 dias anteriores" em `--color-text-muted`
     (`--space-1` de distância).

O sentido da variação é comunicado por seta e texto, não só pela cor.

### Bloco 4 — Card do gráfico

- **Card** `default` com título "Visitas nos últimos 30 dias" (`<h2>`) e
  descrição "Total diário de visitas.".
- **Gráfico de área** (recharts), largura 100% do Card, altura
  `calc(var(--space-16) * 4 + var(--space-6))` (280 px) a partir de `md` e
  `calc(var(--space-16) * 3 + var(--space-12))` (240 px) abaixo.
  - Série única "Visitas": linha de `2px` em `--color-chart-1`, área em
    `--color-chart-1-fill`, curva suave (`monotone`), sem pontos; ponto
    ativo (no hover/toque) com raio de `4px` em `--color-chart-1` e borda
    `2px` `--color-surface`.
  - Grade só horizontal, `1px` `--color-chart-grid`.
  - Eixos: rótulos em `--font-size-xs`, `--color-chart-axis`, fonte
    `--font-sans`; sem linha de eixo vertical; linha do eixo X em
    `--color-chart-grid`.
  - Eixo X: data no formato `dd/mm`, um rótulo a cada 5 dias a partir de
    `lg` (28/09, 03/10, 08/10, 13/10, 18/10, 23/10) e três rótulos abaixo de
    `lg` (28/09, 13/10, 27/10).
  - Eixo Y: começa em 0, números no formato pt-BR (`Intl.NumberFormat`),
    4 a 5 marcas.
  - Tooltip: fundo `--color-surface`, borda `1px` `--color-border`,
    sombra `--shadow-md`, `border-radius: var(--radius-md)`, padding
    `--space-2` × `--space-3`; primeira linha com a data `dd/mm/aaaa` em
    `--font-size-xs` `--color-text-muted`; segunda linha "Visitas: 1.234"
    em `--font-size-sm` `--font-weight-semibold` `--color-text`.
  - Sem legenda (série única, nomeada pelo título).
  - Sem animação de entrada com `prefers-reduced-motion: reduce`; nos
    demais casos, a animação padrão do recharts dura `--duration-slow`.

### Bloco 5 — Card "Atividades recentes"

- **Card** `default` com título "Atividades recentes" (`<h2>`) e descrição
  "Ações mais recentes dos usuários.".
- Lista `<ul>` sem marcadores; cada item em linha: **Avatar** `md` com as
  iniciais do e-mail e, à direita (`gap: var(--space-3)`), duas linhas:
  - texto da ação em `body-sm`: e-mail em `--font-weight-medium` seguido da
    ação (ex.: "**ana.costa@exemplo.com** criou uma conta."); o e-mail longo
    quebra linha (`overflow-wrap: anywhere`);
  - data em estilo `caption`, dentro de `<time dateTime="…">`.
- Itens separados por borda `1px` `--color-border`, com `--space-3` acima e
  abaixo de cada separador; o primeiro item não tem borda superior.

### Bloco 6 — Card "Registros recentes"

- **Card** `default` com título "Registros recentes" (`<h2>`) e descrição
  "Últimos cadastros de exemplo.".
- **Table** (componentes, 9) com as colunas abaixo, nesta ordem.

| Coluna | Tipo | Alinhamento | Estilo |
| --- | --- | --- | --- |
| E-mail | texto | esquerda | `body-sm` |
| Data de cadastro | data `dd/mm/aaaa` | esquerda | coluna secundária (`--color-text-muted`) |
| Status | badge | esquerda | Badge de status |
| Visitas | número | direita | coluna numérica (`tabular-nums`) |

Status possíveis: "Ativo" (`success`), "Pendente" (`warning`), "Inativo"
(`neutral`).

## Valores ilustrativos

Período fixo de 30 dias: **28/09/2026 a 27/10/2026**. As datas são fixas nos
mocks (não dependem do dia atual), para que telas e testes sejam
determinísticos.

### Métricas

| Ordem | Rótulo | Valor exibido | Variação exibida | Sentido |
| --- | --- | --- | --- | --- |
| 1 | Visitas | 12.480 | 8,2% | Aumento |
| 2 | Novos cadastros | 342 | 12,5% | Aumento |
| 3 | Taxa de conversão | 2,74% | 0,4% | Queda |
| 4 | Sessões ativas | 87 | 3,1% | Aumento |

Números formatados em pt-BR (separador de milhar ".", decimal ","). O valor
de "Visitas" é a soma da série do gráfico.

### Série do gráfico "Visitas nos últimos 30 dias"

Soma: 12.480. Mínimo: 321 em 11/10/2026. Máximo: 509 em 21/10/2026.

| Data | Visitas | Data | Visitas | Data | Visitas |
| --- | --- | --- | --- | --- | --- |
| 28/09/2026 | 380 | 08/10/2026 | 389 | 18/10/2026 | 412 |
| 29/09/2026 | 426 | 09/10/2026 | 372 | 19/10/2026 | 461 |
| 30/09/2026 | 446 | 10/10/2026 | 329 | 20/10/2026 | 501 |
| 01/10/2026 | 436 | 11/10/2026 | 321 | 21/10/2026 | 509 |
| 02/10/2026 | 446 | 12/10/2026 | 349 | 22/10/2026 | 487 |
| 03/10/2026 | 419 | 13/10/2026 | 378 | 23/10/2026 | 483 |
| 04/10/2026 | 416 | 14/10/2026 | 389 | 24/10/2026 | 443 |
| 05/10/2026 | 437 | 15/10/2026 | 380 | 25/10/2026 | 428 |
| 06/10/2026 | 448 | 16/10/2026 | 400 | 26/10/2026 | 441 |
| 07/10/2026 | 431 | 17/10/2026 | 391 | 27/10/2026 | 332 |

### Registros recentes (5 linhas, da mais recente para a mais antiga)

| E-mail | Data de cadastro | Status | Visitas |
| --- | --- | --- | --- |
| ana.costa@exemplo.com | 27/10/2026 | Ativo | 18 |
| bruno.lima@exemplo.com | 26/10/2026 | Pendente | 3 |
| carla.mendes@exemplo.com | 25/10/2026 | Ativo | 27 |
| diego.alves@exemplo.com | 24/10/2026 | Inativo | 0 |
| elisa.rocha@exemplo.com | 23/10/2026 | Ativo | 12 |

### Atividades recentes (5 itens, da mais recente para a mais antiga)

| Iniciais | Texto | Data exibida | `dateTime` |
| --- | --- | --- | --- |
| AC | **ana.costa@exemplo.com** criou uma conta. | 27/10/2026 às 09:42 | `2026-10-27T09:42` |
| CM | **carla.mendes@exemplo.com** atualizou o e-mail. | 26/10/2026 às 18:15 | `2026-10-26T18:15` |
| BL | **bruno.lima@exemplo.com** criou uma conta. | 26/10/2026 às 14:03 | `2026-10-26T14:03` |
| ER | **elisa.rocha@exemplo.com** alterou a senha. | 25/10/2026 às 11:27 | `2026-10-25T11:27` |
| CM | **carla.mendes@exemplo.com** criou uma conta. | 25/10/2026 às 08:50 | `2026-10-25T08:50` |

## Textos da interface

| Lugar | Texto |
| --- | --- |
| Título da página | Dashboard |
| Descrição da página | Resumo de exemplo com dados ilustrativos. |
| Título acessível das métricas (`visually-hidden`) | Métricas do período |
| Rótulos das métricas | Visitas · Novos cadastros · Taxa de conversão · Sessões ativas |
| Complemento da variação | em relação aos 30 dias anteriores |
| Prefixo da variação (`visually-hidden`) | Aumento de · Queda de |
| Título do gráfico | Visitas nos últimos 30 dias |
| Descrição do gráfico | Total diário de visitas. |
| Tooltip do gráfico | *(data `dd/mm/aaaa`)* · Visitas: *(valor)* |
| Resumo do gráfico (`visually-hidden`) | Total de 12.480 visitas entre 28/09/2026 e 27/10/2026. Mínimo de 321 em 11/10/2026 e máximo de 509 em 21/10/2026. |
| Gráfico sem dados | Sem dados no período. |
| Título das atividades | Atividades recentes |
| Descrição das atividades | Ações mais recentes dos usuários. |
| Atividades sem itens | Nenhuma atividade recente. |
| Título da tabela | Registros recentes |
| Descrição da tabela | Últimos cadastros de exemplo. |
| Cabeçalhos da tabela | E-mail · Data de cadastro · Status · Visitas |
| Status | Ativo · Pendente · Inativo |
| Tabela sem linhas | Nenhum registro encontrado. |

## Estados

Os dados vêm de mocks síncronos lidos no servidor; não há chamada à api
nesta página.

| Estado | Comportamento |
| --- | --- |
| Carregando | Coberto pelo `loading.tsx` do layout privado (`04-layout-privado.md`); a página não tem esqueleto próprio |
| Com dados | Como nos wireframes, com os valores ilustrativos acima |
| Vazio — gráfico | Série vazia: no lugar do gráfico, na mesma altura, o texto "Sem dados no período." centralizado em estilo `caption` |
| Vazio — atividades | Lista vazia: texto "Nenhuma atividade recente." em estilo `caption`, com padding `--space-8` e centralizado |
| Vazio — tabela | Estado vazio da Table com "Nenhum registro encontrado." |
| Erro | Não se aplica (sem api); erros inesperados ficam com o tratamento padrão do Next.js |

Os mocks sempre têm dados; os estados vazios existem para os componentes
serem reutilizáveis e testáveis.

## Responsividade

| Faixa | Mudanças |
| --- | --- |
| Abaixo de `md` (< 768 px) | Métricas em 1 coluna; gráfico, atividades e tabela empilhados; gap `--space-4`; gráfico com 240 px de altura e 3 rótulos no eixo X; tabela rola na horizontal |
| De `md` a `lg` (768–1023 px) | Métricas em 2 colunas; gráfico, atividades e tabela empilhados; gap `--space-6`; gráfico com 280 px e 3 rótulos no eixo X |
| A partir de `lg` (≥ 1024 px) | Métricas em 4 colunas; gráfico (2/3) e atividades (1/3) lado a lado; gráfico com um rótulo a cada 5 dias |

## Acessibilidade

- O `<h1>` "Dashboard" é o título da página. As métricas ficam numa
  `<section>` com `<h2>` `visually-hidden` "Métricas do período", e cada
  rótulo de métrica é um `<h3>`; gráfico, atividades e tabela são Cards
  (`<section aria-labelledby>`) com `<h2>`.
- Gráfico: o SVG do recharts é `aria-hidden="true"`; o resumo
  `visually-hidden` (tabela de textos) fica dentro do Card, logo após a
  descrição. O tooltip é só visual.
- Atividades: `<ul>` com `aria-labelledby` apontando para o título do Card;
  Avatares `aria-hidden="true"`; datas em `<time>`.
- Tabela: segue a Table (componentes, 9), com nome acessível pelo título do
  Card e contêiner de rolagem focável.
- Ordem de foco (depois da top bar): contêiner de rolagem da tabela (único
  elemento focável do conteúdo).
- A cor nunca é o único indicador: variação com seta e texto, status com
  texto.
- Sem filtros, exportação, troca de período ou dados reais.

## Tokens usados

`--space-1`, `--space-2`, `--space-3`, `--space-4`, `--space-6`,
`--space-8`, `--space-12`, `--space-16`, `--font-sans`, `--font-size-xs`,
`--font-size-sm`, `--font-size-3xl`, `--font-weight-medium`,
`--font-weight-semibold`, `--font-weight-bold`, `--line-height-tight`,
`--color-text`, `--color-text-muted`, `--color-success`, `--color-danger`,
`--color-surface`, `--color-border`, `--color-chart-1`,
`--color-chart-1-fill`, `--color-chart-grid`, `--color-chart-axis`,
`--shadow-md`, `--radius-md`, `--duration-slow`.
