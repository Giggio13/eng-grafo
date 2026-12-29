# Design system e telas de referência

## Por quê

O plano exige fidelidade ao design em todas as telas (etapas 3, 9 a 13), mas o
loop roda sem pessoas e não consegue operar o Claude Design. Hoje não existe
`projeto-web/` nem bundle de handoff em `projeto-web/design/handoff/`. Sem uma
referência visual escrita, cada etapa seguinte inventaria cores, espaçamentos e
textos por conta própria, e o resultado ficaria inconsistente.

Esta etapa cria `projeto-web/design/`, a referência visual única: tokens do
design system, especificação dos componentes base e especificação de cada tela.
As etapas seguintes seguem essa referência à risca.

## O que muda

Cria somente arquivos markdown em `projeto-web/design/`:

```
projeto-web/design/
├── README.md            # propósito, regra de fidelidade, precedência do handoff, índice
├── tokens.md            # cores, tipografia, espaçamento, raios, sombras, breakpoints, z-index, movimento
├── componentes.md       # componentes base: anatomia, variantes, tamanhos, estados, tokens usados
└── telas/
    ├── 01-landing.md
    ├── 02-login.md
    ├── 03-registro.md
    ├── 04-layout-privado.md   # top bar + dropdown do usuário
    ├── 05-perfil.md
    └── 06-dashboard.md        # cards de métricas, gráfico, tabela, atividades
```

### Regra do handoff

- Se `projeto-web/design/handoff/` existir no momento da aplicação, ele é a
  fonte da verdade: `tokens.md` e as telas são **extraídos** dele (valores,
  inventário e textos), e o `README.md` indica a origem.
- Se não existir (situação atual), os arquivos acima definem um design system
  neutro e simples, descrito nas decisões abaixo.
- Em ambos os casos o `README.md` documenta que um bundle colocado depois em
  `design/handoff/` manda sobre esta referência.

### Conteúdo mínimo de cada arquivo

- **`tokens.md`**: tabela por categoria com o **nome exato da CSS variable**
  (`--color-*`, `--font-*`, `--space-*`, `--radius-*`, `--shadow-*`, etc.), o
  valor e o uso. É de onde a etapa 3 copia as variáveis para o `packages/ui`.
  Inclui a paleta do gráfico e a tabela de pares texto/fundo com a razão de
  contraste.
- **`componentes.md`**: Button, Input, Label/FormField, Card, Avatar,
  Dropdown/Menu, Alert, Spinner e Table (a mesma lista da etapa 3), cada um com
  anatomia, variantes, tamanhos, estados (padrão, hover, foco, desabilitado,
  carregando, erro quando couber), tokens usados e requisitos de acessibilidade.
  Inclui também os blocos usados só pelas telas (logo, cabeçalho de página).
- **Cada tela em `telas/`**: rota e grupo (`(publico)`/`(privado)`), objetivo,
  wireframe ASCII do desktop e do mobile, estrutura em blocos na ordem visual,
  componentes e tokens de cada bloco, **todos os textos da interface em
  português** (títulos, rótulos, placeholders, botões, mensagens de erro e
  sucesso), estados (carregando, erro, vazio, sucesso), comportamento
  responsivo e notas de acessibilidade (ordem de foco, landmarks, `aria-*`).

## O que fica de fora

- Qualquer código: nada de `package.json`, CSS, componentes ou apps. O scaffold
  do monorepo fica para a etapa 2; as CSS variables e os componentes React do
  `packages/ui`, para a etapa 3.
- Implementação das telas: landing fica para a etapa 9, login e registro para a
  10, layout privado para a 11, perfil para a 12 e dashboard para a 13.
- Contratos de API, schemas zod e regras de validação de servidor (etapas 5 a 8).
  A referência só fixa os **textos** das mensagens e a regra visível ao usuário.
- Operar o Claude Design ou gerar o bundle de handoff (fora do escopo do plano).
- Tema escuro, internacionalização, avatar com upload, recuperação de senha e
  login social (fora do escopo do plano). As telas não exibem links para essas
  funções.
- Imagens, ícones em arquivo ou fontes externas.

## Decisões de design

Valores-base do design system neutro (a lista completa fica em `tokens.md`):

- **Cores**: neutros na escala cinza-ardósia (`--color-gray-50` … `--color-gray-900`,
  de `#F8FAFC` a `#0F172A`); cor primária índigo (`--color-primary-600: #4F46E5`,
  hover `#4338CA`, fundo suave `#EEF2FF`); semânticas `success #15803D`,
  `warning #B45309`, `danger #B91C1C`, `info #0369A1`, cada uma com fundo suave
  para o Alert. Tokens semânticos de superfície (`--color-bg`, `--color-surface`,
  `--color-border`, `--color-text`, `--color-text-muted`, `--color-focus-ring`)
  apontam para a escala, e os componentes usam só os semânticos.
