# Tarefas — Dashboard mockado

## 1. Base: dependência, mocks e formatação

- [x] 1.1 Declarar `recharts` (`^3.10.1`, versão atual do registro) nas `dependencies` de `apps/web`. Reescrita: o ambiente desta sessão negou o `npm install recharts -w @projeto-web/web` e `projeto-web/` não tem `node_modules` nem `package-lock.json`; a dependência foi adicionada à mão no `package.json` e entra no lockfile no próximo `npm install` da pasta `projeto-web/`
- [x] 1.2 Criar `apps/web/lib/format` com `formatNumber`, `formatPercent`, `formatDayMonth`, `formatDate` e `formatDateTime` (pt-BR, sem `Date`) e o teste
- [x] 1.3 Criar `apps/web/lib/mocks/dashboard.ts` e `index.ts` com tipos, os valores da tela 06 e `getDashboardData()`
- [x] 1.4 Testar a coerência dos mocks (30 dias, soma 12.480, mínimo e máximo, ordens de registros e atividades)

## 2. Componentes de métricas

- [x] 2.1 Criar `MetricCard` (rótulo `<h3>`, valor `metric`, variação com seta `aria-hidden`, prefixo `visually-hidden` e cores de sentido)
- [x] 2.2 Criar `MetricGrid` (seção com `<h2>` oculto e grid 1/2/4 colunas)
- [x] 2.3 Testar `MetricCard` e `MetricGrid`

## 3. Gráfico

- [x] 3.1 Criar `summarize-series.ts` (total, mínimo, máximo) e o teste
- [x] 3.2 Criar `ChartTooltip` com os tokens da tela 06 e o teste
- [x] 3.3 Criar `AreaChart` client com recharts: cores `--color-chart-*`, grade horizontal, eixos, ticks por breakpoint, alturas 240/280 e animação respeitando reduced motion
- [x] 3.4 Criar `AreaChartCard` com título, descrição, resumo `visually-hidden`, contêiner `aria-hidden` e estado vazio
- [x] 3.5 Testar `AreaChartCard` em jsdom (stub de `ResizeObserver`, `matchMedia` mockado, estado vazio)

## 4. Atividades e tabela

- [x] 4.1 Criar `ActivityFeedCard` (lista com Avatar, ação, `<time>`, separadores e estado vazio)
- [x] 4.2 Criar `SignupsTableCard` com a `Table` e o `Badge` do `packages/ui`
- [x] 4.3 Testar `ActivityFeedCard` e `SignupsTableCard`, inclusive os estados vazios
- [x] 4.4 Criar `components/dashboard/index.ts` reexportando os componentes

## 5. Página `/dashboard`

- [x] 5.1 Criar `app/(privado)/dashboard/page.tsx` com `metadata`, `PageHeader` e as três linhas alimentadas por `getDashboardData()`
- [x] 5.2 Criar `page.module.css` com o grid responsivo e os gaps da tela 06
- [x] 5.3 Testar a página (`<h1>`, ordem das seções, valores dos mocks, único elemento focável do conteúdo)

## 6. Verificação

- [x] 6.1 Conferir que nenhum componente do dashboard chama a api nem importa `lib/api`
- [x] 6.2 Rodar `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test` da pasta `projeto-web/` e corrigir o que falhar. Reescrita: o ambiente desta sessão negou o `npm install` da pasta `projeto-web/`, que continua sem `node_modules` e sem `package-lock.json`; os quatro comandos não puderam rodar aqui. Os arquivos novos passaram pelo parse do `deno lint` (offline), e a verificação completa fica com o devkit depois do `npm install`
