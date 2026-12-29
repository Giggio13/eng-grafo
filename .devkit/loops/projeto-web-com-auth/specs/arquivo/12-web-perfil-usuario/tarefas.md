## 1. Ponto de partida

- [x] 1.1 Reler `design/telas/05-perfil.md` e `componentes.md` (10.2) e conferir que o código da etapa 11 segue como a proposta descreve (layout, `SessionProvider`, `Card`, mocks)
- [x] 1.2 Se houver `node_modules`, rodar `npm run build|lint|typecheck|test` em `projeto-web/` antes das mudanças; se não houver, registrar na proposta sem instalar nada

## 2. Apoio no `packages/ui` e no web

- [x] 2.1 Adicionar `titleId?: string` ao `Card` (heading e `aria-labelledby`) com teste em `Card.test.tsx`
- [x] 2.2 Criar `components/private/PageHeader` (componentes, 10.2) com CSS Module e teste
- [x] 2.3 Criar `lib/auth/use-session-expired.ts` (401 → `setUser(null)`, `router.replace('/login')`, `router.refresh()`) com teste

## 3. Formulário de e-mail

- [x] 3.1 Criar `components/profile/EmailForm.tsx` com o Card, o `<form id="email-form">`, o campo e o botão do rodapé ligado por `form`, iniciado com o e-mail da sessão
- [x] 3.2 Validar com `updateEmailRequestSchema` + regra "diferente do atual" e chamar `updateEmail`, com sucesso (`setUser`, Alert `success`) e erros 409/400/401/rede da tela 05
- [x] 3.3 Escrever `EmailForm.test.tsx` com o cliente mockado (validações, sucesso atualizando a sessão, erros, carregamento e envio duplo)

## 4. Formulário de senha

- [x] 4.1 Criar `components/profile/PasswordForm.tsx` com os três campos, a ajuda da nova senha e o botão "Salvar senha"
- [x] 4.2 Validar com `changePasswordRequestSchema` + confirmação no cliente e chamar `changePassword`, com sucesso (campos limpos, Alert) e erros 403/400/401/rede
- [x] 4.3 Escrever `PasswordForm.test.tsx` com o cliente mockado (validações, revalidação da confirmação, corpo enviado, sucesso e erros)

## 5. Página `/perfil`

- [x] 5.1 Criar `app/(privado)/perfil/page.tsx` e `page.module.css` com o `metadata`, o `PageHeader` e a coluna dos cards (`--layout-form-max-width`, `--space-6`)
- [x] 5.2 Escrever `page.test.tsx` (títulos, seções, ordem de foco) e o teste de independência entre os dois formulários

## 6. Verificação

- [x] 6.1 Conferir a página contra `design/telas/05-perfil.md` (textos, ids, atributos, estados e responsividade)
- [x] 6.2 Rodar `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test` na pasta `projeto-web/` e corrigir o que falhar (sem dependências instaladas, registrar na proposta que ficam para a verificação do devkit)