- **Contraste**: todo par texto/fundo usado nas telas atinge WCAG AA (≥ 4,5:1
  para texto normal; ≥ 3:1 para texto grande e bordas de foco).
- **Tipografia**: pilha de fontes do sistema (`system-ui, -apple-system,
  "Segoe UI", Roboto, sans-serif`) e monoespaçada do sistema; escala `xs 12`,
  `sm 14`, `md 16` (base), `lg 18`, `xl 20`, `2xl 24`, `3xl 30`, `4xl 36` px;
  pesos 400/500/600/700; alturas de linha 1,25 / 1,5.
- **Espaçamento**: escala de 4 px (`--space-1` = 4 px … `--space-16` = 64 px).
- **Raios**: `sm 4`, `md 8`, `lg 12`, `full 9999` px.
- **Sombras**: `sm`, `md`, `lg` em tons de cinza com baixa opacidade (cards em
  `sm`, dropdown em `lg`).
- **Layout**: breakpoints `sm 640`, `md 768`, `lg 1024`, `xl 1280` px; conteúdo
  com largura máxima de 1200 px; top bar com 64 px de altura; formulários de
  autenticação em card centralizado de 400 px.
- **Gráfico**: paleta de 4 séries derivada dos tokens (`--color-chart-1` a
  `--color-chart-4`), grade e eixos em `--color-border`/`--color-text-muted`.
- **Marca**: nome provisório "Projeto Web" com monograma "PW" em quadrado de
  raio `md` na cor primária, desenhado com texto/CSS (sem arquivo de imagem).
- **Avatar**: iniciais do e-mail sobre fundo primário suave (sem upload).
- **Dashboard**: 4 cards de métricas genéricas com variação percentual, gráfico
  de área "Visitas nos últimos 30 dias", tabela "Registros recentes" com 5
  linhas e lista "Atividades recentes" com 5 itens; todos os valores são
  ilustrativos e servem de base para os mocks da etapa 13.
- **Perfil**: dois cards independentes ("E-mail" e "Senha"), cada um com o
  próprio botão de salvar e o próprio Alert de retorno.

## Critérios de aceite

- `projeto-web/design/` existe com `README.md`, `tokens.md`, `componentes.md` e
  os 6 arquivos de `telas/` listados acima, e não há nenhum outro arquivo em
  `projeto-web/` (nenhum código de app).
- O `README.md` registra a regra de precedência do `design/handoff/` e informa
  se esta referência foi extraída de um handoff ou definida sem ele.
- `tokens.md` cobre cores, tipografia, espaçamento, raios e sombras (mais
  breakpoints, z-index e movimento), com nome de CSS variable, valor e uso;
  não há nomes de token duplicados.
- Todo token citado em `componentes.md` e em `telas/*.md` existe em `tokens.md`
  (conferido por busca dos nomes `--*`).
- Todo par texto/fundo listado em `tokens.md` tem razão de contraste calculada
  e ≥ 4,5:1 (texto normal) ou ≥ 3:1 (texto grande/elementos de UI).
- `componentes.md` especifica os 9 componentes base que a etapa 3 vai
  implementar, com variantes, estados e tokens.
- Cada tela tem rota, wireframe desktop e mobile, blocos, textos em português,
  estados e notas de responsividade e acessibilidade; landing, login, registro,
  layout privado (top bar + dropdown com e-mail, Perfil e Sair), perfil (editar
  e-mail e trocar senha) e dashboard (cards, gráfico, tabela, atividades) estão
  presentes.
- Nenhuma tela exibe função fora do escopo (recuperação de senha, login social,
  tema escuro, upload de avatar).
- Nada fora de `projeto-web/design/` e da pasta da spec é alterado.

## Decisões tomadas sem consulta

- Não há `projeto-web/design/handoff/`: a referência é definida do zero como
  design system neutro. O `telas.zip` encontrado fora do repositório trata das
  telas do próprio devkit (CLI/desktop) e não é usado.
- Os tokens ficam só em markdown, com o nome exato da CSS variable, para não
  criar código nesta etapa nem duas fontes da verdade; a etapa 3 transcreve
  esses valores para CSS.
- Fontes do sistema em vez de fonte web, para não depender de rede nem de
  pacote extra (`next/font` com Google Fonts).
- Marca provisória "Projeto Web" com monograma em CSS, sem arquivo de logo.
- Regra de senha visível ao usuário: mínimo de 8 caracteres (texto de ajuda e
  mensagem de erro); a validação real fica para os schemas do `packages/shared`.
- Dashboard com métricas neutras (Visitas, Novos cadastros, Taxa de conversão,
  Sessões ativas) para não sugerir domínio de negócio.
- Navegação principal da top bar com Dashboard e Perfil; em telas menores que
  `md` os links passam para dentro do dropdown do usuário, sem menu hambúrguer
  separado, para manter um único componente de menu.
