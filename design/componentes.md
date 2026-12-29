# Componentes base

Especificação dos componentes que a etapa 3 implementa em `packages/ui`
(React + CSS Modules) e dos blocos de apoio usados pelas telas. Todo valor
visual vem de `tokens.md`; quando um valor não tem token próprio, ele aparece
aqui como composição de tokens (ex.: `calc(var(--space-16) * 4)`) ou como
espessura de borda literal.

## Regras gerais

- **Bordas**: espessura de `1px` (`2px` só no Spinner). Espessura de borda não
  é token.
- **Foco**: todo elemento interativo mostra, em `:focus-visible`,
  `outline: var(--focus-ring-width) solid var(--color-focus-ring)` com
  `outline-offset: var(--focus-ring-offset)`. Nunca remover o contorno sem
  substituí-lo.
- **Transições**: cor de fundo, cor de borda e cor de texto mudam em
  `--duration-fast` com `--ease-standard`. Com `prefers-reduced-motion: reduce`
  as transições ficam instantâneas (ver `tokens.md`, seção 10).
- **Família**: todos os componentes usam `--font-sans`.
- **Texto só para leitores de tela**: a classe utilitária `visually-hidden` de
  `packages/ui` esconde o texto visualmente e o mantém na árvore de
  acessibilidade. Ela é citada abaixo onde for necessária.
- **Desabilitado**: usa `--color-text-disabled` para texto e borda e
  `--color-surface-muted` como fundo; o par é isento de contraste (WCAG 1.4.3).
  O cursor vira `not-allowed`.
- Os componentes não definem margens externas: o espaço entre eles é dado
  pela tela que os compõe.

---

## 1. Button

Ação do usuário. Também é usado com aparência de botão em links de navegação
(ex.: "Criar conta" no header da landing), renderizando `<a>` com as mesmas
classes.

### Anatomia

```
┌──────────────────────────────┐
│ [spinner] Rótulo do botão    │
└──────────────────────────────┘
```

- **Contêiner**: `inline-flex`, centralizado, `gap: var(--space-2)`,
  `border-radius: var(--radius-md)`, borda de `1px` (transparente nas
  variantes sem borda, para todas terem a mesma altura).
- **Spinner** (opcional): aparece só no estado carregando, antes do rótulo.
- **Rótulo**: `--font-weight-medium`, `--line-height-tight`, sem quebra de
  linha (`white-space: nowrap`).
- Propriedade `block`: ocupa 100% da largura do contêiner (usado nos
  formulários de autenticação e nos CTAs do hero no mobile).

### Variantes

| Variante | Fundo | Texto | Borda | Hover / pressionado |
| --- | --- | --- | --- | --- |
| `primary` | `--color-primary` | `--color-text-on-primary` | transparente | fundo `--color-primary-hover` |
| `secondary` | `--color-surface` | `--color-text` | `--color-border-strong` | fundo `--color-surface-muted` |
| `ghost` | transparente | `--color-text` | transparente | fundo `--color-surface-muted` |
| `danger` | `--color-danger` | `--color-text-on-primary` | transparente | fundo `--color-danger-hover` |

Uma tela tem no máximo um botão `primary` por formulário ou bloco de ação.

### Tamanhos

| Tamanho | Altura | Padding horizontal | Fonte |
| --- | --- | --- | --- |
| `sm` | `--control-height-sm` | `--space-3` | `--font-size-sm` |
| `md` (padrão) | `--control-height-md` | `--space-4` | `--font-size-sm` |
| `lg` | `--control-height-lg` | `--space-6` | `--font-size-md` |

Abaixo de `md`, botões `sm` não são usados como alvo de toque principal
(alvo mínimo `--control-height-md`, ver `tokens.md`, seção 8).

### Estados

| Estado | Aparência e comportamento |
| --- | --- |
| Padrão | Cores da variante |
| Hover | Fundo da coluna "Hover / pressionado" |
| Pressionado (`:active`) | Igual ao hover |
| Foco | Contorno de foco das regras gerais |
| Desabilitado | Fundo `--color-surface-muted`, texto `--color-text-disabled`, borda `--color-border` (todas as variantes); atributo `disabled` |
| Carregando | Mantém as cores da variante; Spinner `sm` em `currentColor` antes do rótulo; o rótulo pode trocar pelo texto de carregamento definido pela tela (ex.: "Entrando…"); a largura mínima é a do estado padrão, para o botão não encolher; atributos `disabled` e `aria-busy="true"`; cliques ignorados |

