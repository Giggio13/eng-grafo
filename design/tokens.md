# Tokens do design system

Fonte única dos valores visuais. A etapa 3 transcreve cada linha para CSS
variables em `packages/ui` (no seletor `:root`), com o **nome exato** da
coluna "Token". Componentes e telas usam os tokens semânticos; a escala bruta
existe só para definir os semânticos.

Tema único (claro). Não há tema escuro.

## 1. Cores

### 1.1 Escala de cinzas (cinza-ardósia)

| Token | Valor | Uso |
| --- | --- | --- |
| `--color-white` | `#FFFFFF` | Base de superfícies e texto sobre cor forte |
| `--color-gray-50` | `#F8FAFC` | Fundo da página |
| `--color-gray-100` | `#F1F5F9` | Superfície atenuada, hover de linhas e itens |
| `--color-gray-200` | `#E2E8F0` | Bordas e divisores |
| `--color-gray-300` | `#CBD5E1` | Borda de hover de cards, trilho do Spinner |
| `--color-gray-400` | `#94A3B8` | Texto e borda desabilitados (isentos de contraste) |
| `--color-gray-500` | `#64748B` | Borda de controles, texto sutil (placeholder) |
| `--color-gray-600` | `#475569` | Texto secundário |
| `--color-gray-700` | `#334155` | Texto de badge neutro |
| `--color-gray-800` | `#1E293B` | Reserva da escala |
| `--color-gray-900` | `#0F172A` | Texto principal |

### 1.2 Primária (índigo)

| Token | Valor | Uso |
| --- | --- | --- |
| `--color-primary-50` | `#EEF2FF` | Fundo suave (item de navegação ativo, avatar) |
| `--color-primary-100` | `#E0E7FF` | Fundo suave em hover, área do gráfico |
| `--color-primary-500` | `#6366F1` | Reserva da escala |
| `--color-primary-600` | `#4F46E5` | Cor primária: botão, link, anel de foco |
| `--color-primary-700` | `#4338CA` | Hover da primária, texto sobre fundo primário suave |

### 1.3 Semânticas (cada uma com fundo suave e borda para o Alert)

| Token | Valor | Uso |
| --- | --- | --- |
| `--color-success` | `#15803D` | Texto e ícone de sucesso, variação positiva |
| `--color-success-soft` | `#F0FDF4` | Fundo do Alert/badge de sucesso |
| `--color-success-border` | `#BBF7D0` | Borda do Alert de sucesso |
| `--color-warning` | `#B45309` | Texto e ícone de aviso |
| `--color-warning-soft` | `#FFFBEB` | Fundo do Alert/badge de aviso |
| `--color-warning-border` | `#FDE68A` | Borda do Alert de aviso |
| `--color-danger` | `#B91C1C` | Erro, botão de perigo, variação negativa |
| `--color-danger-hover` | `#991B1B` | Hover do botão de perigo |
| `--color-danger-soft` | `#FEF2F2` | Fundo do Alert/badge de erro, hover do item de perigo |
| `--color-danger-border` | `#FECACA` | Borda do Alert de erro |
| `--color-info` | `#0369A1` | Texto e ícone informativo |
| `--color-info-soft` | `#F0F9FF` | Fundo do Alert/badge informativo |
| `--color-info-border` | `#BAE6FD` | Borda do Alert informativo |

### 1.4 Tokens semânticos (os componentes usam só estes e os da seção 1.3)

| Token | Valor | Uso |
| --- | --- | --- |
| `--color-bg` | `var(--color-gray-50)` | Fundo da página |
| `--color-surface` | `var(--color-white)` | Cards, top bar, inputs, menus |
| `--color-surface-muted` | `var(--color-gray-100)` | Cabeçalho de tabela, hover de linha/item, badge neutro |
| `--color-border` | `var(--color-gray-200)` | Bordas de card, divisores, separador de menu |
| `--color-border-strong` | `var(--color-gray-500)` | Borda de Input e botão secundário (≥ 3:1) |
| `--color-text` | `var(--color-gray-900)` | Texto principal |
| `--color-text-muted` | `var(--color-gray-600)` | Texto secundário, ajuda de campo, legendas |
| `--color-text-subtle` | `var(--color-gray-500)` | Placeholder; só sobre `--color-surface` ou `--color-bg` |
| `--color-text-disabled` | `var(--color-gray-400)` | Texto e borda de controles desabilitados |
| `--color-text-on-primary` | `var(--color-white)` | Texto sobre `--color-primary` e `--color-danger` |
| `--color-primary` | `var(--color-primary-600)` | Botão primário, links, item ativo |
| `--color-primary-hover` | `var(--color-primary-700)` | Hover/pressionado da primária |
| `--color-primary-soft` | `var(--color-primary-50)` | Fundo de item ativo e do Avatar |
| `--color-primary-soft-text` | `var(--color-primary-700)` | Texto sobre `--color-primary-soft` |
| `--color-focus-ring` | `var(--color-primary-600)` | Contorno de foco visível |

