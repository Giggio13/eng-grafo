# Pacote UI com componentes base

## Por quê

A etapa 1 deixou em `projeto-web/design/` a referência visual única do
boilerplate (`tokens.md` e `componentes.md`), e a etapa 2 montou o monorepo com
`apps/web`, `apps/api` e os pacotes `tsconfig`, `eslint-config` e `shared`
(escopo `@projeto-web/*`). Na etapa 2 o `npm install` foi negado pelo ambiente:
hoje não existem `node_modules/` nem `package-lock.json` em `projeto-web/`.
Todas as telas das etapas 9 a 13 dependem dos mesmos tokens e componentes
base. Sem um `packages/ui`, cada tela reinventaria cores, espaçamentos e
estados, e a fidelidade ao design se perderia. Esta etapa transcreve os tokens
para CSS variables e implementa os componentes base uma única vez, testados,
para o web consumir.

## O que muda

Cria o workspace `projeto-web/packages/ui` (`@projeto-web/ui`) e faz o
`apps/web` consumi-lo.

```
packages/ui/
├── package.json          # @projeto-web/ui, exports, scripts build/lint/typecheck/test/dev
├── tsconfig.json         # estende @projeto-web/tsconfig/react-library.json
├── eslint.config.mjs     # importa @projeto-web/eslint-config/base
├── vitest.config.mts     # jsdom + JSX automático via oxc (mesmo padrão do apps/web)
└── src/
    ├── index.ts          # barrel com todos os componentes, tipos e getInitials
    ├── css-modules.d.ts  # declaração de tipos para *.module.css
    ├── styles/
    │   ├── tokens.css    # :root com todos os tokens de design/tokens.md
    │   ├── base.css      # reset mínimo, body, foco, prefers-reduced-motion
    │   ├── utilities.css # estilos de texto nomeados + visually-hidden
    │   └── globals.css   # importa os três acima (ponto de entrada do web)
    └── components/
        ├── button/       # Button.tsx, Button.module.css, Button.test.tsx
        ├── spinner/
        ├── input/
        ├── form-field/   # Label e FormField
        ├── card/
        ├── avatar/       # Avatar + getInitials
        ├── alert/
        ├── dropdown/     # Dropdown, DropdownItem, DropdownSeparator, DropdownHeader
        └── table/        # Table + Badge
```

### Tokens e estilos globais

- `tokens.css` declara no `:root` **cada linha** de `design/tokens.md`, com o
  nome exato da coluna "Token": escala de cinzas, primária, semânticas, tokens
  semânticos (que referenciam a escala com `var()`), tipografia, espaçamento,
  raios, sombras, foco, breakpoints (só documentais), layout, z-index,
  movimento e gráfico.
- `base.css`: `box-sizing: border-box`, `body` com `--font-sans`,
  `--font-size-md`, `--line-height-normal`, `--color-text` sobre `--color-bg`;
  com `prefers-reduced-motion: reduce`, transições instantâneas (a regra do
  Spinner fica no próprio componente).
- `utilities.css`: classes globais com o nome exato dos estilos de texto
  nomeados (`display` — com o tamanho mobile abaixo de `768px` —, `heading-1`,
  `heading-2`, `heading-3`, `metric`, `body-lg`, `body`, `body-sm`, `label`,
  `caption`, `overline`) e `visually-hidden`.
- O pacote exporta `@projeto-web/ui/styles.css` (→ `src/styles/globals.css`).

### Componentes (React + CSS Modules, só tokens semânticos)

Cada um segue `design/componentes.md` à risca (anatomia, variantes, tamanhos,
estados, movimento e acessibilidade):

- **Button**: variantes `primary|secondary|ghost|danger`, tamanhos
  `sm|md|lg`, `block`, `loading` (Spinner `sm` `aria-hidden`, `disabled`,
  `aria-busy="true"`, rótulo de carregamento opcional sem encolher a largura),
  `type` padrão `button`. Exporta também `buttonClassName({ variant, size,
  block })`, para links com aparência de botão (ex.: `next/link` nas etapas 9+).
- **Spinner**: tamanhos `sm|md`, `currentColor`; isolado tem `role="status"`
  e texto `visually-hidden` (padrão "Carregando…"); com `decorative`, fica
  `aria-hidden="true"`. Volta em `--duration-spin` (×2 com movimento reduzido).