### Tokens usados

`--color-primary`, `--color-primary-hover`, `--color-text-on-primary`,
`--color-surface`, `--color-surface-muted`, `--color-text`,
`--color-border-strong`, `--color-border`, `--color-text-disabled`,
`--color-danger`, `--color-danger-hover`, `--color-focus-ring`,
`--focus-ring-width`, `--focus-ring-offset`, `--radius-md`, `--space-2`,
`--space-3`, `--space-4`, `--space-6`, `--control-height-sm`,
`--control-height-md`, `--control-height-lg`, `--font-size-sm`,
`--font-size-md`, `--font-weight-medium`, `--line-height-tight`,
`--duration-fast`, `--ease-standard`.

### Acessibilidade

- `<button>` nativo com `type` explícito (`submit` só no botão que envia o
  formulário; `button` nos demais).
- Quando navega para outra rota, é um link (`<a>`) com aparência de botão,
  nunca um `<button>` com `onClick` de navegação.
- O Spinner interno é `aria-hidden="true"`; o estado é comunicado por
  `aria-busy="true"` e pelo texto do rótulo.
- Botão só com ícone não é usado nesta referência; se surgir, exige
  `aria-label`.

---

## 2. Spinner

Indicador de carregamento indeterminado.

### Anatomia

Círculo com borda de `2px`: o trilho em `currentColor` com opacidade `0.25` e
um arco (borda superior) em `currentColor` com opacidade total, girando
continuamente. `border-radius: var(--radius-full)`.

### Tamanhos

| Tamanho | Lado |
| --- | --- |
| `sm` | `--size-icon-sm` |
| `md` (padrão) | `--size-icon-md` |

### Cor

Herda `currentColor`: dentro do Button segue o texto da variante; isolado,
usa `--color-primary`.

### Movimento

Uma volta em `--duration-spin`, `linear`, infinita. Com
`prefers-reduced-motion: reduce` a volta dura `--duration-spin` × 2 (a rotação
não é removida, ver `tokens.md`, seção 10).

### Tokens usados

`--radius-full`, `--size-icon-sm`, `--size-icon-md`, `--color-primary`,
`--duration-spin`.

### Acessibilidade

- Dentro de outro componente (Button): `aria-hidden="true"`.
- Isolado: `role="status"` com texto `visually-hidden` "Carregando…" (ou o
  texto passado pela tela).

---

## 3. Input

Campo de texto de uma linha. Usado com `type="email"` e `type="password"` nas
telas desta referência.

### Anatomia

```
┌──────────────────────────────────────┐
│ placeholder ou valor                 │
└──────────────────────────────────────┘
```

- Altura `--control-height-md`, largura 100% do FormField.
- Padding horizontal `--space-4`.
- Fonte `--font-size-md` (nunca menor, evita zoom no iOS),
  `--font-weight-regular`, `--line-height-normal`, cor `--color-text`.
- Fundo `--color-surface`, borda `1px` `--color-border-strong`,
  `border-radius: var(--radius-md)`.
- Placeholder em `--color-text-subtle` (só sobre `--color-surface`, ver
  `tokens.md`, seção 12). O placeholder é exemplo, nunca substitui o rótulo.
- Sem botão de mostrar/ocultar senha e sem ícones internos.

### Estados

| Estado | Aparência e comportamento |
| --- | --- |
| Padrão | Como na anatomia |
| Hover | Borda `--color-text-muted` |
| Foco | Borda `--color-focus-ring` e contorno de foco das regras gerais |
| Erro | Borda `--color-danger`; no foco, borda e contorno em `--color-danger`; atributo `aria-invalid="true"` |
| Desabilitado | Fundo `--color-surface-muted`, texto e borda `--color-text-disabled`; atributo `disabled` |
| Somente leitura | Fundo `--color-surface-muted`, texto `--color-text`; atributo `readOnly` |

### Tokens usados

`--control-height-md`, `--space-4`, `--font-size-md`,
`--font-weight-regular`, `--line-height-normal`, `--color-text`,
`--color-surface`, `--color-border-strong`, `--radius-md`,
`--color-text-subtle`, `--color-text-muted`, `--color-focus-ring`,
`--focus-ring-width`, `--focus-ring-offset`, `--color-danger`,
`--color-surface-muted`, `--color-text-disabled`, `--duration-fast`,
`--ease-standard`.