## 2. Tipografia

### 2.1 Famílias

| Token | Valor | Uso |
| --- | --- | --- |
| `--font-sans` | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` | Todo o texto da interface |
| `--font-mono` | `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` | Identificadores e valores técnicos |

Fontes do sistema: sem fonte web nem download.

### 2.2 Escala de tamanhos

| Token | Valor | Uso |
| --- | --- | --- |
| `--font-size-xs` | `12px` | Badge, texto auxiliar pequeno |
| `--font-size-sm` | `14px` | Rótulos, ajuda, tabelas, menus, botões `sm`/`md` |
| `--font-size-md` | `16px` | Corpo (base), inputs, botão `lg` |
| `--font-size-lg` | `18px` | Título de card, subtítulo do hero |
| `--font-size-xl` | `20px` | Título de seção |
| `--font-size-2xl` | `24px` | Título de página, título do card de autenticação |
| `--font-size-3xl` | `30px` | Valor dos cards de métricas, título do hero no mobile |
| `--font-size-4xl` | `36px` | Título do hero no desktop |

Os inputs nunca ficam abaixo de `--font-size-md` (evita zoom automático no iOS).

### 2.3 Pesos

| Token | Valor | Uso |
| --- | --- | --- |
| `--font-weight-regular` | `400` | Corpo |
| `--font-weight-medium` | `500` | Rótulos, botões, itens de menu e navegação |
| `--font-weight-semibold` | `600` | Títulos de card e seção, cabeçalho de tabela |
| `--font-weight-bold` | `700` | Títulos de página e do hero, valores de métricas |

### 2.4 Alturas de linha

| Token | Valor | Uso |
| --- | --- | --- |
| `--line-height-tight` | `1.25` | Títulos e valores numéricos |
| `--line-height-normal` | `1.5` | Corpo, rótulos, campos |

### 2.5 Estilos de texto nomeados

Combinações fixas usadas pelos componentes e telas. Não são CSS variables:
`packages/ui` as expõe como classes utilitárias com o nome da primeira coluna.

| Estilo | Tamanho | Peso | Altura de linha | Cor | Uso |
| --- | --- | --- | --- | --- | --- |
| `display` | `--font-size-4xl` (mobile `--font-size-3xl`) | `--font-weight-bold` | `--line-height-tight` | `--color-text` | Título do hero |
| `heading-1` | `--font-size-2xl` | `--font-weight-bold` | `--line-height-tight` | `--color-text` | Título de página e do card de autenticação |
| `heading-2` | `--font-size-xl` | `--font-weight-semibold` | `--line-height-tight` | `--color-text` | Título de seção |
| `heading-3` | `--font-size-lg` | `--font-weight-semibold` | `--line-height-tight` | `--color-text` | Título de card |
| `metric` | `--font-size-3xl` | `--font-weight-bold` | `--line-height-tight` | `--color-text` | Valor dos cards de métricas |
| `body-lg` | `--font-size-lg` | `--font-weight-regular` | `--line-height-normal` | `--color-text-muted` | Subtítulo do hero |
| `body` | `--font-size-md` | `--font-weight-regular` | `--line-height-normal` | `--color-text` | Texto corrido |
| `body-sm` | `--font-size-sm` | `--font-weight-regular` | `--line-height-normal` | `--color-text` | Tabelas, menus, descrições de card |
| `label` | `--font-size-sm` | `--font-weight-medium` | `--line-height-normal` | `--color-text` | Rótulo de campo, botão |
| `caption` | `--font-size-sm` | `--font-weight-regular` | `--line-height-normal` | `--color-text-muted` | Ajuda de campo, legendas, datas |
| `overline` | `--font-size-xs` | `--font-weight-medium` | `--line-height-normal` | `--color-text-muted` | Badge, rótulo pequeno em maiúsculas |

## 3. Espaçamento

Escala de 4 px.

| Token | Valor | Uso |
| --- | --- | --- |
| `--space-0` | `0` | Zerar margens e espaços |
| `--space-1` | `4px` | Espaço entre ícone e texto, padding do badge (vertical) |
| `--space-2` | `8px` | Espaço entre rótulo e campo, itens de menu (vertical) |
| `--space-3` | `12px` | Padding horizontal de botão `sm` e de células |
| `--space-4` | `16px` | Padding horizontal de botão `md`/input, gutter mobile, espaço entre campos |
| `--space-5` | `20px` | Padding de card no mobile |
| `--space-6` | `24px` | Padding de card, gutter desktop, espaço entre cards |
| `--space-8` | `32px` | Padding do card de autenticação, espaço entre blocos |
| `--space-10` | `40px` | Espaço entre seções no mobile |
| `--space-12` | `48px` | Margem do card de autenticação ao topo |
| `--space-16` | `64px` | Espaço entre seções da landing no desktop |

## 4. Raios

| Token | Valor | Uso |
| --- | --- | --- |
| `--radius-sm` | `4px` | Badge, foco de itens de menu |
| `--radius-md` | `8px` | Botões, inputs, Alert, menus, monograma |
| `--radius-lg` | `12px` | Cards |
| `--radius-full` | `9999px` | Avatar, Spinner |

## 5. Sombras

| Token | Valor | Uso |
| --- | --- | --- |
| `--shadow-sm` | `0 1px 2px 0 rgba(15, 23, 42, 0.06), 0 1px 3px 0 rgba(15, 23, 42, 0.10)` | Cards, top bar |
| `--shadow-md` | `0 4px 6px -1px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.06)` | Card de autenticação |
| `--shadow-lg` | `0 10px 15px -3px rgba(15, 23, 42, 0.10), 0 4px 6px -4px rgba(15, 23, 42, 0.08)` | Dropdown/Menu |

## 6. Foco

| Token | Valor | Uso |
| --- | --- | --- |
| `--focus-ring-width` | `2px` | Espessura do contorno de foco (`outline`) |
| `--focus-ring-offset` | `2px` | Distância do contorno até o elemento (`outline-offset`) |

Foco visível só por teclado (`:focus-visible`), na cor `--color-focus-ring`.

## 7. Breakpoints

CSS variables não funcionam dentro de `@media`; estes tokens documentam os
valores, e as media queries usam o número literal (mobile first, `min-width`).

| Token | Valor | Uso |
| --- | --- | --- |
| `--breakpoint-sm` | `640px` | Celular grande: formulários lado a lado quando couber |
| `--breakpoint-md` | `768px` | Tablet: navegação da top bar visível, grid de 2 colunas |
| `--breakpoint-lg` | `1024px` | Desktop: grid de 4 cards de métricas, gráfico + atividades lado a lado |
| `--breakpoint-xl` | `1280px` | Desktop largo |

## 8. Larguras e alturas de layout

| Token | Valor | Uso |
| --- | --- | --- |
| `--layout-max-width` | `1200px` | Largura máxima do conteúdo (top bar e páginas) |
| `--layout-topbar-height` | `64px` | Altura da top bar privada e do header da landing |
| `--layout-auth-card-width` | `400px` | Largura máxima do card de login/registro |
| `--layout-form-max-width` | `560px` | Largura máxima dos cards do perfil |
| `--layout-gutter-mobile` | `16px` | Margem lateral abaixo de `md` |
| `--layout-gutter-desktop` | `24px` | Margem lateral a partir de `md` |
| `--control-height-sm` | `32px` | Altura de botão `sm` |
| `--control-height-md` | `40px` | Altura de botão e input `md` (padrão) |
| `--control-height-lg` | `48px` | Altura de botão `lg` |
| `--size-icon-sm` | `16px` | Ícone/Spinner pequeno |
| `--size-icon-md` | `20px` | Ícone/Spinner padrão |
| `--size-avatar-sm` | `32px` | Avatar da top bar |
| `--size-avatar-md` | `40px` | Avatar no cabeçalho do menu e nas atividades |
| `--size-logo` | `32px` | Lado do quadrado do monograma |

Alvos de toque nunca menores que `--control-height-md` em telas abaixo de `md`.

## 9. Z-index

| Token | Valor | Uso |
| --- | --- | --- |
| `--z-base` | `0` | Conteúdo normal |
| `--z-sticky` | `100` | Top bar fixa |
| `--z-dropdown` | `200` | Dropdown/Menu |
| `--z-overlay` | `300` | Reserva para sobreposições (não usada pelas telas atuais) |

## 10. Movimento

| Token | Valor | Uso |
| --- | --- | --- |
| `--duration-fast` | `120ms` | Hover e foco de botões, itens e links |
| `--duration-normal` | `200ms` | Abrir/fechar Dropdown, aparecer Alert |
| `--duration-slow` | `300ms` | Reserva para transições maiores |
| `--duration-spin` | `800ms` | Uma volta completa do Spinner |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Transições de estado |
| `--ease-out` | `cubic-bezier(0, 0, 0.2, 1)` | Entrada de elementos (Dropdown, Alert) |

Com `prefers-reduced-motion: reduce`, as transições ficam instantâneas e o
Spinner gira com `--duration-spin` multiplicado por 2 (a rotação comunica o
carregamento e não é removida).

## 11. Gráfico

| Token | Valor | Uso |
| --- | --- | --- |
| `--color-chart-1` | `var(--color-primary-600)` | Série 1 (linha do gráfico de área do dashboard) |
| `--color-chart-1-fill` | `var(--color-primary-100)` | Preenchimento da área da série 1 |
| `--color-chart-2` | `#0891B2` | Série 2 (ciano) |
| `--color-chart-3` | `#D97706` | Série 3 (âmbar) |
| `--color-chart-4` | `#DB2777` | Série 4 (rosa) |
| `--color-chart-grid` | `var(--color-border)` | Linhas de grade |
| `--color-chart-axis` | `var(--color-text-muted)` | Linha e rótulos dos eixos |

