# Landing page

## Por quê

O `apps/web` ainda serve em `/` a página placeholder da etapa 2/3
(`app/page.tsx` com um `Card` `as="h1"` "Projeto Web" e o texto
"Boilerplate em construção…"). O plano pede a primeira tela real da área
pública: a landing em `/`, dentro do grupo `app/(publico)`, fiel a
`projeto-web/design/telas/01-landing.md` (não existe `design/handoff/`, então
essa especificação é a fonte da verdade), com header (Entrar / Criar conta),
hero, seção de recursos e rodapé, usando os componentes do `packages/ui`.

O ponto de partida já oferece:

- em `@projeto-web/ui`: `Card` (`title`, `as`, `description`; com título vira
  `<section aria-labelledby>`), `Button` e `buttonClassName({ variant, size,
  block })` para links com aparência de botão (sem prop polimórfica, para não
  acoplar o pacote ao Next), os tokens em CSS variables (`--layout-*`,
  `--size-logo`, `--space-*`…) e os estilos de texto globais (`display` já
  responsivo 3xl → 4xl em 768 px, `heading-2`, `heading-3`, `body-lg`,
  `caption`, `visually-hidden`);
- no web: `app/layout.tsx` com `lang="pt-BR"`, `title` "Projeto Web" e o
  import de `@projeto-web/ui/styles.css`; vitest 5 com jsdom e
  testing-library; alias `@/*`;
- a etapa 8 (já arquivada) entregou `apps/web/lib/api` (cliente, `auth`,
  `users`, `session` e o `SessionProvider` client-side), sem tocar em
  `app/layout.tsx` nem criar `middleware.ts`. A landing **não** usa nada
  disso: a referência diz que a página é estática e igual com ou sem sessão.

O bloco de apoio **Logo** (componentes.md, 10.1) ainda não existe: a etapa 3
o deixou explicitamente para esta etapa.

## O que muda

### `packages/ui`: componente `Logo`

- `packages/ui/src/components/logo/Logo.tsx` + `Logo.module.css` +
  `Logo.test.tsx`, exportados no `src/index.ts` (`Logo`, `logoLinkClassName`,
  `LogoProps`, `LogoVariant`).
- `Logo` renderiza só a marca (sem link): monograma "PW" (`aria-hidden`,
  quadrado `--size-logo`, fundo `--color-primary`, `--radius-md`, texto
  `--color-text-on-primary` `--font-size-sm` bold) e o nome "Projeto Web"
  (`--font-size-lg` semibold, `--color-text`), separados por `--space-2`.
- Variantes: `full` (padrão, monograma + nome), `compact` (só monograma) e
  `responsive` (compact abaixo de 640 px e full a partir dele — o nome fica
  `visually-hidden` abaixo de `sm`, então o nome acessível é sempre
  "Projeto Web", como pede a acessibilidade da variante `compact`).
- `logoLinkClassName()` dá ao link que envolve o logo: `inline-flex`, sem
  sublinhado e foco com o contorno geral e `border-radius: var(--radius-md)`.
  Mesmo padrão do `buttonClassName`: a tela usa `next/link` sem acoplar o
  pacote ao Next.

### `apps/web`: rota `/` no grupo `(publico)`

```
apps/web/
├── app/
│   ├── page.tsx, page.test.tsx        # removidos (placeholder)
│   └── (publico)/
│       ├── page.tsx                   # landing (Server Component)
│       └── page.test.tsx
└── components/landing/
    ├── LandingHeader.tsx (+ .module.css)
    ├── LandingHero.tsx (+ .module.css)
    ├── LandingFeatures.tsx (+ .module.css)
    ├── LandingFooter.tsx (+ .module.css)
    └── Container.module.css           # contêiner centralizado
```

- **Contêiner**: largura máxima `--layout-max-width`, margem lateral
  `--layout-gutter-mobile` e, a partir de 768 px, `--layout-gutter-desktop`.
