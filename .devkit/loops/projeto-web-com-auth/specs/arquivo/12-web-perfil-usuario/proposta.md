# Perfil ponta a ponta

## Por quê

A api já expõe o perfil (etapa 7) e o web já tem o cliente tipado (etapa 8)
com `updateEmail()` e `changePassword()`, mas a rota `/perfil` ainda não
existe: com sessão, ela cai no 404 do Next desde a etapa 11. Esta etapa cria a
página fiel a `projeto-web/design/telas/05-perfil.md` (não existe
`design/handoff/`, então essa especificação é a fonte da verdade), com dois
formulários independentes, e fecha o que a etapa 11 deixou para cá: atualizar
a top bar quando o e-mail muda e levar a `/login` quando uma chamada da área
privada responde 401 ("Sessão expirada durante o uso", tela 04).

O ponto de partida já oferece:

- em `@projeto-web/shared` (`users.ts`): `updateEmailRequestSchema`
  (`email` aparado, "Informe o e-mail." / "Informe um e-mail válido.") e
  `changePasswordRequestSchema` (senha atual obrigatória, nova com mínimo 8 e
  máximo 72, nova ≠ atual com erro em `newPassword`), além de
  `ProfileResponse`;
- na api (etapa 7): `PATCH /api/users/me/email` → 200 `ProfileResponse`,
  400 com `issues`, 401, 409; `PATCH /api/users/me/password` → 204, 400 com
  `issues`, 401 e **403** para senha atual incorreta (distinguível do 401 de
  sessão, como o design exige);
- em `apps/web/lib/api`: `updateEmail()`, `changePassword()`, `ApiError`
  (`status`, `issues`, `isNetworkError`) e `isApiError()`; `useSession()` com
  `user` e `setUser()` (o comentário do contexto já prevê a troca de e-mail);
- em `apps/web/lib/forms/validation.ts`: `validate(schema, values)` com a
  primeira mensagem por campo, e o padrão de formulário de `LoginForm` /
  `RegisterForm` (envio, revalidação ao sair e ao digitar depois do primeiro
  envio, foco no primeiro inválido, `submittingRef` contra envio duplo);
- em `@projeto-web/ui`: `Card` (com `title` vira `<section aria-labelledby>`
  com id gerado internamente por `useId`; `footer` renderizado fora dos
  `children`), `FormField`, `Button` (`loading` + `loadingLabel`,
  `aria-busy`, repassa props como `form`), `Alert` (`success` →
  `role="status"`, `error` → `role="alert"`) e o token
  `--layout-form-max-width` (560px);
- da etapa 11: o grupo `app/(privado)` com `layout.tsx` (confirma a sessão
  com `getSession()` e monta `SessionProvider initialUser`), o
  `PrivateShell` client (top bar + `<main>`), `TopBar` e `UserMenu` lendo
  `useSession().user`, e o padrão de testes com `vi.hoisted`,
  `vi.mock('next/navigation')` e `vi.mock('../../lib/api', importOriginal)`.
  Ainda não existe `PageHeader` nem `app/(privado)/perfil`.

## O que muda

### `packages/ui`: id do título do Card

- `Card` ganha `titleId?: string`: quando informado, é usado no `id` do
  heading e no `aria-labelledby` da `<section>`; sem ele, continua o
  `useId()`. Assim o `<form>` dentro do Card aponta `aria-labelledby` para o
  título, como pede a acessibilidade da tela 05.
- Teste novo em `Card.test.tsx` para `titleId`; os atuais continuam passando.

### `apps/web`: Cabeçalho de página (componentes, 10.2)

- `PageHeader` em `apps/web/components/private/PageHeader.tsx`
  (+ `.module.css`, `.test.tsx`), criado aqui (a etapa 11 não o criou): `<h1>`
  com `heading-1`, descrição opcional (`--font-size-md`,
  `--line-height-normal`, `--color-text-muted`, `--space-2` abaixo do título),
  ações opcionais à direita com `gap: var(--space-3)` (abaixo de `md`, descem
  a `--space-4` e alinham à esquerda) e `margin-bottom` `--space-6` /
  `--space-8` a partir de `md`. A etapa 13 reutiliza o mesmo componente.

### `apps/web`: sessão expirada

- `lib/auth/use-session-expired.ts`: hook `useHandleSessionExpired()` que
  devolve uma função `(error: unknown) => boolean`; se o erro é `ApiError`
  com `status === 401`, faz `setUser(null)`, `router.replace('/login')` e
  `router.refresh()` e devolve `true` (o formulário não mostra Alert); senão
  devolve `false`. Teste próprio.