- **Input**: `<input>` com estados de hover, foco, erro (`invalid` →
  `aria-invalid="true"` e borda `--color-danger`), desabilitado e somente
  leitura; fonte nunca abaixo de `--font-size-md`.
- **Label** e **FormField**: FormField recebe `id`, `label`, `help` e
  `error` e renderiza Label + Input com os ids e atributos da tabela de
  `componentes.md` (`{id}-help`, `{id}-error`, `aria-describedby`,
  `aria-invalid`, `aria-required="true"`); o erro substitui a ajuda, sem
  `role="alert"`. As demais props vão para o Input.
- **Card**: variantes `default|raised`, `title` (heading com `as`, padrão
  `h2`, aparência `heading-3`), `description`, `footer`; com título renderiza
  `<section aria-labelledby>`, sem título `<div>`; padding responsivo.
- **Avatar**: tamanhos `sm|md`, `aria-hidden="true"`, iniciais pela função
  exportada `getInitials(email)`, que implementa as 5 regras e os 4 exemplos
  de `componentes.md`.
- **Alert**: variantes `success|error|warning|info` com o `role` da tabela
  (`status`/`alert`), título opcional, sem ícone e sem botão de fechar,
  animação de entrada respeitando movimento reduzido.
- **Dropdown/Menu** (client component, `'use client'`): gatilho `ghost` com
  `aria-haspopup="menu"`, `aria-expanded`, `aria-controls` e `aria-label`
  opcional, indicador "▾" `aria-hidden`; painel `role="menu"` com
  `aria-labelledby`; `DropdownItem` como link (`href`) ou ação (`onSelect`),
  variante `danger`, `role="menuitem"` e `tabindex="-1"`; `DropdownSeparator`
  (`role="separator"`) e `DropdownHeader` (`role="presentation"`). Teclado e
  mouse exatamente como a tabela "Comportamento e teclado" (Enter/Espaço/↓/↑
  no gatilho, ↓/↑ com volta, Home/End, Esc devolve o foco, Tab fecha, clique
  fora fecha).
- **Table** + **Badge**: `columns` (chave, cabeçalho, `align: 'end'` para
  numéricas com `tabular-nums`, `muted` para secundárias, `render` opcional) e
  `rows`; contêiner de rolagem `role="region"`, `tabIndex={0}` e
  `aria-labelledby` (recebido da tela); `<th scope="col">`; estado vazio com
  `colSpan` e texto padrão "Nenhum registro encontrado."; Badge com variantes
  `success|warning|danger|info|neutral`.

### Configuração e scripts do pacote

- Pacote consumido **direto do código-fonte** (sem `dist/`): `exports` com
  `"."` → `src/index.ts` e `"./styles.css"` → `src/styles/globals.css`;
  `react`/`react-dom` como `peerDependencies`.
- Scripts: `build` e `typecheck` = `tsc --noEmit`, `lint` = `eslint .`,
  `test` = `vitest run`, `dev` = `vitest` (não há servidor próprio).
- `packages/tsconfig` ganha `react-library.json` (base + `module: ESNext`,
  `moduleResolution: Bundler`, `jsx: react-jsx`, `lib` com DOM, `noEmit`, sem
  `declaration`), incluído no `files` do `package.json`, e o `ui` o estende.
- `vitest.config.mts` copia o do `apps/web` (`oxc.jsx.runtime: 'automatic'`,
  `environment: 'jsdom'`, `include: ['**/*.test.{ts,tsx}']`), sem plugin React.
- `turbo.json` não muda: o `build` do `ui` não gera saída e os demais apps já
  dependem de `^build`.

### Consumo no `apps/web`

- `next.config.ts` passa a ter `transpilePackages: ['@projeto-web/ui']`.
- `apps/web/package.json` ganha a dependência `@projeto-web/ui` (workspace).
- `app/layout.tsx` importa `@projeto-web/ui/styles.css`.
- A página placeholder passa a usar o `Card` do pacote, com o título atual
  como `title` (`as="h1"`) e o parágrafo atual como conteúdo; o teste existente
  (heading nível 1 "Projeto Web") continua passando sem mudança de asserção, e
  ganha a checagem de que o texto está dentro de uma `<section>`.

