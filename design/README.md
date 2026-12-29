# Referência de design do Projeto Web

Esta pasta é a **referência visual única** do boilerplate. Ela define o design
system (tokens e componentes base) e especifica cada tela da aplicação web.
O código de `packages/ui` e de `apps/web` segue esta referência **à risca**:
cores, espaçamentos, textos da interface, estados e comportamento responsivo
saem daqui, e nada é inventado na implementação.

## Origem desta referência

**Definida sem handoff.** Quando esta referência foi escrita não existia bundle
de handoff do Claude Design em `design/handoff/`. Por isso os
arquivos abaixo definem um design system neutro e simples, criado do zero.

## Precedência do handoff

1. Se existir `design/handoff/` (bundle exportado pelo Claude
   Design), ele é a **fonte da verdade** visual e manda sobre qualquer arquivo
   desta pasta e sobre qualquer decisão anterior.
2. Um bundle colocado depois em `design/handoff/` também manda sobre esta
   referência: as divergências são resolvidas a favor do handoff, e os arquivos
   desta pasta devem ser atualizados para refletir o bundle.
3. Sem handoff, valem os arquivos desta pasta.

## Regras de uso

- Os componentes usam só os **tokens semânticos** (`--color-bg`,
  `--color-surface`, `--color-text`, …); a escala bruta (`--color-gray-*`,
  `--color-primary-*`) serve para definir os semânticos.
- Todo token citado em `componentes.md` e em `telas/*.md` existe em
  `tokens.md`, com o nome exato da CSS variable.
- Textos da interface em português, exatamente como escritos nas telas.
- Sem tema escuro, sem fontes externas, sem arquivos de imagem ou ícone.

## Índice

| Arquivo | Conteúdo |
| --- | --- |
| `README.md` | Este arquivo: propósito, origem e precedência do handoff |
| `tokens.md` | Cores, tipografia, espaçamento, raios, sombras, breakpoints, layout, z-index, movimento, gráfico e contraste |
| `componentes.md` | Componentes base: Button, Spinner, Input, Label/FormField, Card, Avatar, Alert, Dropdown/Menu, Table, logo e cabeçalho de página |
| `telas/01-landing.md` | `/` — página inicial pública |
| `telas/02-login.md` | `/login` — entrar |
| `telas/03-registro.md` | `/registro` — criar conta |
| `telas/04-layout-privado.md` | Layout das rotas privadas: top bar e menu do usuário |
| `telas/05-perfil.md` | `/perfil` — editar e-mail e trocar senha |
| `telas/06-dashboard.md` | `/dashboard` — métricas, gráfico, tabela e atividades |