### `apps/web`: página e formulários

```
apps/web/
├── app/(privado)/perfil/
│   ├── page.tsx               # Server Component: metadata + PageHeader + coluna
│   ├── page.module.css        # coluna com max-width e gap entre os cards
│   └── page.test.tsx
└── components/profile/
    ├── EmailForm.tsx (+ .test.tsx)     # card "E-mail"
    ├── PasswordForm.tsx (+ .test.tsx)  # card "Senha"
    └── ProfileForm.module.css          # espaçamentos comuns (Alert, campos)
```

- **`page.tsx`**: `export const metadata = { title: 'Perfil · Projeto Web' }`
  (no mesmo padrão literal de `login/page.tsx`; o layout raiz não usa
  `template`);
  `PageHeader` "Perfil" / "Gerencie o e-mail e a senha da sua conta.", sem
  ações; uma coluna com largura 100%, `max-width: var(--layout-form-max-width)`,
  alinhada à esquerda e `gap: var(--space-6)` entre `<EmailForm />` e
  `<PasswordForm />`. O e-mail inicial vem do `useSession()` no próprio
  `EmailForm` (a sessão já foi confirmada no layout); a página não chama a api.
- **`EmailForm`** (`'use client'`):
  - `Card` com `title="E-mail"`, `titleId` fixo (`email-card-title`),
    descrição "É com este e-mail que você entra na sua conta." e `footer` com
    `Button primary md type="submit" form="email-form"` "Salvar e-mail",
    `loading` e `loadingLabel="Salvando…"` (o rodapé fica fora do `<form>`
    no Card, então o botão se liga pelo atributo `form`).
  - `<form id="email-form" noValidate aria-labelledby="email-card-title">`
    com o Alert (quando houver, `--space-4` acima do campo) e o `FormField`
    `email` (`type="email"`, `autoComplete="email"`, `inputMode="email"`,
    placeholder `voce@exemplo.com`), iniciado com `user.email`.
  - Validação: `updateEmailRequestSchema` via `validate()` e, se passar, a
    regra só do cliente "Informe um e-mail diferente do atual." (comparação
    sem diferenciar maiúsculas, depois de aparar).
  - Api: `updateEmail({ email })`. Sucesso → `setUser` com o usuário
    devolvido (top bar atualiza), campo com o e-mail devolvido, Alert
    `success` "E-mail atualizado com sucesso.". 409 → erro de campo "Este
    e-mail já está cadastrado." com foco no campo; 400 → Alert "Verifique os
    dados informados e tente novamente."; 401 → sessão expirada; demais e
    rede → Alert "Não foi possível atualizar o e-mail agora. Tente novamente
    em instantes.".