As séries 2 a 4 ficam reservadas: o gráfico do dashboard usa só a série 1.
O tooltip do gráfico usa `--color-surface`, `--color-border`, `--shadow-md` e
`--radius-md`.

## 12. Contraste (WCAG 2.1 AA)

Razão calculada pela fórmula de luminância relativa da WCAG 2.1. Mínimos:
**4,5:1** para texto normal; **3:1** para texto grande (≥ 24 px, ou ≥ 18,66 px
em negrito) e elementos de UI (bordas de controle, anel de foco, séries do
gráfico). Texto e bordas de controles desabilitados são isentos (WCAG 1.4.3).

### 12.1 Texto

| Texto | Fundo | Razão | Mínimo | Resultado |
| --- | --- | --- | --- | --- |
| `--color-text` `#0F172A` | `--color-surface` `#FFFFFF` | 17,85:1 | 4,5:1 | Passa |
| `--color-text` `#0F172A` | `--color-bg` `#F8FAFC` | 17,06:1 | 4,5:1 | Passa |
| `--color-text` `#0F172A` | `--color-surface-muted` `#F1F5F9` | 16,30:1 | 4,5:1 | Passa |
| `--color-text-muted` `#475569` | `--color-surface` `#FFFFFF` | 7,58:1 | 4,5:1 | Passa |
| `--color-text-muted` `#475569` | `--color-bg` `#F8FAFC` | 7,24:1 | 4,5:1 | Passa |
| `--color-text-muted` `#475569` | `--color-surface-muted` `#F1F5F9` | 6,92:1 | 4,5:1 | Passa |
| `--color-text-subtle` `#64748B` | `--color-surface` `#FFFFFF` | 4,76:1 | 4,5:1 | Passa |
| `--color-text-subtle` `#64748B` | `--color-bg` `#F8FAFC` | 4,55:1 | 4,5:1 | Passa |
| `--color-text-on-primary` `#FFFFFF` | `--color-primary` `#4F46E5` | 6,29:1 | 4,5:1 | Passa |
| `--color-text-on-primary` `#FFFFFF` | `--color-primary-hover` `#4338CA` | 7,90:1 | 4,5:1 | Passa |
| `--color-primary` `#4F46E5` (link) | `--color-surface` `#FFFFFF` | 6,29:1 | 4,5:1 | Passa |
| `--color-primary` `#4F46E5` (link) | `--color-bg` `#F8FAFC` | 6,01:1 | 4,5:1 | Passa |
| `--color-primary-hover` `#4338CA` (link em hover) | `--color-surface` `#FFFFFF` | 7,90:1 | 4,5:1 | Passa |
| `--color-primary-soft-text` `#4338CA` | `--color-primary-soft` `#EEF2FF` | 7,07:1 | 4,5:1 | Passa |
| `--color-primary-soft-text` `#4338CA` | `--color-primary-100` `#E0E7FF` | 6,41:1 | 4,5:1 | Passa |
| `--color-success` `#15803D` | `--color-success-soft` `#F0FDF4` | 4,79:1 | 4,5:1 | Passa |
| `--color-success` `#15803D` | `--color-surface` `#FFFFFF` | 5,02:1 | 4,5:1 | Passa |
| `--color-warning` `#B45309` | `--color-warning-soft` `#FFFBEB` | 4,84:1 | 4,5:1 | Passa |
| `--color-warning` `#B45309` | `--color-surface` `#FFFFFF` | 5,02:1 | 4,5:1 | Passa |
| `--color-danger` `#B91C1C` | `--color-danger-soft` `#FEF2F2` | 5,91:1 | 4,5:1 | Passa |
| `--color-danger` `#B91C1C` | `--color-surface` `#FFFFFF` | 6,47:1 | 4,5:1 | Passa |
| `--color-info` `#0369A1` | `--color-info-soft` `#F0F9FF` | 5,57:1 | 4,5:1 | Passa |
| `--color-info` `#0369A1` | `--color-surface` `#FFFFFF` | 5,93:1 | 4,5:1 | Passa |
| `--color-text-on-primary` `#FFFFFF` | `--color-danger` `#B91C1C` | 6,47:1 | 4,5:1 | Passa |
| `--color-text-on-primary` `#FFFFFF` | `--color-danger-hover` `#991B1B` | 8,31:1 | 4,5:1 | Passa |
| `--color-gray-700` `#334155` (badge neutro) | `--color-surface-muted` `#F1F5F9` | 9,45:1 | 4,5:1 | Passa |
| `--color-chart-axis` `#475569` | `--color-surface` `#FFFFFF` | 7,58:1 | 4,5:1 | Passa |