### Testes (vitest + @testing-library/react, jsdom)

Um arquivo de teste por componente, sem `@testing-library/jest-dom` (asserções
com `expect` puro sobre o DOM):

- Button: variante/tamanho aplicam classes, `type` padrão, `loading` gera
  `disabled` + `aria-busy` + Spinner `aria-hidden`, clique ignorado.
- Spinner: `role="status"` com texto padrão; `decorative` → `aria-hidden`.
- FormField: `for`/`id`, `aria-describedby` alterna entre `-help` e `-error`,
  `aria-invalid` só com erro, `aria-required`.
- Card: `<section aria-labelledby>` com título e `<div>` sem; `as` muda o nível.
- Avatar/`getInitials`: os 4 exemplos da referência, resultado vazio → `?`.
- Alert: `role` correto por variante.
- Dropdown: atributos ARIA, abrir por clique/Enter/↓/↑, navegação com volta,
  Home/End, Esc devolve o foco, clique fora fecha, `onSelect` executa e fecha.
- Table: cabeçalhos `scope="col"`, alinhamento numérico, estado vazio com
  `colSpan` e texto padrão, Badge por variante.

## O que fica de fora

- Logo/monograma, cabeçalho de página e link de texto (blocos de apoio da
  seção 10 de `componentes.md`): a própria referência permite criá-los nas
  etapas das telas; ficam para a etapa 9 (logo e link de texto, na landing) e
  a etapa 11 (cabeçalho de página, no layout privado).
- Grupos de rota `(publico)`/`(privado)`, landing e demais telas: etapas 9 a 13.
- Componentes de dashboard (cards de métricas, gráfico recharts, atividades):
  etapa 13, em `apps/web/components/dashboard`.
- Tema escuro, ícones e fontes externas (fora do escopo e da referência).
- Storybook ou catálogo visual dos componentes (não previsto no plano).

## Critérios de aceite

- Existe `packages/ui` (`@projeto-web/ui`) com os scripts `build`, `lint`,
  `typecheck`, `test` e `dev`.
- `src/styles/tokens.css` contém **todos** os tokens de `design/tokens.md`, com
  os mesmos nomes e valores (conferido por comparação dos nomes entre os dois
  arquivos), e os componentes usam só tokens semânticos (nenhum `--color-gray-*`
  ou `--color-primary-<n>` nos `*.module.css`, nenhuma cor literal).
- Button, Spinner, Input, Label, FormField, Card, Avatar, Alert, Dropdown
  (com item, separador e cabeçalho), Table e Badge são exportados por
  `@projeto-web/ui`, junto de `getInitials` e `buttonClassName`.
- Cada componente tem teste de renderização com vitest cobrindo os itens
  listados em "Testes"; o comportamento de teclado do Dropdown segue a tabela
  de `componentes.md`.
- `apps/web` importa `@projeto-web/ui/styles.css` no layout e usa o `Card` na
  página placeholder; `next build` compila o pacote via `transpilePackages`.
- Da pasta `projeto-web/`, `npm run build`, `npm run lint`,
  `npm run typecheck` e `npm run test` terminam com código 0.
- `projeto-web/design/` não é alterado; nenhum pacote fora da lista do plano é
  adicionado; nenhum processo fica rodando.

## Decisões tomadas sem consulta

- Se `projeto-web/design/handoff/` existir quando a etapa for aplicada, ele
  manda sobre `tokens.md`/`componentes.md` (regra do plano); hoje não existe.
- Pacote consumido pelo código-fonte (`transpilePackages` do Next), sem etapa
  de compilação para `dist/`: é o padrão do projeto irmão (`projeto-exemplo`
  exporta `./src/*.tsx`) e evita copiar CSS Modules num build próprio. Por isso
  o `build` do pacote só checa os tipos.
- `react-library.json` é adicionado a `packages/tsconfig` em vez de repetir as
  opções no `ui`, seguindo a regra de não duplicar configs de TS.
- O lint do `ui` usa a config `base` do `eslint-config` (sem plugins novos de
  React), para não introduzir dependências fora da lista.