### Acessibilidade

- Sempre associado a um `<label>` pelo FormField (`for`/`id`).
- `autocomplete` adequado ao campo (definido em cada tela).
- `aria-invalid="true"` só quando há erro visível.
- `aria-describedby` aponta para a ajuda ou o erro visível (ver FormField).

---

## 4. Label e FormField

`Label` é o rótulo do campo. `FormField` agrupa rótulo, Input, texto de ajuda
e mensagem de erro, e cuida dos ids e atributos `aria-*`.

### Anatomia

```
Rótulo
┌──────────────────────────────────────┐
│                                      │
└──────────────────────────────────────┘
Texto de ajuda  ─ ou ─  Mensagem de erro
```

- **Label**: estilo `label` (`--font-size-sm`, `--font-weight-medium`,
  `--line-height-normal`, `--color-text`).
- **Input**: ver seção 3.
- **Ajuda** (opcional): estilo `caption` (`--font-size-sm`,
  `--color-text-muted`).
- **Erro**: `--font-size-sm`, `--font-weight-medium`, `--color-danger`.
- Espaço vertical: `--space-2` entre rótulo e Input e entre Input e
  ajuda/erro.
- Entre dois FormFields consecutivos: `--space-4` (definido pela tela).

### Comportamento

- Quando há erro, a mensagem de erro **substitui** o texto de ajuda no mesmo
  lugar; ao corrigir o campo, a ajuda volta.
- Todos os campos das telas são obrigatórios: não há asterisco nem a palavra
  "(opcional)". O campo recebe `aria-required="true"`; a validação é feita
  pela tela (formulários com `noValidate`), não pelo balão nativo do
  navegador.
- Desabilitado: rótulo e ajuda em `--color-text-disabled`, Input desabilitado.

### Ids e atributos

Dado o id do campo `{id}`:

| Elemento | Id | Atributos |
| --- | --- | --- |
| `<label>` | — | `for="{id}"` |
| `<input>` | `{id}` | `aria-describedby` = `{id}-help` sem erro, `{id}-error` com erro (omitido se nenhum dos dois existir); `aria-invalid="true"` com erro; `aria-required="true"` |
| Ajuda | `{id}-help` | — |
| Erro | `{id}-error` | — (sem `role="alert"`; o anúncio e o foco são tratados pela tela no envio) |

### Tokens usados

`--font-size-sm`, `--font-weight-medium`, `--line-height-normal`,
`--color-text`, `--color-text-muted`, `--color-danger`,
`--color-text-disabled`, `--space-2`, `--space-4`.

---

## 5. Card

Superfície que agrupa conteúdo relacionado: recursos da landing, formulários
de autenticação e de perfil, métricas, gráfico, tabela e atividades.

### Anatomia

```
┌────────────────────────────────────────────┐
│ Título do card                              │
│ Descrição opcional                          │
│                                             │
│ Corpo                                       │
│                                             │
├────────────────────────────────────────────┤
│                              [Ação] [Ação]  │
└────────────────────────────────────────────┘
```

- **Contêiner**: fundo `--color-surface`, borda `1px` `--color-border`,
  `border-radius: var(--radius-lg)`.
- **Cabeçalho** (opcional): título no estilo `heading-3` e descrição no
  estilo `caption`, com `--space-1` entre eles; `--space-4` até o corpo.
- **Corpo**: conteúdo livre.
- **Rodapé** (opcional): `margin-top: var(--space-6)`,
  `padding-top: var(--space-4)`, borda superior `1px` `--color-border`;
  ações alinhadas à direita com `gap: var(--space-3)`. Abaixo de `sm`, as
  ações ocupam 100% da largura e empilham.

### Variantes

| Variante | Padding (a partir de `md`) | Padding (abaixo de `md`) | Sombra | Uso |
| --- | --- | --- | --- | --- |
| `default` | `--space-6` | `--space-5` | `--shadow-sm` | Recursos, perfil, dashboard |
| `raised` | `--space-8` | `--space-6` | `--shadow-md` | Card de login e registro |

O Card não é interativo: não tem hover nem foco próprios.

### Tokens usados