Par proibido: `--color-text-subtle` sobre `--color-surface-muted` dá 4,34:1 e
não atinge 4,5:1; nesse fundo use `--color-text-muted`.

### 12.2 Elementos de UI

| Elemento | Fundo | Razão | Mínimo | Resultado |
| --- | --- | --- | --- | --- |
| `--color-border-strong` `#64748B` (borda de Input) | `--color-surface` `#FFFFFF` | 4,76:1 | 3:1 | Passa |
| `--color-focus-ring` `#4F46E5` | `--color-surface` `#FFFFFF` | 6,29:1 | 3:1 | Passa |
| `--color-focus-ring` `#4F46E5` | `--color-bg` `#F8FAFC` | 6,01:1 | 3:1 | Passa |
| `--color-danger` `#B91C1C` (borda de Input com erro) | `--color-surface` `#FFFFFF` | 6,47:1 | 3:1 | Passa |
| `--color-chart-1` `#4F46E5` | `--color-surface` `#FFFFFF` | 6,29:1 | 3:1 | Passa |
| `--color-chart-2` `#0891B2` | `--color-surface` `#FFFFFF` | 3,68:1 | 3:1 | Passa |
| `--color-chart-3` `#D97706` | `--color-surface` `#FFFFFF` | 3,19:1 | 3:1 | Passa |
| `--color-chart-4` `#DB2777` | `--color-surface` `#FFFFFF` | 4,60:1 | 3:1 | Passa |

`--color-border` (`#E2E8F0`) é decorativo (divisores e contorno de cards, cujo
conteúdo já se distingue pelo fundo e pela sombra) e não entra na regra de 3:1.
