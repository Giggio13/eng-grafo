# Tarefas: Landing page

## 1. Ponto de partida

- [x] 1.1 Confirmar que `apps/web/app/` só tem o placeholder (`page.tsx`, `page.test.tsx`) e o `layout.tsx`, e que o `vitest.config.mts` resolve CSS Modules e `next/link` em jsdom — `app/` confirmado por leitura; o `vitest.config.mts` do web não tem `css.modules` (o do `packages/ui` tem `non-scoped`), o que não afeta os testes da página, que consultam por papel e texto. A execução de prova não rodou: `projeto-web/` está sem `node_modules` e sem lockfile neste ambiente (ver proposta)
- [x] 1.2 Reler `design/telas/01-landing.md`, a seção 10.1 de `design/componentes.md` e os tokens de layout e breakpoints em `design/tokens.md`

## 2. Logo no packages/ui

- [x] 2.1 Criar `packages/ui/src/components/logo/Logo.tsx` e `Logo.module.css` com as variantes `full`, `compact` e `responsive` (monograma `aria-hidden`, nome `visually-hidden` abaixo de 640 px na `responsive`) e `logoLinkClassName()`
- [x] 2.2 Exportar `Logo`, `logoLinkClassName`, `LogoProps` e `LogoVariant` em `packages/ui/src/index.ts`
- [x] 2.3 Escrever `Logo.test.tsx` (monograma oculto para leitores de tela, nome por variante, classe do link)

## 3. Blocos da landing

- [x] 3.1 Criar `apps/web/components/landing/Container.module.css` (largura máxima e margens laterais mobile/desktop)
- [x] 3.2 Criar `LandingHeader` (logo com link para `/` e `<nav aria-label="Conta">` com Entrar `ghost` e Criar conta `primary`, via `next/link` + `buttonClassName`)
- [x] 3.3 Criar `LandingHero` (`h1` `display`, subtítulo `body-lg`, ações `lg` lado a lado e empilhadas em `block` abaixo de 640 px)
- [x] 3.4 Criar `LandingFeatures` (`h2`, descrição e grade de 3 `Card` com `as="h3"`, 1 → 3 colunas em 768 px, mesma altura)
- [x] 3.5 Criar `LandingFooter` com o ano corrente e alinhamento centralizado/à esquerda conforme o breakpoint

## 4. Rota

- [x] 4.1 Criar `apps/web/app/(publico)/page.tsx` como Server Component compondo header, `<main>` (hero e recursos) e rodapé
- [x] 4.2 Remover o placeholder `apps/web/app/page.tsx` e o seu teste

## 5. Testes da página

- [x] 5.1 Escrever `app/(publico)/page.test.tsx`: landmarks, hierarquia de títulos e textos da referência
- [x] 5.2 Cobrir links do header, do hero e do logo (nomes e `href`) e o ano do rodapé com a data fixada

## 6. Verificação

- [x] 6.1 Conferir a página contra `01-landing.md` (textos, variantes, tokens, ordem de foco e faixas responsivas)
- [x] 6.2 Rodar `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test` em `projeto-web/` e corrigir o que falhar — inviável nesta sessão: `projeto-web/` continua sem `node_modules` e sem `package-lock.json`, e as regras proíbem instalar dependências. Em troca, o código foi revisado à mão (imports, tipos das props do `Card`/`buttonClassName`, largura de linha do Prettier); a verificação completa fica para o devkit, com as dependências instaladas
