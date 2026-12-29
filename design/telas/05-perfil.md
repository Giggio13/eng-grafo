# Tela 05 — Perfil

| Item | Valor |
| --- | --- |
| Rota | `/perfil` |
| Grupo | `app/(privado)` (dentro do layout de `04-layout-privado.md`) |
| Título do documento (`<title>`) | `Perfil · Projeto Web` |
| Acesso | Só com sessão (ver `04-layout-privado.md`) |
| Implementação | Etapa 12 |

## Objetivo

Permitir que o usuário altere o e-mail da conta e troque a senha. Os dois
formulários são **independentes**: cada um tem o próprio botão de salvar, o
próprio estado de carregamento e o próprio Alert de retorno.

## Wireframe — desktop (a partir de `md`)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ [PW] Projeto Web   Dashboard  [Perfil]                           (MS) ▾  │ top bar
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Perfil                                                                  │ cabeçalho
│  Gerencie o e-mail e a senha da sua conta.                               │ de página
│                                                                          │
│  ┌──────────────────────────────────────────────────────┐                │
│  │ E-mail                                               │                │ card 560px
│  │ É com este e-mail que você entra na sua conta.       │                │
│  │                                                      │                │
│  │ ┌──────────────────────────────────────────────────┐ │                │
│  │ │ E-mail atualizado com sucesso.                   │ │ ← Alert        │
│  │ └──────────────────────────────────────────────────┘ │   (sucesso)    │
│  │                                                      │                │
│  │ E-mail                                               │                │
│  │ ┌──────────────────────────────────────────────────┐ │                │
│  │ │ maria.silva@exemplo.com                          │ │                │
│  │ └──────────────────────────────────────────────────┘ │                │
│  │ ──────────────────────────────────────────────────── │                │
│  │                                     [ Salvar e-mail ] │                │
│  └──────────────────────────────────────────────────────┘                │
│                                                                          │
│  ┌──────────────────────────────────────────────────────┐                │
│  │ Senha                                                │                │
│  │ Para trocar a senha, informe a senha atual e         │                │
│  │ escolha uma nova.                                    │                │
│  │                                                      │                │
│  │ Senha atual                                          │                │
│  │ ┌──────────────────────────────────────────────────┐ │                │
│  │ │                                                  │ │                │
│  │ └──────────────────────────────────────────────────┘ │                │
│  │ A senha atual está incorreta.                        │ ← erro da api  │
│  │                                                      │                │
│  │ Nova senha                                           │                │
│  │ ┌──────────────────────────────────────────────────┐ │                │
│  │ │                                                  │ │                │
│  │ └──────────────────────────────────────────────────┘ │                │
│  │ Use pelo menos 8 caracteres.                         │ ← ajuda        │
│  │                                                      │                │
│  │ Confirmar nova senha                                 │                │
│  │ ┌──────────────────────────────────────────────────┐ │                │
│  │ │                                                  │ │                │
│  │ └──────────────────────────────────────────────────┘ │                │
│  │ ──────────────────────────────────────────────────── │                │
│  │                                     [ Salvar senha ]  │                │
│  └──────────────────────────────────────────────────────┘                │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

## Wireframe — mobile (abaixo de `md`)