- Sem `@testing-library/jest-dom` e sem `@testing-library/user-event` (fora da
  lista do plano): as asserções usam `expect` puro e os eventos usam
  `fireEvent`. `vitest` (`^5.0.5`), `jsdom` (`^30.1.3`),
  `@testing-library/react` (`^16.3.3`), `@testing-library/dom` (`^10.4.1`),
  `@types/react`/`@types/react-dom` (`^19.3.0`), `react`/`react-dom`
  (`^19.3.1`, como devDependencies além de peers), `eslint` e `typescript`
  entram no `ui` nas mesmas versões já declaradas pelo `apps/web` na etapa 2.
- Instalação: o plano autoriza instalar os pacotes da lista, então a tarefa de
  verificação roda `npm install` em `projeto-web/`. Se o ambiente negar de novo
  (como na etapa 2), nada é contornado: a tarefa é registrada como inviável,
  com a causa, e build/lint/typecheck/test ficam para quem tiver permissão.
- O `vitest.config.mts` do `ui` replica o do web (JSX pelo `oxc`, sem
  `@vitejs/plugin-react`, que está fora da lista).
- A página placeholder usa `Card` com `as="h1"` para manter o heading nível 1
  que o teste da etapa 2 já verifica.
- O Button não tem prop polimórfica (`as`/`asChild`): links com aparência de
  botão usam `buttonClassName()`, o que funciona com `<a>` e com `next/link`
  sem acoplar o pacote ao Next.
- O FormField renderiza o próprio Input (em vez de receber `children`), para
  garantir os ids e `aria-*` da referência sem depender da tela.
- O Table recebe `aria-labelledby` da tela, porque o título pertence ao Card
  que o contém.
- Badge entra junto do Table, porque está especificado na seção 9 de
  `componentes.md`; os blocos de apoio da seção 10 ficam para as etapas das
  telas, que a referência autoriza.
- O "componente na página placeholder" é o `Card`, por ser o mais simples de
  aplicar sem antecipar telas; a página continua sendo placeholder.
- As classes de texto nomeadas são globais com o nome exato da referência
  (`heading-1`, `caption`…), como `tokens.md` determina, e não CSS Modules.
- Ponto de partida (lote 1): a estrutura da etapa 2 está presente
  (`apps/web`, `apps/api`, `tsconfig`, `eslint-config`, `shared`), mas sem
  `node_modules/` nem lockfile; os comandos verdes não podem ser confirmados
  agora e ficam para a tarefa 7.2. `design/handoff/` não existe.
- `tokens.css` é gerado das tabelas de `tokens.md` (mesma ordem e seções), e a
  conferência da tarefa 2.4 compara nomes **e** valores: 115 tokens, nenhum
  faltando, sobrando ou divergente.
- `base.css` também traz o `:focus-visible` global com `--focus-ring-width`,
  `--color-focus-ring` e `--focus-ring-offset` (regra geral de foco de
  `componentes.md`); com movimento reduzido só as **transições** são zeradas,
  porque o Spinner desacelera em vez de parar.
- A classe `overline` não usa `text-transform: uppercase`: a tabela 2.5 define
  só tamanho, peso, altura de linha e cor, e o Badge (que usa esse estilo) tem
  "texto com inicial maiúscula".
- O `display` é mobile first: `--font-size-3xl` por padrão e `--font-size-4xl`
  a partir de `768px` (`--breakpoint-md`, literal porque `@media` não aceita
  `var()`).
- Trilho do Spinner num `::before` com `opacity: 0.25` sobre `currentColor`
  (sem `color-mix` e sem cor literal); isolado, o wrapper `role="status"` usa
  `--color-primary`, decorativo herda a cor do pai.
- `vitest.config.mts` do `ui` acrescenta `css.modules.classNameStrategy:
  'non-scoped'` ao padrão do web, para os testes conferirem variantes e
  tamanhos pelo nome da classe (o web ainda não tem CSS Modules).
- Helper `classNames` em `src/utils/class-names.ts`, compartilhado pelos
  componentes (sem pacote `clsx`, fora da lista).
- O `package.json` do `ui` declara `sideEffects: ["**/*.css"]` para o bundler
  não descartar os imports de CSS.