`--color-surface`, `--color-border`, `--radius-lg`, `--space-1`, `--space-3`,
`--space-4`, `--space-5`, `--space-6`, `--space-8`, `--shadow-sm`,
`--shadow-md`, mais os tokens dos estilos `heading-3` e `caption`
(`--font-size-lg`, `--font-size-sm`, `--font-weight-semibold`,
`--font-weight-regular`, `--line-height-tight`, `--line-height-normal`,
`--color-text`, `--color-text-muted`).

### Acessibilidade

- O título é um heading cujo nível é escolhido pela tela (propriedade `as`,
  padrão `h2`); a aparência é sempre `heading-3`.
- Card com título renderiza `<section aria-labelledby="{id do título}">`;
  sem título, `<div>`.

---

## 6. Avatar

Representação do usuário pelas **iniciais do e-mail**. Sem imagem e sem
upload.

### Anatomia

Círculo (`--radius-full`) com fundo `--color-primary-soft` e as iniciais em
`--color-primary-soft-text`, `--font-weight-semibold`, centralizadas,
`--line-height-tight`.

### Tamanhos

| Tamanho | Lado | Fonte | Uso |
| --- | --- | --- | --- |
| `sm` | `--size-avatar-sm` | `--font-size-sm` | Gatilho do menu do usuário na top bar |
| `md` | `--size-avatar-md` | `--font-size-md` | Cabeçalho do menu do usuário, lista de atividades |

### Regra das iniciais

1. Pegar a parte do e-mail antes do `@`.
2. Separar por `.`, `_`, `-` ou `+` e descartar partes vazias.
3. Com duas partes ou mais: primeira letra das duas primeiras partes.
   Com uma parte: as duas primeiras letras dela (ou uma, se só houver uma).
4. Manter só letras e dígitos e converter para maiúsculas.
5. Resultado vazio: `?`.

| E-mail | Iniciais |
| --- | --- |
| `maria.silva@exemplo.com` | `MS` |
| `joao@exemplo.com` | `JO` |
| `ana_paula-souza@exemplo.com` | `AP` |
| `x@exemplo.com` | `X` |

### Tokens usados

`--radius-full`, `--color-primary-soft`, `--color-primary-soft-text`,
`--font-weight-semibold`, `--line-height-tight`, `--size-avatar-sm`,
`--size-avatar-md`, `--font-size-sm`, `--font-size-md`.

### Acessibilidade

O Avatar é sempre decorativo (`aria-hidden="true"`): o e-mail aparece em
texto ao lado ou o elemento pai (ex.: gatilho do menu) tem `aria-label`.
Contraste das iniciais: 7,07:1 (`tokens.md`, seção 12.1).

---

## 7. Alert

Mensagem de retorno dentro do fluxo da página (erro da api, sucesso ao
salvar).

### Anatomia

```
┌──────────────────────────────────────────────┐
│ Título opcional                               │
│ Mensagem em uma ou mais linhas.               │
└──────────────────────────────────────────────┘
```

- Largura 100% do contêiner, `border-radius: var(--radius-md)`, borda `1px`.
- Padding `--space-3` vertical e `--space-4` horizontal.
- **Título** (opcional): `--font-size-sm`, `--font-weight-semibold`.
- **Mensagem**: `--font-size-sm`, `--font-weight-regular`,
  `--line-height-normal`; `--space-1` abaixo do título.
- Sem ícone: o próprio texto comunica o tipo, a cor não é o único indicador.
- Sem botão de fechar: a tela remove o Alert quando o usuário envia o
  formulário de novo ou edita os campos.

### Variantes

| Variante | Fundo | Borda | Texto (título e mensagem) | `role` |
| --- | --- | --- | --- | --- |
| `success` | `--color-success-soft` | `--color-success-border` | `--color-success` | `status` |
| `error` | `--color-danger-soft` | `--color-danger-border` | `--color-danger` | `alert` |
| `warning` | `--color-warning-soft` | `--color-warning-border` | `--color-warning` | `alert` |
| `info` | `--color-info-soft` | `--color-info-border` | `--color-info` | `status` |

Contraste do texto sobre o fundo suave: 4,79:1 a 5,91:1 (`tokens.md`,
seção 12.1).

### Movimento

Ao aparecer: opacidade de 0 a 1 em `--duration-normal` com `--ease-out`
(instantâneo com movimento reduzido).

### Tokens usados