```
┌──────────────────────────────┐
│ [PW]                  (MS) ▾ │
├──────────────────────────────┤
│ Perfil                       │
│ Gerencie o e-mail e a senha  │
│ da sua conta.                │
│                              │
│ ┌──────────────────────────┐ │
│ │ E-mail                   │ │
│ │ É com este e-mail que    │ │
│ │ você entra na sua conta. │ │
│ │                          │ │
│ │ E-mail                   │ │
│ │ ┌──────────────────────┐ │ │
│ │ │ maria.silva@exemplo. │ │ │
│ │ └──────────────────────┘ │ │
│ │ ──────────────────────── │ │
│ │ [    Salvar e-mail     ] │ │
│ └──────────────────────────┘ │
│                              │
│ ┌──────────────────────────┐ │
│ │ Senha                    │ │
│ │ Para trocar a senha,     │ │
│ │ informe a senha atual e  │ │
│ │ escolha uma nova.        │ │
│ │                          │ │
│ │ ┌──────────────────────┐ │ │
│ │ │ Senha alterada com   │ │ │ ← Alert
│ │ │ sucesso.             │ │ │   (sucesso)
│ │ └──────────────────────┘ │ │
│ │                          │ │
│ │ Senha atual              │ │
│ │ ┌──────────────────────┐ │ │
│ │ └──────────────────────┘ │ │
│ │ Nova senha               │ │
│ │ ┌──────────────────────┐ │ │
│ │ └──────────────────────┘ │ │
│ │ Use pelo menos 8         │ │
│ │ caracteres.              │ │
│ │ Confirmar nova senha     │ │
│ │ ┌──────────────────────┐ │ │
│ │ └──────────────────────┘ │ │
│ │ ──────────────────────── │ │
│ │ [     Salvar senha     ] │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

## Estrutura (ordem visual)

### Bloco 1 — Cabeçalho de página

**Cabeçalho de página** (componentes, 10.2) com título "Perfil" e descrição
"Gerencie o e-mail e a senha da sua conta.", sem ações.

### Bloco 2 — Coluna dos cards

- Coluna única, largura 100% com máximo `--layout-form-max-width`, alinhada à
  esquerda do conteúdo.
- Espaço entre os dois cards: `--space-6`.

### Bloco 3 — Card "E-mail"

- **Card** `default` com título "E-mail" (`<h2>`, aparência `heading-3`) e
  descrição.
- **Formulário** `<form noValidate>` no corpo do Card:
  1. **Alert** `success` ou `error` do formulário de e-mail (só quando
     houver), `--space-4` acima do campo.
  2. **FormField** "E-mail", preenchido com o e-mail atual da sessão.
- **Rodapé** do Card com **Button** `primary` `md`, `type="submit"`,
  "Salvar e-mail" (o botão pertence ao formulário).

### Bloco 4 — Card "Senha"

- **Card** `default` com título "Senha" (`<h2>`, aparência `heading-3`) e
  descrição.
- **Formulário** `<form noValidate>` no corpo do Card:
  1. **Alert** `success` ou `error` do formulário de senha (só quando houver),
     `--space-4` acima do primeiro campo.
  2. **FormField** "Senha atual".
  3. **FormField** "Nova senha", com ajuda, `--space-4` abaixo do anterior.
  4. **FormField** "Confirmar nova senha", `--space-4` abaixo do anterior.
- **Rodapé** do Card com **Button** `primary` `md`, `type="submit"`,
  "Salvar senha".

## Campos

| Formulário | Campo | id | Tipo | `autocomplete` | `inputMode` | Placeholder | Ajuda |
| --- | --- | --- | --- | --- | --- | --- | --- |
| E-mail | E-mail | `email` | `email` | `email` | `email` | voce@exemplo.com | — |
| Senha | Senha atual | `currentPassword` | `password` | `current-password` | — | — | — |
| Senha | Nova senha | `newPassword` | `password` | `new-password` | — | — | Use pelo menos 8 caracteres. |
| Senha | Confirmar nova senha | `newPasswordConfirmation` | `password` | `new-password` | — | — | — |

Regra visível ao usuário: a nova senha tem **no mínimo 8 caracteres** e é
diferente da atual. A confirmação é verificada só no cliente; a api recebe a
senha atual e a nova.

## Textos da interface

| Lugar | Texto |
| --- | --- |
| Título da página | Perfil |
| Descrição da página | Gerencie o e-mail e a senha da sua conta. |
| Título do card | E-mail |
| Descrição do card | É com este e-mail que você entra na sua conta. |
| Rótulo | E-mail |
| Placeholder | voce@exemplo.com |
| Botão | Salvar e-mail |
| Botão carregando | Salvando… |
| Sucesso (Alert `success`) | E-mail atualizado com sucesso. |
| Título do card | Senha |
| Descrição do card | Para trocar a senha, informe a senha atual e escolha uma nova. |
| Rótulo | Senha atual |
| Rótulo | Nova senha |
| Ajuda da nova senha | Use pelo menos 8 caracteres. |
| Rótulo | Confirmar nova senha |
| Botão | Salvar senha |
| Botão carregando | Salvando… |
| Sucesso (Alert `success`) | Senha alterada com sucesso. |

### Erros de validação (cliente) — formulário "E-mail"

| Campo | Condição | Mensagem |
| --- | --- | --- |
| E-mail | Vazio | Informe o e-mail. |
| E-mail | Formato inválido | Informe um e-mail válido. |
| E-mail | Igual ao e-mail atual | Informe um e-mail diferente do atual. |

O e-mail é aparado nas pontas antes de validar e enviar; a comparação com o
atual ignora maiúsculas e minúsculas.

### Erros da api — formulário "E-mail"

| Situação | Onde | Mensagem |
| --- | --- | --- |
| E-mail já cadastrado (409) | Erro de campo em "E-mail" | Este e-mail já está cadastrado. |
| Dados inválidos (400) | Alert `error` do card | Verifique os dados informados e tente novamente. |
| Qualquer outro erro ou falha de rede | Alert `error` do card | Não foi possível atualizar o e-mail agora. Tente novamente em instantes. |

### Erros de validação (cliente) — formulário "Senha"

| Campo | Condição | Mensagem |
| --- | --- | --- |
| Senha atual | Vazia | Informe a senha atual. |
| Nova senha | Vazia | Informe a nova senha. |
| Nova senha | Menos de 8 caracteres | A senha deve ter pelo menos 8 caracteres. |
| Nova senha | Igual à senha atual | A nova senha deve ser diferente da atual. |
| Confirmar nova senha | Vazia | Confirme a nova senha. |
| Confirmar nova senha | Diferente da nova senha | As senhas não coincidem. |

Senhas não são aparadas.

### Erros da api — formulário "Senha"

| Situação | Onde | Mensagem |
| --- | --- | --- |
| Senha atual incorreta | Erro de campo em "Senha atual" | A senha atual está incorreta. |
| Dados inválidos (400) | Alert `error` do card | Verifique os dados informados e tente novamente. |
| Qualquer outro erro ou falha de rede | Alert `error` do card | Não foi possível trocar a senha agora. Tente novamente em instantes. |

O código HTTP de "senha atual incorreta" é fixado pelo contrato da api
(etapas 5 a 8); ele precisa ser distinguível de sessão expirada, que leva a
`/login` (ver `04-layout-privado.md`).

## Estados

Cada estado vale para um formulário sem afetar o outro: enviar um não limpa,
não bloqueia e não esconde o Alert do outro.

| Estado | Comportamento |
| --- | --- |
| Inicial | Card "E-mail" com o campo preenchido com o e-mail atual; Card "Senha" com os três campos vazios e a ajuda visível; sem erros, sem Alert, sem `autoFocus` |
| Erro de validação | Ao enviar com erro: mensagens abaixo dos campos (substituem a ajuda), `aria-invalid="true"`, foco no primeiro campo inválido do formulário; nada é enviado à api. Depois do primeiro envio, cada campo é revalidado ao sair dele e ao digitar; mudar a nova senha revalida também a confirmação |
| Carregando | O Button do formulário fica carregando com "Salvando…"; novo envio do mesmo formulário é ignorado até a resposta; o outro formulário continua utilizável |
| Erro de campo da api | Mensagem no campo da tabela, `aria-invalid="true"` e foco no campo; os valores digitados são mantidos; o erro some quando o campo é editado |
| Erro da api (outros) | Alert `error` no topo do formulário; valores mantidos; o Alert some no próximo envio ou ao editar qualquer campo daquele formulário |
| Sucesso — e-mail | Alert `success` "E-mail atualizado com sucesso."; o campo fica com o novo e-mail; a top bar (iniciais e e-mail do menu) passa a mostrar o novo e-mail; o usuário continua logado. O Alert some ao editar o campo ou enviar de novo |
| Sucesso — senha | Alert `success` "Senha alterada com sucesso."; os três campos são limpos; o usuário continua logado. O Alert some ao editar qualquer campo ou enviar de novo |
| Sessão expirada | Resposta 401 de sessão leva a `/login` (ver `04-layout-privado.md`) |
| Vazio | Não se aplica |

## Responsividade

| Faixa | Mudanças |
| --- | --- |
| Abaixo de `sm` (< 640 px) | Cards ocupam toda a largura; botão do rodapé com 100% da largura (regra do Card) |
| De `sm` a `md` (640–767 px) | Cards ocupam toda a largura; botão alinhado à direita |
| A partir de `md` (≥ 768 px) | Cards com largura máxima `--layout-form-max-width`, alinhados à esquerda; padding do Card `--space-6` |

Abaixo de `md` o padding do Card é `--space-5` (regra do Card) e o
espaçamento do conteúdo segue `04-layout-privado.md`.

## Acessibilidade

- O `<h1>` "Perfil" é o título da página; os títulos dos cards são `<h2>`, e
  cada Card é uma `<section aria-labelledby>` com o seu título.
- Cada `<form>` tem `aria-labelledby` apontando para o título do seu Card.
- Ordem de foco (depois da top bar): E-mail → Salvar e-mail → Senha atual →
  Nova senha → Confirmar nova senha → Salvar senha.
- Os ids são únicos na página (`email`, `currentPassword`, `newPassword`,
  `newPasswordConfirmation`); os de ajuda e erro seguem o FormField
  (`newPassword-help`, `newPassword-error`, …).
- Alerts de sucesso usam `role="status"` e os de erro `role="alert"`; o foco
  não é movido para o Alert. Erros de campo são anunciados pelo foco no
  campo.
- O botão carregando usa `aria-busy="true"`.
- Sem upload de avatar, exclusão de conta, verificação de e-mail ou
  recuperação de senha.

## Tokens usados

`--layout-form-max-width`, `--space-4`, `--space-5`, `--space-6`.