- Tarefa 1.1: confirmado na aplicação que `projeto-web/design/handoff/` não
  existe (nem `projeto-web/`); o `README.md` registra a referência como
  "definida sem handoff".
- Bordas de Input e do botão secundário usam `--color-border-strong`
  (`--color-gray-500`, 4,76:1) em vez de um cinza claro, para cumprir o mínimo
  de 3:1 de elementos de UI; `--color-border` (`gray-200`) fica só para
  divisores e contorno de cards, tratado como decorativo.
- `--color-text-subtle` (`gray-500`) fica restrito a `--color-surface` e
  `--color-bg`: sobre `--color-surface-muted` dá 4,34:1 e é proibido.
- Paleta do gráfico: `--color-chart-1` é a primária; 2 a 4 são ciano
  `#0891B2`, âmbar `#D97706` e rosa `#DB2777`, todas ≥ 3:1 sobre branco.
  Incluído `--color-chart-1-fill` (`primary-100`) para o preenchimento da área.
- Além do mínimo da proposta, `tokens.md` traz tokens de foco
  (`--focus-ring-*`), alturas de controle, tamanhos de ícone/avatar/logo e
  `--duration-spin`, para que componentes e telas não usem valores soltos.
- Os estilos de texto nomeados (`heading-1`, `body`, `caption`…) não são CSS
  variables: são combinações de tokens que o `packages/ui` expõe como classes.
- Breakpoints são documentados como tokens, mas as media queries usam o valor
  literal (CSS variables não funcionam dentro de `@media`).
- Espessura de borda (`1px`, `2px` no Spinner) não vira token; valores sem
  token próprio aparecem como composição de tokens (ex.: largura mínima do
  menu `calc(var(--space-16) * 4)`).
- Trilho do Spinner em `currentColor` com opacidade 0,25 (em vez de
  `--color-gray-300`), para funcionar sobre qualquer fundo usando só a cor
  herdada.
- Badge de status `neutral` usa `--color-text-muted` sobre
  `--color-surface-muted` (6,92:1), e não `--color-gray-700`, para seguir a
  regra do `README.md` de os componentes usarem só tokens semânticos.
- Alert sem ícone e sem botão de fechar (o texto comunica o tipo e não há
  arquivos de ícone); `role="alert"` para erro/aviso e `role="status"` para
  sucesso/informação.
- No FormField, a mensagem de erro substitui o texto de ajuda; formulários
  usam `noValidate` com validação da tela, sem asterisco de obrigatório
  (todos os campos são obrigatórios).
- Card ganhou a variante `raised` (padding `--space-8`, `--shadow-md`) para o
  card de autenticação; Logo ganhou a variante `compact` (só monograma)
  para telas abaixo de `sm`; "Link de texto" foi especificado junto dos
  blocos de apoio porque as telas de autenticação dependem dele.
- Landing: o header não muda com sessão (sempre "Entrar"/"Criar conta");
  login e registro já redirecionam quem está logado (etapa 10).
- Login não exibe a regra de 8 caracteres (só "Informe a senha."); a
  mensagem de credenciais inválidas não diz qual campo errou.
- Registro: e-mail já cadastrado (409) aparece como erro do campo E-mail;
  demais erros da api, em Alert. A confirmação de senha é só do cliente.
- Layout privado: sem link "pular para o conteúdo" (os landmarks
  `header`/`nav`/`main` bastam, como na landing) e sem rodapé. O logo da top
  bar leva a `/dashboard`. O menu do usuário tem cabeçalho "Conectado como"
  + e-mail; abaixo de `md` ganha Dashboard e Perfil, e a partir de `md` só
  Perfil. Falha no logout aparece como Alert `error` no topo do `<main>`.
- Perfil: trocar o e-mail não pede a senha atual (o plano fala só em editar
  o e-mail). O cliente recusa e-mail igual ao atual e nova senha igual à
  atual. "Senha atual incorreta" vira erro do campo; o código HTTP fica para
  o contrato das etapas 5 a 8. Depois de salvar a senha, os campos são limpos
  e a sessão continua aberta.
- Dashboard: período e datas **fixos** (28/09/2026 a 27/10/2026) nos mocks,
  para telas e testes determinísticos. A soma da série do gráfico (12.480)
  bate com a métrica "Visitas". A ordem visual é métricas → gráfico +
  atividades (lado a lado a partir de `lg`, como em `tokens.md`) → tabela.
  As alturas do gráfico (280/240 px) são composições de `--space-*`. O SVG
  é `aria-hidden` e tem um resumo em texto `visually-hidden`.
- Verificação 6.4: a pasta não é repositório git, então "nada fora foi
  alterado" foi conferido pela data de modificação. Desde o início da etapa,
  só mudaram `projeto-web/design/`, a pasta da spec e `loop.json`/`plano.md`,
  que são gravados pelo próprio devkit.