- **Header** (`<header>`, altura `--layout-topbar-height`, fundo
  `--color-surface`, borda inferior `--color-border`, não fixo): à esquerda
  `<Link href="/">` com `Logo variant="responsive"`; à direita
  `<nav aria-label="Conta">` com "Entrar" (`/login`, `ghost` `md`) e "Criar
  conta" (`/registro`, `primary` `md`), `gap: var(--space-2)`.
- **Hero** (`<section aria-labelledby="hero-titulo">`, fundo
  `--color-surface`, borda inferior): `<h1 class="display">`, subtítulo
  `body-lg` (`--space-4`), ações a `--space-8` com `gap: var(--space-3)`:
  "Criar conta" (`/registro`, `primary` `lg`) e "Entrar" (`/login`,
  `secondary` `lg`). Texto centralizado, largura máxima
  `--layout-form-max-width`; abaixo de 640 px as ações empilham em `block`
  (100%), "Criar conta" em cima. Padding vertical `--space-10` / `--space-16`
  a partir de 768 px.
- **Recursos** (`<section aria-labelledby="recursos-titulo">`, fundo
  `--color-bg`, mesmo padding): `<h2 class="heading-2">` e descrição `caption`
  centralizados; grade de 3 `Card` `default` com `title` (`as="h3"`) e
  `description`, 1 coluna abaixo de 768 px e 3 a partir dele,
  `gap: var(--space-6)`, mesma altura na linha.
- **Rodapé** (`<footer>`, fundo `--color-surface`, borda superior, padding
  vertical `--space-6`): "© {ano} Projeto Web. Todos os direitos
  reservados." em `caption`, com o ano corrente calculado na renderização;
  centralizado abaixo de 768 px e à esquerda a partir dele.
- `<main>` envolve hero e recursos; header e rodapé ficam fora dele.
- Textos exatamente os da tabela "Textos da interface" de `01-landing.md`.
- Ordem de foco: Logo → Entrar → Criar conta (header) → Criar conta → Entrar
  (hero); cards não focáveis.

### Testes

- `Logo.test.tsx` (vitest, `packages/ui`): monograma `aria-hidden`, nome
  visível na `full`, ausente na `compact`, classe de esconder em
  `responsive`, `logoLinkClassName()` com a classe do módulo.
- `app/(publico)/page.test.tsx`: landmarks (`banner`, `navigation` "Conta",
  `main`, `contentinfo`); hierarquia de títulos (um `h1`, um `h2`, três
  `h3`); links do header e do hero com nome e `href` corretos; link do logo
  para `/` com nome "Projeto Web"; textos dos três cards; rodapé com o ano
  fixado por `vi.setSystemTime`.

## O que fica de fora

- Login e registro (telas, formulários e redirecionamento de quem já está
  logado): fica para a etapa 10. O **Link de texto** (10.3) também fica para a
  etapa 10, que é a primeira tela a usá-lo.
- Cabeçalho de página (10.2), top bar e dropdown do usuário: etapa 11.
- `/login` e `/registro` continuam inexistentes nesta etapa; os links da
  landing já apontam para eles e passam a funcionar na etapa 10.
- Qualquer uso de `lib/api` ou da sessão na landing (a referência a define
  como estática e igual com ou sem sessão).
- `layout.tsx` próprio do grupo `(publico)`: o header é exclusivo da landing
  (login e registro têm layout de autenticação, etapa 10).
- Testes e2e de navegador, tema escuro, ícones e imagens: fora do escopo.

## Critérios de aceite

- `GET /` responde com a landing, servida por `app/(publico)/page.tsx`; não
  existe mais `app/page.tsx`.
- A página tem os quatro blocos da referência, com os textos, variantes e
  tamanhos de botão, landmarks, títulos e tokens descritos em
  `01-landing.md`, e as mudanças responsivas em 640 px e 768 px.
- O `Logo` existe no `packages/ui`, exportado no `index.ts`, com as variantes
  `full`, `compact` e `responsive`.
- A página é Server Component (sem `'use client'`), sem chamadas à api.
- Nenhuma dependência nova.
- Da pasta `projeto-web/`, `npm run build`, `npm run lint`,
  `npm run typecheck` e `npm run test` passam.

