# Tarefas: Perfil do usuário

## 1. Ponto de partida

- [x] 1.1 Reconferir `JwtAuthGuard`, `INVALID_SESSION_MESSAGE`, `@CurrentUser()` e os exports do `AuthModule` antes de usá-los nas rotas de perfil

## 2. Contrato no shared

- [x] 2.1 Exportar `emailSchema` em `packages/shared/src/auth.ts` sem mudar o comportamento
- [x] 2.2 Criar `packages/shared/src/users.ts` com `userProfileSchema`, `profileResponseSchema`, `updateEmailRequestSchema`, `changePasswordRequestSchema` (refinamento "nova diferente da atual") e os tipos, com as mensagens de `05-perfil.md`, e re-exportar no `index.ts`

## 3. Módulos

- [x] 3.1 Criar `UserPersistenceModule` com o `UserRepository` e fazer o `AuthModule` importá-lo no lugar do `UsuarioModule`
- [x] 3.2 Mover `EMAIL_IN_USE_MESSAGE` para `src/usuario/user-messages.ts` (com `CURRENT_PASSWORD_INCORRECT_MESSAGE`) e ajustar o import do `RegisterUserHandler`
- [x] 3.3 Criar `toUserProfile(user)` (id, email, datas ISO, sem hash)

## 4. Query, commands e event

- [x] 4.1 Criar `GetProfileQuery`/`GetProfileHandler` (ausente → 401) com `get-profile.handler.spec.ts`
- [x] 4.2 Criar `UpdateEmailCommand`/`UpdateEmailHandler` (409 para e-mail de outro usuário e para `EmailAlreadyInUseError`, próprio e-mail aceito)
- [x] 4.3 Escrever `update-email.handler.spec.ts` (sucesso, 409 sem `update`, próprio e-mail, corrida, outros erros repassados)
- [x] 4.4 Criar `PasswordChangedEvent` e `PasswordChangedHandler` (log só do id) com teste unitário
- [x] 4.5 Criar `ChangePasswordCommand`/`ChangePasswordHandler` (senha atual errada → 403, novo hash, publica o evento)
- [x] 4.6 Escrever `change-password.handler.spec.ts` (sucesso com evento, senha errada sem `update` nem evento, usuário ausente → 401)

## 5. HTTP

- [x] 5.1 Criar `UsersController` com guard na classe: `GET users/me` (200), `PATCH users/me/email` (200) e `PATCH users/me/password` (204), validando com `ZodValidationPipe`
- [x] 5.2 Montar o `UsuarioModule` (importa `UserPersistenceModule` e `AuthModule`; controller, handlers, event handler e `PasswordHasher`) sem dependência circular

## 6. Testes e2e e verificação

- [x] 6.1 Escrever `test/users.e2e-spec.ts`: 401 sem cookie nas três rotas e `GET /users/me` 200 sem hash
- [x] 6.2 Completar o e2e do e-mail: sucesso refletido em `/auth/session` e no login, 409, 400 com `issues` e próprio e-mail 200
- [x] 6.3 Completar o e2e da senha: 204 com login antigo 401 e novo 200, cookie ainda válido, 403 para senha atual errada e 400 para nova curta ou igual
- [x] 6.4 ~~Rodar `npm run build`, `npm run lint`, `npm run typecheck` e `npm run test` em `projeto-web/`~~ **Inviável nesta sessão:** `projeto-web/` continua sem `node_modules` (nem na raiz nem nos workspaces) e instalar dependências não é autorizado no loop, então nenhum dos quatro comandos pode rodar. Sem contorno; em vez disso, o código do lote foi revisado manualmente (imports, tipos, linhas ≤ 100 do Prettier, mensagens iguais às constantes da api). A verificação completa fica para o devkit/ambiente com dependências
- [x] 6.5 Confirmar que nenhuma resposta expõe o hash, que o registro e o login seguem iguais e que nada fora de `projeto-web/` foi alterado
