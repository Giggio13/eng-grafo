# Tarefas — Login e registro

## 1. Ponto de partida

- [x] 1.1 Conferir no `shared`, na api e em `lib/api` os schemas, as mensagens (401 e 409) e as exportações usadas pelas telas, e em `packages/ui` o `Logo` e o `logoLinkClassName`

## 2. Link de texto no `packages/ui`

- [x] 2.1 Criar `textLinkClassName()` em `text-link/TextLink.ts` com `TextLink.module.css` fiel a componentes.md 10.3 e exportar no `index.ts`
- [x] 2.2 Escrever `TextLink.test.tsx`

## 3. Validação e layout de autenticação

- [x] 3.1 Criar `lib/forms/validation.ts` (issues do zod → primeira mensagem por campo) com `validation.test.ts`
- [x] 3.2 Criar `app/(publico)/(autenticacao)/layout.tsx` + CSS: redirecionar quem tem sessão, tolerar `getSession()` lançando e montar `main` e Logo
- [x] 3.3 Criar `components/auth/AuthCard.tsx` + CSS (Card `raised`, `h1 heading-1`, descrição `caption`, largura máxima)
- [x] 3.4 Escrever `layout.test.tsx` (com sessão, sem sessão e api fora do ar)

## 4. Tela de login

- [x] 4.1 Criar `LoginForm` com campos, validação pelo `loginRequestSchema`, foco no primeiro inválido e revalidação após o primeiro envio
- [x] 4.2 Tratar carregando, duplo envio, erros da api (401 e genérico) no Alert e sucesso com `router.replace('/dashboard')`
- [x] 4.3 Criar `app/(publico)/(autenticacao)/login/page.tsx` com `metadata.title` e o link "Criar conta"
- [x] 4.4 Escrever `LoginForm.test.tsx`

## 5. Tela de registro

- [x] 5.1 Criar `RegisterForm` com campos, ajuda da senha, validação pelo `registerRequestSchema` e a confirmação de senha
- [x] 5.2 Tratar carregando, 409 como erro de campo em E-mail, 400 e genérico no Alert e sucesso com redirecionamento
- [x] 5.3 Criar `app/(publico)/(autenticacao)/registro/page.tsx` com `metadata.title` e o link "Entrar"
- [x] 5.4 Escrever `RegisterForm.test.tsx`

## 6. Verificação

- [x] 6.1 Revisar textos, ids, `autocomplete`, tokens e responsividade contra `02-login.md` e `03-registro.md`
- [x] 6.2 ~~Rodar `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test` na pasta `projeto-web/`~~ **Inviável nesta sessão:** `projeto-web/` continua sem `node_modules` e sem `package-lock.json` (`npm run build` falha com `turbo: command not found`) e instalar dependências não é autorizado no loop. Nada foi contornado. Em vez disso: checagem de sintaxe TS/TSX dos 13 arquivos `.ts`/`.tsx` da etapa com o `typescript` já presente em `cli/node_modules` (só leitura, 0 diagnósticos) e ajuste de 6 linhas de teste acima de 100 caracteres (`printWidth` do Prettier). A verificação completa fica para o devkit ou para um ambiente com as dependências instaladas
