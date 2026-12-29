## 1. Dropdown do packages/ui

- [x] 1.1 Adicionar `busy` ao `Dropdown` (gatilho `disabled` + `aria-busy`, fecha o menu, Spinner `sm` decorativo no lugar do "▾")
- [x] 1.2 Adicionar `current` ao `DropdownItem` (`aria-current="page"` + estilo `--color-primary-soft`/`--color-primary-soft-text`) e passar o evento de clique ao `onSelect`
- [x] 1.3 Cobrir `busy`, `current` e o evento do `onSelect` em `Dropdown.test.tsx`, mantendo os testes atuais

## 2. Guarda de rota

- [x] 2.1 Criar `lib/auth/private-routes.ts` com `PRIVATE_ROUTES`, `LOGIN_PATH`, `isPrivatePath` e `isActivePath`, com testes
- [x] 2.2 Criar `apps/web/middleware.ts` que redireciona para `/login` sem o cookie `SESSION_COOKIE_NAME`, com `matcher` de `/dashboard` e `/perfil`
- [x] 2.3 Testar o middleware em ambiente `node` com `NextRequest` (sem cookie, cookie vazio, com cookie, subcaminhos)

## 3. Layout privado

- [x] 3.1 Criar `app/(privado)/layout.tsx` com `getSession()`, `redirect('/login')` sem sessão e `SessionProvider` + `PrivateShell` com sessão
- [x] 3.2 `layout.test.tsx`: redireciona sem sessão sem renderizar a top bar, renderiza banner/main/filhos com sessão e propaga erro de `getSession()`
- [x] 3.3 Criar `app/(privado)/loading.tsx` com Spinner `md` "Carregando…" centralizado
- [x] 3.4 Criar `TopBar` sticky com logo `responsive` linkado a `/dashboard`, `MainNav` e `UserMenu`, nos tokens e faixas de 640/768 px
- [x] 3.5 Criar `MainNav` com `<nav aria-label="Navegação principal">`, lista de links, estados padrão/hover/ativo e `aria-current`, oculta abaixo de 768 px
- [x] 3.6 `MainNav.test.tsx`: landmark, links e `aria-current` por rota

## 4. Menu do usuário e saída

- [x] 4.1 Criar `useMediaQuery` com `useSyncExternalStore` (`false` no servidor), com testes
- [x] 4.2 Criar `UserMenu` com Avatar `sm` no gatilho, cabeçalho "Conectado como" + e-mail com `title`, Dashboard (abaixo de 768 px), Perfil e Sair, navegação por `router.push`
- [x] 4.3 Implementar "Sair": `signOut()`, status "Saindo…", gatilho ocupado, `router.replace('/login')` + `refresh()` no sucesso e erro repassado ao `PrivateShell`
- [x] 4.4 `UserMenu.test.tsx`: conteúdo do menu, item Dashboard por largura, item atual, navegação, saída com sucesso e com erro
- [x] 4.5 Criar `PrivateShell` com o `<main>` do design e o Alert "Não foi possível sair agora…" que some ao navegar ou tentar de novo
- [x] 4.6 `PrivateShell.test.tsx`: Alert de erro antes do conteúdo e limpeza ao mudar de rota e ao tentar de novo

## 5. Verificação

- [x] 5.1 Conferir textos, tokens, landmarks e ordem de foco contra `design/telas/04-layout-privado.md`
- [x] 5.2 Rodar `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test` em `projeto-web/` e corrigir o que falhar — inviável nesta sessão: `projeto-web/` não tem `node_modules` nem `package-lock.json`, e as regras do loop proíbem instalar dependências aqui. Os quatro comandos ficam para a verificação do devkit; o código do lote foi revisado manualmente (imports, tipos e mocks iguais aos de `UserMenu.test.tsx` e `layout.test.tsx`)