`--radius-md`, `--space-1`, `--space-3`, `--space-4`, `--font-size-sm`,
`--font-weight-semibold`, `--font-weight-regular`, `--line-height-normal`,
`--color-success`, `--color-success-soft`, `--color-success-border`,
`--color-danger`, `--color-danger-soft`, `--color-danger-border`,
`--color-warning`, `--color-warning-soft`, `--color-warning-border`,
`--color-info`, `--color-info-soft`, `--color-info-border`,
`--duration-normal`, `--ease-out`.

### Acessibilidade

- `role="alert"` (anúncio imediato) para `error` e `warning`;
  `role="status"` (anúncio educado) para `success` e `info`.
- A tela insere o Alert no DOM no momento em que a mensagem surge, para o
  leitor de tela anunciá-la. O foco não é movido para o Alert.

---

## 8. Dropdown / Menu

Menu de ações aberto por um gatilho. Usado no menu do usuário da top bar.

### Anatomia

```
                     [ gatilho ▾ ]
          ┌───────────────────────────┐
          │ (cabeçalho opcional)      │
          ├───────────────────────────┤
          │ Item                      │
          │ Item                      │
          ├───────────────────────────┤
          │ Item de perigo            │
          └───────────────────────────┘
```

- **Gatilho**: `<button>` com aparência `ghost` (Button, seção 1), altura
  `--control-height-md`, conteúdo livre (na top bar: Avatar `sm`). O
  indicador "▾" é um caractere de texto com `aria-hidden="true"`, em
  `--color-text-muted`.
- **Painel**: fundo `--color-surface`, borda `1px` `--color-border`,
  `border-radius: var(--radius-md)`, sombra `--shadow-lg`, padding
  `--space-1`, largura mínima `calc(var(--space-16) * 4)` (256 px), largura
  máxima `calc(100vw - 2 * var(--layout-gutter-mobile))`.
  Posição: `--space-2` abaixo do gatilho, alinhado pela borda direita do
  gatilho, `z-index: var(--z-dropdown)`.
- **Cabeçalho** (opcional, não interativo): padding `--space-3`, conteúdo
  livre definido pela tela (no menu do usuário: Avatar `md` e e-mail).
  Texto longo é truncado com reticências (`text-overflow: ellipsis`).
- **Item**: altura mínima `--control-height-md`, padding horizontal
  `--space-3`, `--font-size-sm`, `--font-weight-medium`, cor `--color-text`,
  `border-radius: var(--radius-sm)`, alinhado à esquerda. Pode ser link (`<a>`)
  ou ação (`<button>`).
- **Item de perigo**: texto `--color-danger` (usado em "Sair").
- **Separador**: linha de `1px` `--color-border` com margem vertical
  `--space-1`.

### Estados

| Elemento | Estado | Aparência |
| --- | --- | --- |
| Gatilho | Hover | Fundo `--color-surface-muted` |
| Gatilho | Aberto | Fundo `--color-surface-muted` enquanto o menu estiver aberto |
| Gatilho | Foco | Contorno de foco das regras gerais |
| Item | Hover ou foco | Fundo `--color-surface-muted`; o foco por teclado também mostra o contorno de foco com `outline-offset: calc(var(--focus-ring-width) * -1)` (contorno interno, para não sair do painel) |
| Item de perigo | Hover ou foco | Fundo `--color-danger-soft`, texto `--color-danger` |

### Movimento

Ao abrir: opacidade de 0 a 1 e deslocamento vertical de `--space-1` até 0, em
`--duration-normal` com `--ease-out`. Fecha sem animação. Com movimento
reduzido, abre sem animação.

### Comportamento e teclado

| Ação | Resultado |
| --- | --- |
| Clique, `Enter` ou `Espaço` no gatilho | Abre e foca o primeiro item (clique com o menu aberto fecha) |
| `↓` no gatilho | Abre e foca o primeiro item |
| `↑` no gatilho | Abre e foca o último item |
| `↓` / `↑` no menu | Foca o próximo / anterior item, com volta ao início / fim |
| `Home` / `End` | Foca o primeiro / último item |
| `Enter` ou `Espaço` no item | Executa o item e fecha o menu |
| `Esc` | Fecha e devolve o foco ao gatilho |
| `Tab` / `Shift+Tab` | Fecha e segue a ordem natural de foco da página |
| Clique fora do painel | Fecha sem mover o foco |

O cabeçalho e os separadores não recebem foco.

### Tokens usados