- **`PasswordForm`** (`'use client'`):
  - `Card` "Senha" (`titleId="password-card-title"`), descrição "Para trocar
    a senha, informe a senha atual e escolha uma nova.", botão "Salvar senha"
    com `form="password-form"`.
  - Campos `currentPassword` (`current-password`), `newPassword`
    (`new-password`, ajuda "Use pelo menos 8 caracteres.") e
    `newPasswordConfirmation` (`new-password`), com `--space-4` entre eles;
    senhas não são aparadas.
  - Validação: `changePasswordRequestSchema` para os dois primeiros e, no
    cliente, a confirmação ("Confirme a nova senha." / "As senhas não
    coincidem."); mudar a nova senha revalida a confirmação depois do
    primeiro envio.
  - Api: `changePassword({ currentPassword, newPassword })`. Sucesso → limpa
    os três campos, zera erros e o estado "enviado", Alert `success` "Senha
    alterada com sucesso.". 403 → erro de campo "A senha atual está
    incorreta." com foco; 400 → Alert de dados inválidos; 401 → sessão
    expirada; demais e rede → "Não foi possível trocar a senha agora. Tente
    novamente em instantes.".
- **Estados comuns** (tabela "Estados" da tela 05): sem `autoFocus`; erros
  de validação com `aria-invalid` e foco no primeiro inválido, sem chamar a
  api; carregando ignora novo envio do mesmo formulário; erro de campo da api
  some ao editar o campo; Alert de erro some no próximo envio ou ao editar
  qualquer campo; Alert de sucesso some ao editar ou enviar de novo. Cada
  formulário tem o próprio estado: enviar um não toca no outro.
- **Responsividade**: abaixo de `sm`, o botão do rodapé ocupa 100% (regra
  já do Card); o padding do Card já segue `--space-5` / `--space-6`.

### Testes (vitest + testing-library, cliente mockado)

- `vi.mock('../../lib/api', …)` substituindo `updateEmail` e
  `changePassword`; `next/navigation` mockado; formulários renderizados
  dentro de um `SessionProvider` real com `initialUser` e um consumidor de
  teste que mostra `useSession().user?.email` (prova a atualização da top
  bar).
- `EmailForm.test.tsx`: estado inicial (valor da sessão, atributos, sem
  Alert, sem foco, `aria-labelledby`); vazio, inválido e igual ao atual (com
  outra caixa) não chamam a api; envio aparado; sucesso (Alert `status`,
  contexto atualizado); 409 (erro de campo + foco, valor mantido, some ao
  editar); 400 e rede (Alert `alert`); 401 (`router.replace('/login')`, sem
  Alert); botão "Salvando…" com `aria-busy` e envio duplo ignorado.
- `PasswordForm.test.tsx`: validações da tabela (vazios, < 8, igual à
  atual, confirmação vazia e diferente) sem chamar a api; revalidação da
  confirmação ao mudar a nova; envio só com `currentPassword` e
  `newPassword`; sucesso limpa os campos e mostra o Alert; 403 → erro em
  "Senha atual" com foco; 400, rede e 401.
- Independência: com os dois formulários na página, o Alert de um continua
  visível ao enviar o outro, e o outro segue utilizável enquanto um carrega.
- `page.test.tsx`: `<h1>` "Perfil", descrição, as duas `<section>` com
  `<h2>` e a ordem de foco dos campos e botões.
- `use-session-expired.test.ts`, `PageHeader.test.tsx` e o
  teste de `titleId` no `Card`.

## O que fica de fora

- Página `/dashboard` e dados mockados: etapa 13.
- `.env.example`, scripts `dev`/`db:*` e README: etapa 14.
- Upload de avatar, exclusão de conta, verificação de e-mail e recuperação de
  senha: fora do escopo do plano e do design.
- Mudanças na api: os contratos da etapa 7 bastam.
- Testes e2e de navegador: fora do escopo do plano.

## Critérios de aceite

- Com sessão, `/perfil` mostra o cabeçalho de página e os cards "E-mail" e
  "Senha" com os textos, campos, ids, atributos, tokens e estados de
  `05-perfil.md`; o `<title>` é "Perfil · Projeto Web".
- Salvar e-mail chama `PATCH /users/me/email` e, no sucesso, a top bar
  (iniciais e e-mail do menu) passa a mostrar o novo e-mail sem recarregar.
- Salvar senha chama `PATCH /users/me/password` só com a senha atual e a
  nova; o usuário continua logado e os campos são limpos.
- 409, 403, 400, 401 e falha de rede resultam no feedback da tabela de
  erros de cada formulário; 401 leva a `/login`.
- Os dois formulários são independentes (Alert, carregamento e erros).
- `Card` com `titleId` opcional, sem quebrar os testes existentes.
- Nenhuma dependência nova; nada fora de `projeto-web/` muda.
- Da pasta `projeto-web/`, `npm run build`, `npm run lint`,
  `npm run typecheck` e `npm run test` passam.

## Decisões tomadas sem consulta

- Proposta escrita antes da entrega da etapa 11 e revisada depois dela,
  contra o código entregue: o grupo `app/(privado)`, o `SessionProvider`
  montado no layout com `initialUser`, o `Card` com `useId()` interno e o
  padrão de mocks dos testes estão como a proposta supunha. A etapa 11 não
  criou `PageHeader`, então ele é criado aqui, uma vez, e reutilizado na
  etapa 13.
- `projeto-web/` está sem `node_modules` e sem `package-lock.json`. As regras
  do loop proíbem instalar dependências e a etapa não adiciona nenhuma; se
  continuar sem dependências na aplicação, build, lint, typecheck e test não
  podem ser rodados na sessão e ficam para a verificação do devkit, registrado
  aqui, como nas etapas anteriores.
- "Senha atual incorreta" é tratada pelo **403** que a api da etapa 7
  devolve (`ForbiddenException`), o que a mantém distinguível do 401 de
  sessão, como a tela 05 exige.
- O tratamento de 401 ("Sessão expirada durante o uso") entra aqui, num hook
  pequeno, e não no cliente HTTP: a etapa 11 o adiou para cá, só os
  formulários do perfil chamam a api na área privada, e o cliente da etapa 8
  continua sem depender do roteador do Next.
- O botão de enviar fica no `footer` do Card (fora do `<form>`, por como o
  Card renderiza) e se liga ao formulário pelo atributo `form`; isso mantém
  o desenho do rodapé do design sem mexer na estrutura do Card.
- `Card` ganha `titleId` opcional para o `<form aria-labelledby>` apontar
  para o título; é aditivo e compatível com os usos atuais. Os ids
  (`email-card-title`, `password-card-title`, `email-form`,
  `password-form`) são fixos porque só há um formulário de cada na página.
- "Diferente do atual" (e-mail) e a confirmação da senha são validadas só no
  cliente, como já documentam os schemas do shared; a nova ≠ atual vem do
  próprio `changePasswordRequestSchema`.
- O e-mail inicial vem do `useSession()` (já confirmado no layout) em vez de
  um `GET /users/me` na página: evita uma chamada extra e mantém a top bar e
  o campo com a mesma fonte.
- No sucesso do e-mail, `setUser` recebe `{ id, email }` do
  `ProfileResponse.user` (o `AuthUser` do contexto não guarda as datas).
- `PageHeader` em `apps/web/components/private`, e não no `packages/ui`,
  porque `componentes.md` (10) permite os dois e ele só é usado pelas telas
  privadas do web.
- Aplicação (lote 1): conferido de novo, `projeto-web/` continua sem
  `node_modules` e sem lockfile, então `npm run build|lint|typecheck|test`
  não rodou antes das mudanças nem depois do lote; nada foi instalado e a
  verificação fica para o devkit.
- O hook de sessão expirada usa a constante `LOGIN_PATH` de
  `lib/auth/private-routes.ts` (a mesma do layout privado) em vez do literal
  `'/login'`.
- O teste do hook se chama `use-session-expired.test.tsx` (e não `.ts`)
  porque monta o `SessionProvider` real como `wrapper`, em JSX, no mesmo
  padrão de `session-context.test.tsx`.
- Os testes do `PageHeader` conferem a estrutura (h1, `<p>` logo depois,
  contêiner próprio das ações) e não os nomes das classes do CSS Module: o
  `vitest.config.mts` do web não fixa `classNameStrategy`, ao contrário do
  `packages/ui`.
- `EmailForm`: depois do sucesso, o estado "enviado" volta a falso (como o
  formulário de senha), para editar o campo não acusar "Informe um e-mail
  diferente do atual." antes de um novo envio; a regra passa a comparar com o
  e-mail novo da sessão. Antes do primeiro envio, editar o campo só limpa o
  erro de campo da api (409), sem validar.
- `EmailForm`: num 401 o botão continua em "Salvando…" até a navegação para
  `/login`, como o `LoginForm` faz no sucesso, para não aceitar outro envio
  com a sessão já zerada.
- Nos testes, o campo é buscado por `getByRole('textbox', { name: 'E-mail' })`:
  `getByLabelText('E-mail')` também casaria com a `<section>` e o `<form>`,
  que o design manda rotular pelo título "E-mail" do Card.
- `PasswordForm`: além de "mudar a nova senha revalida a confirmação" (design),
  depois do primeiro envio mudar a senha atual revalida também a nova senha,
  porque o erro "A nova senha deve ser diferente da atual." mora no campo da
  nova senha e ficaria desatualizado. O 403 vira um estado próprio (como o
  409 do `RegisterForm`), que some ao editar a senha atual; num 401 o botão
  segue em "Salvando…" até a navegação, como no `EmailForm`.
- `PasswordForm.test.tsx` busca os campos pelo `id` (o design fixa os ids) e
  confere os rótulos com `getByLabelText` à parte.
- `page.test.tsx` confere a ordem de foco pela ordem dos `input`/`button` no
  DOM e pela ausência de `tabindex` positivo (o jsdom não simula o Tab); o
  teste de independência entre os formulários fica nele, com a página inteira.
- Aplicação (lote 2): `projeto-web/` continua sem `node_modules` e sem
  lockfile, então `npm run build|lint|typecheck|test` não rodou nesta sessão;
  nada foi instalado. O código e os testes do lote foram revisados à mão
  (tipos, imports e regras do schema do shared) e a verificação fica para o
  devkit.
