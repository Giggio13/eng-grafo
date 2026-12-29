# Dashboard mockado

## Por quê

`/dashboard` é o destino depois do login e do registro (etapa 10) e o
primeiro link da navegação privada (`PRIVATE_NAV_LINKS`, etapa 11), mas a
rota ainda não existe: com sessão, ela cai no 404 do Next. Esta etapa cria a
página fiel a `projeto-web/design/telas/06-dashboard.md` (não existe
`design/handoff/`, então essa especificação é a fonte da verdade), com
métricas, gráfico, tabela e atividades alimentados por dados ilustrativos de
`apps/web/lib/mocks`, sem nenhuma chamada à api. Os blocos viram componentes
reutilizáveis em `apps/web/components/dashboard`, para servirem de base a
painéis de projetos futuros.

O ponto de partida já oferece:

- em `@projeto-web/ui`: `Card` (com `title` vira `<section aria-labelledby>`,
  `titleId` opcional e `as` para o nível do heading), `Table<Row>` genérica
  (`columns` com `align: 'end'` e `muted`, `rows`, `aria-labelledby`
  obrigatório, `getRowKey`, `emptyMessage` com o padrão "Nenhum registro
  encontrado.", contêiner de rolagem `role="region"` focável), `Badge`
  (`success` | `warning` | `neutral` …), `Avatar` (`email`, `size="md"`,
  sempre `aria-hidden`) e as utilitárias globais `caption`, `body-sm`,
  `heading-*` e `visually-hidden`;
- nos tokens (`tokens.css`): `--color-chart-1` (primária 600),
  `--color-chart-1-fill` (primária 100), `--color-chart-grid`,
  `--color-chart-axis`, `--duration-slow` (300ms), `--shadow-md`,
  `--radius-md` e os breakpoints documentais (`md` 768px, `lg` 1024px; as
  media queries usam o número literal);
- em `apps/web`: o grupo `app/(privado)` com `layout.tsx` (sessão confirmada,
  `SessionProvider`, `PrivateShell`) e `loading.tsx`, o hook client
  `useMediaQuery()` em `lib/hooks/use-media-query.ts` (`false` no servidor) e
  o padrão de testes com vitest + jsdom + testing-library;
- da etapa 12 (arquivada): `PageHeader` em
  `apps/web/components/private/PageHeader.tsx` (`title`, `description`,
  `actions` opcionais; único `<h1>` da página), já usado em `/perfil` e
  reutilizado aqui sem mudanças.

Ainda **não** existem `apps/web/lib/mocks`, `apps/web/components/dashboard`,
`app/(privado)/dashboard` nem a dependência `recharts`.

## O que muda

### Dependência

- `recharts` (permitido pelo plano para o gráfico do dashboard) entra nas
  `dependencies` de `apps/web`, instalado da pasta `projeto-web/` com
  `npm install recharts -w @projeto-web/web`, atualizando o lockfile do
  monorepo. Nenhum outro pacote novo.

### `apps/web/lib/mocks`: dados ilustrativos

```
apps/web/lib/mocks/
├── dashboard.ts        # métricas, série de visitas, registros e atividades
├── dashboard.test.ts   # coerência dos mocks com a tela 06
└── index.ts
```

- Tipos exportados junto dos dados (só do web, não são contrato com a api):
  `Metric` (`id`, `label`, `value: number`, `format: 'integer' | 'percent'`,
  `change: number` em pontos percentuais, positivo = aumento),
  `VisitsPoint` (`date: 'AAAA-MM-DD'`, `visits`), `SignupRow` (`email`,
  `createdAt: 'AAAA-MM-DD'`, `status: 'active' | 'pending' | 'inactive'`,
  `visits`) e `Activity` (`id`, `email`, `action`, `occurredAt:
  'AAAA-MM-DDTHH:mm'`).
- Valores exatamente os da seção "Valores ilustrativos" da tela 06: as 4
  métricas na ordem (Visitas 12480 / +8,2; Novos cadastros 342 / +12,5; Taxa
  de conversão 2,74 / −0,4; Sessões ativas 87 / +3,1), os 30 pontos de
  28/09/2026 a 27/10/2026, os 5 registros e as 5 atividades, nas ordens da
  tabela. Datas fixas, sem `new Date()`: telas e testes são determinísticos.
- Exportados como constantes `readonly` e, para a página, uma função
  síncrona `getDashboardData()` que devolve tudo de uma vez (ponto único para
  trocar os mocks por dados reais num projeto derivado).

### `apps/web/lib/format`: formatação pt-BR

- `lib/format/index.ts` (+ teste): `formatNumber` e `formatPercent` com
  `Intl.NumberFormat('pt-BR')` (`12.480`, `2,74%`, `8,2%`, com
  `minimumFractionDigits` / `maximumFractionDigits` adequados a cada valor),
  `formatDayMonth('2026-10-13') → '13/10'`, `formatDate('2026-10-27') →
  '27/10/2026'` e `formatDateTime('2026-10-27T09:42') → '27/10/2026 às 09:42'`.
  As datas são formatadas a partir das partes da string ISO, sem `Date`, para
  não depender do fuso do servidor nem do navegador (sem divergência na
  hidratação).

### `apps/web/components/dashboard`: componentes reutilizáveis

Todos com CSS Modules e só tokens do `packages/ui`; recebem dados por props
(nenhum importa `lib/mocks`).

- **`MetricCard`** (Server Component): `Card default` sem título; `<h3>` com
  `caption` + `--font-weight-medium`; valor em estilo `metric` com
  `tabular-nums` e `--space-2` abaixo do rótulo; variação em
  `--font-size-sm`: seta "▲"/"▼" `aria-hidden`, texto `visually-hidden`
  "Aumento de"/"Queda de", percentual em `--font-weight-medium` com
  `--color-success`/`--color-danger`, e o complemento " em relação aos 30
  dias anteriores" em `--color-text-muted` (`--space-1`). Props: `label`,
  `value` (já formatado), `change` (número) e `comparisonLabel` opcional.
- **`MetricGrid`**: `<section aria-labelledby>` com `<h2 class="visually-hidden">`
  "Métricas do período" e a lista de `MetricCard`; grid de 1 / 2 (a partir de
  768px) / 4 colunas (a partir de 1024px), `align-items: stretch`.
- **`AreaChartCard`** + **`AreaChart`** (`'use client'`, recharts):
  - `AreaChartCard` (Server Component) é o `Card` com título (`<h2>`),
    descrição, resumo `visually-hidden` logo após a descrição e o gráfico; com
    série vazia, mostra "Sem dados no período." centralizado em `caption`, na
    mesma altura do gráfico.
  - `AreaChart` envolve `ResponsiveContainer` num `<div aria-hidden="true">`
    com altura de 240px abaixo de 768px e 280px a partir dele (as `calc()` de
    tokens da tela 06). Série única: `Area type="monotone"`, linha `2px`
    `stroke="var(--color-chart-1)"`, `fill="var(--color-chart-1-fill)"`
    (opacidade 1), `dot={false}`, `activeDot` raio 4 com borda `2px`
    `--color-surface`; `CartesianGrid vertical={false}` em
    `--color-chart-grid`; eixos com `--font-size-xs`, `--color-chart-axis`,
    `--font-sans`, sem linha no eixo Y, linha do eixo X em `--color-chart-grid`.
  - Eixo X com `ticks` explícitos: a partir de 1024px (via `useMediaQuery`),
    um a cada 5 dias a partir do primeiro (28/09, 03/10, …, 23/10); abaixo,
    primeiro, meio (índice 15) e último (28/09, 13/10, 27/10). Eixo Y começa
    em 0, `tickCount={5}`, `formatNumber`.
  - Tooltip com `content` próprio (`ChartTooltip`): fundo `--color-surface`,
    borda `--color-border`, `--shadow-md`, `--radius-md`, padding
    `--space-2` × `--space-3`; data `dd/mm/aaaa` em `--font-size-xs` muted e
    "Visitas: 1.234" em `--font-size-sm` semibold. Sem legenda.
  - Animação: `isAnimationActive={false}` quando
    `(prefers-reduced-motion: reduce)` casa; senão `animationDuration={300}`
    (valor de `--duration-slow`).
  - Props genéricas: `data` (`{ date, value }[]`), `seriesLabel`, `title`,
    `description`, `summary`, `emptyMessage`. O resumo da série de visitas
    (total, mínimo e máximo com datas) é calculado por uma função pura
    `summarizeSeries()` em `components/dashboard/summarize-series.ts`,
    testada, e montado no texto exato da tela 06 pela página.
- **`ActivityFeedCard`**: `Card` "Atividades recentes" / "Ações mais
  recentes dos usuários." com `titleId` fixo; `<ul aria-labelledby>` sem
  marcadores; cada item com `Avatar md` e duas linhas (`body-sm` com o e-mail
  em `--font-weight-medium` e `overflow-wrap: anywhere` seguido da ação;
  `<time dateTime>` em `caption`), separadores `1px` `--color-border` com
  `--space-3` acima e abaixo, sem borda no primeiro. Vazio: "Nenhuma
  atividade recente." em `caption`, padding `--space-8`, centralizado.
- **`SignupsTableCard`**: `Card` "Registros recentes" / "Últimos cadastros
  de exemplo." com `titleId` fixo, usando a `Table` do `packages/ui` com as
  colunas E-mail (`body-sm`), Data de cadastro (`muted`, `formatDate`),
  Status (`Badge`: Ativo `success`, Pendente `warning`, Inativo `neutral`) e
  Visitas (`align: 'end'`); vazio pelo `emptyMessage` padrão da Table.
- `components/dashboard/index.ts` reexporta os componentes.

### `apps/web/app/(privado)/dashboard`

- **`page.tsx`** (Server Component): `export const metadata = { title:
  'Dashboard · Projeto Web' }`; `PageHeader` "Dashboard" / "Resumo de
  exemplo com dados ilustrativos.", sem ações; lê `getDashboardData()`
  (síncrono, sem api) e monta as três linhas.
- **`page.module.css`**: grid com `gap: var(--space-4)` e `--space-6` a
  partir de 768px; linha 2 empilhada (gráfico primeiro) até 1023px e, a
  partir de 1024px, grid de 3 colunas com o gráfico em 2 e as atividades em 1,
  com cards de mesma altura; linha 3 em largura total.
- Sem `loading.tsx` próprio (o do layout privado cobre) e sem tratamento de
  erro próprio.

### Testes (vitest + testing-library)

- `lib/mocks/dashboard.test.ts`: 30 pontos de 28/09 a 27/10/2026 em ordem;
  soma 12.480 igual ao valor da métrica "Visitas"; mínimo 321 em 11/10 e
  máximo 509 em 21/10; 5 registros e 5 atividades na ordem da tela.
- `lib/format/index.test.ts`: números, percentuais e datas no formato pt-BR.
- `summarize-series.test.ts`: total, mínimo, máximo e série vazia.
- `MetricCard.test.tsx` / `MetricGrid.test.tsx`: `<h3>`, valor, seta
  `aria-hidden`, prefixo "Aumento de"/"Queda de", classe de sentido, `<h2>`
  "Métricas do período" e ordem dos 4 cards.
- `AreaChartCard.test.tsx`: título, descrição, resumo `visually-hidden`,
  contêiner do gráfico `aria-hidden` e estado vazio; o recharts roda em jsdom
  com `ResizeObserver` stub no teste e `matchMedia` mockado (ticks de `lg` e
  de mobile, animação desligada com reduced motion), sem depender de medidas
  reais do SVG. `ChartTooltip` testado isolado (data e "Visitas: 1.234").
- `ActivityFeedCard.test.tsx`: `<ul>` nomeada pelo título, iniciais,
  `<time dateTime>`, texto da ação e estado vazio.
- `SignupsTableCard.test.tsx`: cabeçalhos, 5 linhas, badges com o texto do
  status, data formatada, região focável nomeada pelo título e estado vazio.
- `app/(privado)/dashboard/page.test.tsx`: `<h1>` "Dashboard", descrição,
  as seções com `<h2>` na ordem (métricas, gráfico, atividades, registros),
  valores dos mocks e o contêiner da tabela como único elemento focável do
  conteúdo.

## O que fica de fora

- Filtros, troca de período, exportação, legendas e múltiplas séries: o
  design não os define.
- Qualquer chamada à api, endpoint novo ou dado real: fora do escopo do
  plano.
- `.env.example`, scripts `dev`/`db:*`, README e revisão geral de código
  morto: fica para a etapa 14.
- Testes e2e de navegador e verificação visual por screenshot: fora do
  escopo do plano.
- Mudanças no perfil, na top bar, no `PageHeader` ou no `packages/ui`: o
  que existe basta para esta etapa.

## Critérios de aceite

- Com sessão, `/dashboard` mostra o cabeçalho de página, as 4 métricas, o
  gráfico de área, as atividades e a tabela com os textos, valores, tokens,
  grid responsivo e estados de `06-dashboard.md`; o `<title>` é
  "Dashboard · Projeto Web".
- Todos os dados vêm de `apps/web/lib/mocks`; a página não chama a api nem
  usa `fetch`.
- O gráfico usa só as CSS variables `--color-chart-*` e os tokens da tela;
  respeita `prefers-reduced-motion`; o SVG é `aria-hidden` e o resumo
  textual está no Card.
- Os componentes de `apps/web/components/dashboard` recebem dados por props
  e têm estado vazio testado.
- `recharts` é a única dependência nova; nada fora de `projeto-web/` muda.
- Da pasta `projeto-web/`, `npm run build`, `npm run lint`,
  `npm run typecheck` e `npm run test` passam.

## Decisões tomadas sem consulta

- A proposta foi escrita antes da entrega da etapa 12 e revisada depois do
  arquivamento dela: o `PageHeader` (`components/private/PageHeader.tsx`) e o
  `titleId` do `Card` existem como previsto, então a tarefa de conferência
  foi trocada por referências diretas ao código real.
- `<ul>` das atividades e a `Table` precisam de `aria-labelledby` apontando
  para o título do Card; por isso os Cards do dashboard usam `titleId` fixo
  (`activity-card-title`, `signups-card-title`, `visits-chart-title`), cada
  um usado uma única vez na página.
- Cores no recharts passadas como `var(--color-chart-*)` nas props
  `stroke`/`fill` (os navegadores resolvem `var()` em atributos de
  apresentação SVG), sem duplicar hexadecimais no TypeScript. A duração da
  animação é o número 300 por o recharts exigir milissegundos; o comentário
  aponta `--duration-slow` como origem.
- Os ticks do eixo X dependem de `useMediaQuery('(min-width: 1024px)')`, que
  é `false` no servidor: a primeira pintura mostra os 3 rótulos de mobile e
  passa aos 6 de desktop na hidratação. O gráfico já é só client (o recharts
  mede o contêiner), então não há conteúdo de texto divergente.
- Formatação de datas por partes da string ISO, sem `Date` nem fuso, para
  telas e testes determinísticos; números com `Intl.NumberFormat('pt-BR')`.
- No momento desta proposta, `projeto-web/` continua sem `node_modules` e
  sem `package-lock.json` neste checkout; a instalação de `recharts` é feita com
  `npm install` da pasta `projeto-web/`, que gera/atualiza o lockfile do
  monorepo como a etapa 2 definiu.
- Na aplicação (lote 1), o `npm install recharts -w @projeto-web/web` foi
  negado pelo ambiente. O `recharts` foi declarado à mão em
  `apps/web/package.json` com `^3.10.1` (versão atual segundo
  `npm view recharts version`); como o checkout continua sem `node_modules` e
  sem `package-lock.json`, o próximo `npm install` da pasta `projeto-web/`
  instala o pacote e gera o lockfile. Pelo mesmo motivo, os testes do lote 1
  não puderam ser executados com vitest nesta sessão; a lógica pura
  (formatação, mocks e `summarizeSeries`) foi conferida executando os arquivos
  `.ts` direto no Node 24.
- `formatPercent(value, fractionDigits?)` recebe pontos percentuais e, sem
  `fractionDigits`, usa de 0 a 2 casas (só as necessárias): cobre `2,74%`,
  `8,2%` e `0,4%` sem um campo extra no tipo `Metric`. `formatNumber(value,
  maximumFractionDigits = 0)` arredonda para inteiro por padrão. Strings fora
  do formato ISO esperado lançam `RangeError`.
- `MetricCard` trata variação zero como aumento (▲ / "Aumento de"), já que o
  design só define os dois sentidos. O sentido também fica em
  `data-trend="up|down"`, que os testes conferem: o vitest do web gera nomes
  de classe com hash para os CSS Modules (só o do `packages/ui` usa
  `non-scoped`), e não convinha mudar a configuração de testes do app por
  isso. A distância de `--space-1` até o complemento vem de `column-gap`
  num `<p>` flex; o espaço literal entre os dois mantém o texto lido como
  "Aumento de 8,2% em relação aos 30 dias anteriores".
- `MetricGrid` recebe `metrics` (`{ id, label, value já formatado, change }`)
  e `title` opcional (padrão "Métricas do período"); o id do `<h2>` vem de
  `useId()`. Os cards são filhos diretos do grid (sem `<ul>`), já que o
  design não pede semântica de lista para as métricas.
- `summarizeSeries()` devolve, além de total, mínimo e máximo, o primeiro e o
  último ponto (`first`/`last`), que o resumo da tela 06 usa ("entre
  28/09/2026 e 27/10/2026"); em empates fica com o primeiro ponto do extremo
  e devolve `null` para série vazia.
- Imports internos do web por caminho relativo (`../../lib/format`), como no
  resto do app: o alias `@/` existe no `tsconfig`, mas não no vitest.
- Lote 2: `ChartTooltip` é puramente visual e recebe `date`, `value` e
  `seriesLabel` já extraídos; o `AreaChart` faz a ponte com o `content` do
  `Tooltip` do recharts. Assim o tooltip é testado isolado e não depende dos
  tipos internos do recharts.
- A escolha dos rótulos do eixo X ficou numa função pura
  `getXAxisTicks(data, wide)` em `components/dashboard/chart-ticks.ts`
  (meio = `Math.floor(length / 2)`, índice 15 para 30 pontos; sem datas
  repetidas em séries curtas), testada sem depender das medidas do SVG no
  jsdom. Pelo mesmo motivo, o contêiner `aria-hidden` do gráfico expõe
  `data-animation="on|off"` (como o `data-trend` do `MetricCard`), que o teste
  confere com `matchMedia` mockado para reduced motion.
- Os rótulos dos eixos recebem `fill`, `font-family` e `font-size` por CSS
  Module (`:global(.recharts-cartesian-axis-tick-value)`), que vence os
  atributos de apresentação do recharts; linhas, área, grade e ponto ativo
  usam `var(--color-chart-*)` nas props, como já decidido. Sem marcas de tick
  (`tickLine={false}`) nos dois eixos, já que o design não as define; o cursor
  do tooltip usa `--color-chart-grid` para não introduzir cor fora dos tokens.
- A altura do estado vazio do `AreaChartCard` repete as mesmas `calc()` de
  tokens do gráfico (240/280px), em vez de o componente server importar o CSS
  Module do componente client.
- `ActivityFeedCard` e `SignupsTableCard` recebem os dados por props com tipos
  próprios (`ActivityFeedItem`, `SignupsTableRow`), estruturalmente
  compatíveis com os mocks, e trazem título, descrição, `titleId` e texto de
  vazio da tela 06 como padrões sobrescrevíveis. A coluna E-mail não ganhou
  classe extra: a célula da `Table` já usa o estilo `body-sm`; a coluna
  Visitas usa `formatNumber`.
- Como no lote 1, `projeto-web/` segue sem `node_modules`, então vitest, tsc e
  eslint não puderam rodar nesta sessão. Os 18 arquivos de
  `components/dashboard` passaram pelo parse do `deno lint` (offline) e
  `getXAxisTicks` foi executada no Node 24 com a série dos mocks (ticks
  28/09, 03/10, 08/10, 13/10, 18/10, 23/10 e 28/09, 13/10, 27/10). O código do
  recharts foi escrito contra a API da v3 sem o pacote instalado; a
  verificação completa da etapa 6.2 confirma.
- Lote 3: a página converte os mocks para as props dos componentes
  (`Metric` → `MetricGridItem` com o valor formatado por `formatNumber` ou
  `formatPercent` conforme `format`; `VisitsPoint` → `{ date, value }`) e
  monta o resumo do gráfico com `summarizeSeries()` + `formatDate`, no texto
  exato da tela 06. A linha 2 é um grid próprio (`.chartRow`) em que o
  gráfico ocupa 2 colunas por `> :first-child`, já que os Cards do dashboard
  não recebem `className`; os itens de grid esticam por padrão, então os
  cards da linha ficam com a mesma altura.
- O recharts 3 liga `accessibilityLayer` por padrão, o que põe
  `tabindex="0"` no SVG e criaria um elemento focável dentro do contêiner
  `aria-hidden`. O `AreaChart` passou a usar `accessibilityLayer={false}`,
  para a tabela continuar sendo o único focável do conteúdo, como pede a
  tela 06. No jsdom o `ResponsiveContainer` não tem medidas e não desenha o
  SVG, então o teste da página confere os focáveis do HTML renderizado, mas
  não cobre esse atributo.
- O teste da página troca o `fetch` global por um mock e confere que ele não
  é chamado (critério "a página não chama a api").
- Como nos lotes 1 e 2, o `npm install` da pasta `projeto-web/` foi negado
  pelo ambiente nesta sessão: `build`, `lint`, `typecheck` e `test` não
  puderam rodar. A tarefa 6.2 foi reescrita no `tarefas.md` e a verificação
  fica com o devkit.