`--control-height-md`, `--color-text-muted`, `--color-surface`,
`--color-border`, `--radius-md`, `--radius-sm`, `--shadow-lg`, `--space-1`,
`--space-2`, `--space-3`, `--space-16`, `--layout-gutter-mobile`,
`--z-dropdown`, `--font-size-sm`, `--font-weight-medium`, `--color-text`,
`--color-danger`, `--color-danger-soft`, `--color-surface-muted`,
`--color-focus-ring`, `--focus-ring-width`, `--focus-ring-offset`,
`--duration-normal`, `--ease-out`, `--duration-fast`, `--ease-standard`.

### Acessibilidade

- Gatilho: `aria-haspopup="menu"`, `aria-expanded` (`true`/`false`),
  `aria-controls` com o id do painel e `aria-label` quando não houver texto
  visível (definido pela tela).
- Painel: `role="menu"` e `aria-labelledby` apontando para o gatilho.
- Itens: `role="menuitem"` e `tabindex="-1"`; o foco é movido por script
  (tabindex móvel).
- Separador: `role="separator"`. Cabeçalho: `role="presentation"` com o
  conteúdo legível fora dos itens.

---

## 9. Table

Tabela de dados somente leitura, dentro de um Card.

### Anatomia

```
┌──────────────────────────────────────────────────────────┐
│ COLUNA A          COLUNA B            STATUS     VALOR    │  ← cabeçalho
├──────────────────────────────────────────────────────────┤
│ Valor             Valor secundário    [Ativo]     1.234   │
├──────────────────────────────────────────────────────────┤
│ Valor             Valor secundário    [Pendente]    567   │
└──────────────────────────────────────────────────────────┘
```

- **Contêiner de rolagem**: envolve a tabela com `overflow-x: auto`; a
  tabela ocupa 100% da largura, `border-collapse: collapse`.
- **Cabeçalho** (`<thead>`): fundo `--color-surface-muted`, texto
  `--color-text-muted`, `--font-size-sm`, `--font-weight-semibold`,
  `--line-height-normal`, alinhado à esquerda, sem quebra de linha.
- **Células**: padding `--space-3`; estilo `body-sm` (`--font-size-sm`,
  `--color-text`); borda inferior `1px` `--color-border`; a última linha não
  tem borda inferior.
- **Coluna secundária** (ex.: data): texto `--color-text-muted`.
- **Coluna numérica**: alinhada à direita, com
  `font-variant-numeric: tabular-nums`, no cabeçalho e nas células.
- **Hover de linha**: fundo `--color-surface-muted` (apenas visual; as linhas
  não são clicáveis).

### Badge de status

Rótulo curto dentro de uma célula.

- `inline-flex`, padding `--space-1` vertical e `--space-2` horizontal,
  `border-radius: var(--radius-sm)`, `--font-size-xs`,
  `--font-weight-medium`, `--line-height-normal`. Texto com inicial maiúscula
  (sem caixa alta).

| Variante | Fundo | Texto | Contraste |
| --- | --- | --- | --- |
| `success` | `--color-success-soft` | `--color-success` | 4,79:1 |
| `warning` | `--color-warning-soft` | `--color-warning` | 4,84:1 |
| `danger` | `--color-danger-soft` | `--color-danger` | 5,91:1 |
| `info` | `--color-info-soft` | `--color-info` | 5,57:1 |
| `neutral` | `--color-surface-muted` | `--color-text-muted` | 6,92:1 |

### Estado vazio

Sem linhas, o `<tbody>` mostra uma única linha com uma célula que ocupa todas
as colunas (`colspan`), texto centralizado, padding `--space-8`, estilo
`caption` (`--font-size-sm`, `--color-text-muted`). Texto padrão: "Nenhum
registro encontrado." (a tela pode trocar). O cabeçalho continua visível.

### Responsivo

A tabela não muda de layout: abaixo de `md`, as colunas mantêm a largura do
conteúdo e o contêiner rola na horizontal.

### Tokens usados

`--color-surface-muted`, `--color-text-muted`, `--color-text`,
`--color-border`, `--font-size-sm`, `--font-size-xs`,
`--font-weight-semibold`, `--font-weight-medium`, `--line-height-normal`,
`--space-1`, `--space-2`, `--space-3`, `--space-8`, `--radius-sm`,
`--color-success`, `--color-success-soft`, `--color-warning`,
`--color-warning-soft`, `--color-danger`, `--color-danger-soft`,
`--color-info`, `--color-info-soft`, `--color-focus-ring`,
`--focus-ring-width`, `--focus-ring-offset`.