## Decisões tomadas sem consulta

- Proposta escrita antes da entrega da etapa 8 e revisada depois dela: a
  etapa 8 só acrescentou `apps/web/lib/api` (sem mudar `app/`, o
  `vitest.config.mts` ou o `layout.tsx`), então nada da proposta mudou.
- O `Logo` vai para o `packages/ui` (e não para `apps/web`): a referência
  aceita os dois lugares, e ele será reaproveitado pelas telas de
  autenticação (etapa 10) e pela top bar (etapa 11).
- O `Logo` não é link: segue o padrão do `buttonClassName` e expõe
  `logoLinkClassName()`, para o web usar `next/link` sem acoplar o pacote ao
  Next.
- A troca full → compact abaixo de `sm` é feita só com CSS (variante
  `responsive`, nome `visually-hidden`), sem JavaScript nem dois logos no
  DOM; o nome acessível fica "Projeto Web" nas duas faixas, equivalente ao
  `aria-label` pedido para a `compact`.
- As media queries usam os números literais 640 px e 768 px, como manda a
  seção 7 de `tokens.md` (CSS variables não funcionam em `@media`).
- Os blocos da landing ficam em `apps/web/components/landing/`, seguindo a
  convenção `apps/web/components/<área>` que o plano usa para o dashboard.
- O título do hero usa a classe global `display`, que já faz a troca
  3xl → 4xl em 768 px; o CSS da tela não repete essa regra.
- O placeholder (`app/page.tsx` e o seu teste) é removido: com o grupo
  `(publico)` dono de `/`, manter os dois seria conflito de rota.
- O ano do rodapé usa `new Date().getFullYear()` no Server Component; o teste
  fixa a data com `vi.useFakeTimers`/`vi.setSystemTime` para ser
  determinístico.
- Os links `/login` e `/registro` ficam apontando para rotas que só passam a
  existir na etapa 10; isso não quebra o `next build` (links não são
  verificados no build).
- Lote 1 da aplicação: o ambiente desta sessão não tem `node_modules` nem
  `package-lock.json` em `projeto-web/` (e a pasta do devkit não é um
  repositório git). Como as regras proíbem instalar dependências e mandam não
  contornar falhas de ambiente, o código do lote foi escrito sem rodar
  vitest, lint e typecheck; a verificação fica para quando as dependências
  estiverem instaladas.
- O esconder do nome na variante `responsive` repete as regras de
  `.visually-hidden` dentro do `@media` do `Logo.module.css` (classe
  `responsiveName`), porque uma classe global não pode ser aplicada só numa
  faixa de largura.
- As ações do hero não usam `block: true` do `buttonClassName` (que vale em
  todas as larguras): uma classe do módulo da tela aplica `display: flex` e
  `width: 100%` (as mesmas regras do `.block`) só abaixo de 640 px, com
  seletor composto (`.actions > .action`) para não depender da ordem do CSS
  do `packages/ui` no bundle.
- O contêiner usa `max-width: var(--layout-max-width)` incluindo as margens
  laterais (padding interno), leitura literal de `01-landing.md`.
- Lote 2: `app/(publico)/page.tsx` importa os blocos por caminho relativo
  (`../../components/landing/...`) e não pelo alias `@/*`: o
  `vitest.config.mts` do web não declara o alias e nenhum código existente o
  usa, então o import relativo funciona no Next e no vitest sem mexer na
  configuração.
- Lote 2: a "mesma altura na linha" dos cards vem do `align-items: stretch`
  padrão do CSS grid (o `Card` é o próprio item da grade), sem regra extra.
- Lote 2: o teste fixa só o `Date` (`vi.useFakeTimers({ toFake: ['Date'] })`)
  com um ano distante (2031), para provar que o ano vem do relógio e não de um
  valor fixo no código.
- Lote 2: como no lote 1, `npm run build|lint|typecheck|test` não rodou nesta
  sessão por falta de `node_modules` e de lockfile em `projeto-web/`.
