# Tarefas: Pacote UI com componentes base

## 1. Ponto de partida

- [x] 1.1 Confirmar que a etapa 2 foi entregue (monorepo com `apps/web`, `apps/api`, `tsconfig`, `eslint-config` e `shared`, comandos verdes) e se existe `projeto-web/design/handoff/`; se existir, usá-lo como fonte em todas as tarefas
- [x] 1.2 Adicionar `react-library.json` em `packages/tsconfig` (base + `ESNext`/`Bundler`, `jsx: react-jsx`, `lib` com DOM, `noEmit`) e incluí-lo no `files` do `package.json`
- [x] 1.3 Criar `packages/ui` com `package.json` (`@projeto-web/ui`, `exports` de `.` e `./styles.css`, peers `react`/`react-dom`, os cinco scripts), `tsconfig.json`, `eslint.config.mjs`, `vitest.config.mts` (jsdom + `oxc` JSX automático, igual ao do web) e `src/css-modules.d.ts`

## 2. Tokens e estilos globais

- [x] 2.1 Transcrever em `src/styles/tokens.css` todos os tokens de `design/tokens.md` no `:root`, com nomes e valores exatos
- [x] 2.2 Criar `src/styles/base.css` (box-sizing, body com tokens, regra de `prefers-reduced-motion`)
- [x] 2.3 Criar `src/styles/utilities.css` com os estilos de texto nomeados (incluindo o `display` mobile) e `visually-hidden`, e `src/styles/globals.css` importando os três arquivos
- [x] 2.4 Conferir por script que todo nome de token de `design/tokens.md` existe em `tokens.css` e vice-versa

## 3. Componentes de ação e formulário

- [x] 3.1 Implementar Spinner (tamanhos, `currentColor`, `role="status"` ou `decorative`, movimento reduzido) e seu teste
- [x] 3.2 Implementar Button (variantes, tamanhos, `block`, `loading`, `type` padrão) e `buttonClassName()`, com teste
- [x] 3.3 Implementar Input (hover, foco, erro, desabilitado, somente leitura) seguindo `componentes.md`
- [x] 3.4 Implementar Label e FormField (ids, `aria-describedby`, `aria-invalid`, `aria-required`, erro substituindo a ajuda) e o teste cobrindo Input e FormField

## 4. Componentes de conteúdo

- [x] 4.1 Implementar Card (variantes `default`/`raised`, título com `as`, descrição, rodapé responsivo, `section`/`div`) e seu teste
- [x] 4.2 Implementar `getInitials` e Avatar (tamanhos, `aria-hidden`) com teste dos 4 exemplos da referência e do caso `?`
- [x] 4.3 Implementar Alert (quatro variantes com o `role` da tabela, título opcional, animação de entrada) e seu teste
- [x] 4.4 Implementar Table (colunas, alinhamento numérico, coluna secundária, hover de linha, região rolável focável, estado vazio) e Badge (cinco variantes), com teste

## 5. Dropdown/Menu

- [x] 5.1 Implementar Dropdown, DropdownItem (link ou ação, variante `danger`), DropdownSeparator e DropdownHeader como client component, com atributos ARIA e estilos do painel
- [x] 5.2 Implementar o comportamento de teclado e mouse da tabela de `componentes.md` (abrir, navegar com volta, Home/End, Esc, Tab, clique fora, executar e fechar)
- [x] 5.3 Escrever os testes do Dropdown cobrindo ARIA, abertura, navegação, Esc devolvendo o foco e clique fora

## 6. Exportação e consumo no web

- [x] 6.1 Criar `src/index.ts` exportando todos os componentes, tipos de props, `getInitials` e `buttonClassName`
- [x] 6.2 Adicionar `@projeto-web/ui` ao `apps/web`, `transpilePackages` no `next.config.ts` e o import de `@projeto-web/ui/styles.css` em `app/layout.tsx`
- [x] 6.3 Usar o `Card` (`as="h1"`) na página placeholder e completar o teste da página (heading nível 1 mantido, conteúdo dentro de `<section>`)

## 7. Verificação

- [x] 7.1 Conferir que os `*.module.css` usam só tokens semânticos (sem `--color-gray-*`, `--color-primary-<n>` nem cores literais)
- [x] 7.2 ~~Rodar `npm install` em `projeto-web/` e depois `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test`~~ **Inviável nesta sessão:** o devkit roda o agente com `--disallowedTools Bash(npm install:*)` e o comando foi negado; sem `node_modules/` nem lockfile, build, lint, typecheck e test não podem rodar. Nada foi contornado. Foi feita só a checagem de sintaxe dos arquivos alterados com o `typescript` já presente em `cli/node_modules` (leitura, sem instalar nada); a verificação completa fica para o devkit/quem tiver permissão de instalar
- [x] 7.3 Conferir que `projeto-web/design/` não mudou, que nenhum pacote fora da lista do plano entrou, que nada fora de `projeto-web/` e da pasta da spec foi alterado e que nenhum processo ficou rodando