### Acessibilidade

- `<table>` nativa com `<thead>`, `<tbody>` e `<th scope="col">`.
- Nome acessível por `aria-labelledby` apontando para o título do Card que a
  contém.
- O contêiner de rolagem tem `role="region"`, `tabindex="0"` (para rolar
  pelo teclado) e o mesmo `aria-labelledby`; mostra o contorno de foco das
  regras gerais.
- O status é texto; a cor do badge não é o único indicador.

---

## 10. Blocos de apoio das telas

Blocos de composição usados pelas telas. A etapa 3 os implementa em
`packages/ui` junto dos componentes base, ou as etapas das telas os criam em
`apps/web`, desde que sigam esta especificação.

### 10.1 Logo (monograma + nome)

Marca provisória "Projeto Web", desenhada com texto e CSS (sem arquivo de
imagem).

```
┌────┐
│ PW │  Projeto Web
└────┘
```

- **Monograma**: quadrado de lado `--size-logo`, fundo `--color-primary`,
  `border-radius: var(--radius-md)`, texto "PW" centralizado em
  `--color-text-on-primary`, `--font-size-sm`, `--font-weight-bold`,
  `--line-height-tight`. Contraste 6,29:1.
- **Nome**: "Projeto Web", `--font-size-lg`, `--font-weight-semibold`,
  `--line-height-tight`, `--color-text`.
- Espaço entre monograma e nome: `--space-2`.

| Variante | Conteúdo | Uso |
| --- | --- | --- |
| `full` (padrão) | Monograma + nome | Header da landing, telas de autenticação, top bar a partir de `sm` |
| `compact` | Só o monograma | Top bar abaixo de `sm` |

**Link**: o logo é sempre um link (destino definido pela tela). Sem
sublinhado; foco com o contorno das regras gerais e
`border-radius: var(--radius-md)`.

**Acessibilidade**: o monograma é `aria-hidden="true"`. Na variante `full`, o
nome visível é o texto do link; na `compact`, o link tem
`aria-label="Projeto Web"`.

Tokens: `--size-logo`, `--color-primary`, `--radius-md`,
`--color-text-on-primary`, `--font-size-sm`, `--font-size-lg`,
`--font-weight-bold`, `--font-weight-semibold`, `--line-height-tight`,
`--color-text`, `--space-2`, `--color-focus-ring`, `--focus-ring-width`,
`--focus-ring-offset`.

### 10.2 Cabeçalho de página

Topo das páginas privadas (Dashboard, Perfil).

```
Título da página                                   [Ação opcional]
Descrição curta da página.
```

- **Título**: `<h1>` no estilo `heading-1` (`--font-size-2xl`,
  `--font-weight-bold`, `--line-height-tight`, `--color-text`).
- **Descrição** (opcional): `<p>`, `--font-size-md`,
  `--line-height-normal`, `--color-text-muted`; `--space-2` abaixo do título.
- **Ações** (opcional): alinhadas à direita, `gap: var(--space-3)`.
- Layout: título e descrição à esquerda, ações à direita, alinhadas pelo
  topo. Abaixo de `md`, as ações descem para baixo da descrição
  (`--space-4` de distância) e ficam alinhadas à esquerda.
- Espaço até o conteúdo: `--space-8` a partir de `md`, `--space-6` abaixo.

**Acessibilidade**: é o único `<h1>` da página.

Tokens: `--font-size-2xl`, `--font-weight-bold`, `--line-height-tight`,
`--color-text`, `--font-size-md`, `--line-height-normal`,
`--color-text-muted`, `--space-2`, `--space-3`, `--space-4`, `--space-6`,
`--space-8`.

### 10.3 Link de texto

Links dentro de frases (ex.: "Não tem uma conta? Criar conta").

- Cor `--color-primary`, `--font-weight-medium`, sublinhado sempre visível
  (`text-underline-offset: var(--space-1)`); o tamanho é herdado do texto em
  volta.
- Hover: cor `--color-primary-hover`.
- Foco: contorno das regras gerais com `border-radius: var(--radius-sm)`.

Contraste: 6,29:1 sobre `--color-surface` e 6,01:1 sobre `--color-bg`.

Tokens: `--color-primary`, `--color-primary-hover`, `--font-weight-medium`,
`--space-1`, `--radius-sm`, `--color-focus-ring`, `--focus-ring-width`,
`--focus-ring-offset`.