- Lote 2: `npm install` continua pendente (tarefa 7.2), então os testes e o
  `tsc` dos componentes deste lote não puderam rodar nesta sessão; a
  conferência foi estática (tokens usados existem em `tokens.css`, nenhum
  token de escala nem cor literal nos `*.module.css`, toda classe
  referenciada existe no módulo).
- Button: o rótulo de carregamento é a prop `loadingLabel`; o rótulo padrão
  fica na mesma célula de grid com `visibility: hidden` e `aria-hidden`, para
  a largura não encolher. Com `loading`, as cores da variante são mantidas
  (só o desabilitado comum troca para o cinza) e o cursor vira `progress`.
- Input recebe `invalid` (booleano) em vez de `aria-invalid` direto; o
  somente leitura é estilizado por `[readonly]` e o hover não vale para o
  desabilitado. No erro, hover e foco mantêm a borda `--color-danger`.
- FormField: `aria-required="true"` é sempre aplicado (todos os campos das
  telas são obrigatórios, sem `required` nativo); `disabled` também deixa o
  rótulo e a ajuda em `--color-text-disabled`; `fieldClassName` estiliza o
  contêiner, já que `className` vai para o Input.
- Card: id do título por `useId`; cabeçalho e rodapé são `<div>` (um
  `<footer>` num card sem título fora de `<section>` viraria landmark
  `contentinfo`); breakpoints literais `768px`/`639.98px` porque `@media` não
  aceita `var()`.
- Avatar: tamanho padrão `md`; `getInitials` fica em
  `avatar/get-initials.ts` e conta caracteres por ponto de código.
- Alert: `variant` é obrigatória (a tela escolhe o tipo e, com ele, o
  `role`); a mensagem fica num `<div>` para aceitar mais de um parágrafo.
- Table: célula sem `render` mostra `String(row[key])` (vazio para
  `null`/`undefined`); chave de linha por `getRowKey`, padrão a posição; o
  cabeçalho também tem a borda inferior das células. Badge com variante
  padrão `neutral`.
- Dropdown (5.1): o painel fica sempre no DOM com `hidden` quando fechado,
  para o `aria-controls` apontar para um elemento existente; o gatilho usa
  `buttonClassName({ variant: 'ghost' })`. Nesta tarefa o clique no gatilho
  só alterna aberto/fechado e escolher um item executa `onSelect` e fecha
  (ação devolve o foco ao gatilho; link navega). Foco no primeiro/último
  item, setas, Home/End, Esc, Tab e clique fora ficam para a tarefa 5.2.
  Itens de link são `<a>` simples, sem acoplar o pacote ao `next/link`.
- Dropdown (5.2): `Enter` e `Espaço` no gatilho são tratados no `keydown`
  (com `preventDefault`) e alternam como o clique, para abrir já focando o
  primeiro item; o foco no item acontece num `useEffect` depois que o painel
  deixa de estar `hidden`. `Espaço` num item chama `click()` (links não o
  executam nativamente); `Enter` fica com o clique nativo. `Tab`/`Shift+Tab`
  devolvem o foco ao gatilho sem `preventDefault` e fecham, para a navegação
  nativa seguir a partir do Dropdown (um item escondido perderia a posição).
  Clique fora é detectado por `pointerdown` no `document`, só com o menu
  aberto, e fecha sem mover o foco. Hover do mouse não move o foco (a tabela
  não pede).
- Testes do Dropdown não clicam em itens de link (o jsdom não implementa
  navegação); o link é conferido por `tagName`/`href`.
- `src/index.ts` usa `export type` para os tipos de props e reexporta o
  Dropdown (`'use client'`) junto dos componentes de servidor; o Next respeita
  a diretiva no módulo do Dropdown.
- `apps/web` não ganha declaração própria de `*.module.css`: o `next-env.d.ts`
  (gerado pelo `next typegen` do script `typecheck`) já tipa os CSS Modules
  que vêm do `ui`.
- Lote 3: `npm install` foi negado de novo (o devkit passa
  `--disallowedTools Bash(npm install:*)`), então a tarefa 7.2 foi registrada
  como inviável. Build, lint, typecheck e test **não rodaram** nesta etapa; a
  conferência foi estática (sintaxe dos arquivos alterados via
  `transpileModule` do `typescript` de `cli/node_modules`, só leitura; tokens
  dos `*.module.css`; lista de dependências; `design/` sem alteração).
