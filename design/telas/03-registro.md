# Tela 03 — Registro

| Item | Valor |
| --- | --- |
| Rota | `/registro` |
| Grupo | `app/(publico)` |
| Título do documento (`<title>`) | `Criar conta · Projeto Web` |
| Acesso | Público; usuário com sessão é redirecionado para `/dashboard` |
| Implementação | Etapa 10 |

## Objetivo

Criar uma conta com e-mail e senha. Com sucesso, a api já abre a sessão e o
usuário vai para o `/dashboard`.

## Layout

O mesmo layout de autenticação de `02-login.md` (página em `--color-bg`, Logo
centralizado e Card `raised`). Só o conteúdo do Card muda.

## Wireframe — desktop (a partir de `md`)

```
┌──────────────────────────────────────────────────────────────────────────┐
│                                                                          │
│                            [PW] Projeto Web                              │ logo
│                                                                          │
│                ┌──────────────────────────────────────┐                  │
│                │ Criar conta                          │                  │ card 400px
│                │ Preencha os dados abaixo para        │                  │
│                │ começar.                             │                  │
│                │                                      │                  │
│                │ E-mail                               │                  │
│                │ ┌──────────────────────────────────┐ │                  │
│                │ │ voce@exemplo.com                 │ │                  │
│                │ └──────────────────────────────────┘ │                  │
│                │ Este e-mail já está cadastrado.      │ ← erro da api    │
│                │                                      │   no campo       │
│                │ Senha                                │                  │
│                │ ┌──────────────────────────────────┐ │                  │
│                │ │                                  │ │                  │
│                │ └──────────────────────────────────┘ │                  │
│                │ Use pelo menos 8 caracteres.         │ ← ajuda          │
│                │                                      │                  │
│                │ Confirmar senha                      │                  │
│                │ ┌──────────────────────────────────┐ │                  │
│                │ │                                  │ │                  │
│                │ └──────────────────────────────────┘ │                  │
│                │                                      │                  │
│                │ [           Criar conta            ] │                  │
│                │                                      │                  │
│                │       Já tem uma conta? Entrar       │                  │
│                └──────────────────────────────────────┘                  │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

## Wireframe — mobile (abaixo de `md`)

```
┌──────────────────────────────┐
│                              │
│       [PW] Projeto Web       │
│                              │
│ ┌──────────────────────────┐ │
│ │ Criar conta              │ │
│ │ Preencha os dados abaixo │ │
│ │ para começar.            │ │
│ │                          │ │
│ │ E-mail                   │ │
│ │ ┌──────────────────────┐ │ │
│ │ │ voce@exemplo.com     │ │ │
│ │ └──────────────────────┘ │ │
│ │                          │ │
│ │ Senha                    │ │
│ │ ┌──────────────────────┐ │ │
│ │ │ ••••                 │ │ │
│ │ └──────────────────────┘ │ │
│ │ A senha deve ter pelo    │ │ ← erro de campo
│ │ menos 8 caracteres.      │ │
│ │                          │ │
│ │ Confirmar senha          │ │
│ │ ┌──────────────────────┐ │ │
│ │ │                      │ │ │
│ │ └──────────────────────┘ │ │
│ │                          │ │
│ │ [     Criar conta      ] │ │
│ │                          │ │
│ │ Já tem uma conta? Entrar │ │
│ └──────────────────────────┘ │
│                              │
└──────────────────────────────┘
```

## Estrutura (ordem visual)

### Bloco 1 — Página

Igual a `02-login.md`, bloco 1: `<main>` em `--color-bg`; padding
`--space-12` no topo e `--space-8` na base a partir de `md`, `--space-8` no
topo e na base abaixo de `md`; margem lateral `--layout-gutter-mobile`.

### Bloco 2 — Logo

**Logo** `full`, centralizado, link para `/`, `--space-8` até o Card.

### Bloco 3 — Card do formulário

- **Card** `raised`, largura 100% com máximo `--layout-auth-card-width`.
- **Título** `<h1>`, estilo `heading-1`.
- **Descrição** `<p>`, estilo `caption`, `--space-2` abaixo do título.
- **Formulário** `<form noValidate>`, `--space-6` abaixo da descrição:
  1. **Alert** `error` com erro genérico da api (só quando houver),
     `--space-4` acima do primeiro campo.
  2. **FormField** "E-mail".
  3. **FormField** "Senha", com ajuda, `--space-4` abaixo do anterior.
  4. **FormField** "Confirmar senha", `--space-4` abaixo do anterior.
  5. **Button** `primary` `lg` `block`, `type="submit"`, `--space-6` abaixo
     do último campo.
- **Link para login**: parágrafo centralizado, estilo `caption`, `--space-6`
  abaixo do botão, com **Link de texto** "Entrar" → `/login`.

## Campos

| Campo | id | Tipo | `autocomplete` | `inputMode` | Placeholder | Ajuda |
| --- | --- | --- | --- | --- | --- | --- |
| E-mail | `email` | `email` | `email` | `email` | voce@exemplo.com | — |
| Senha | `password` | `password` | `new-password` | — | — | Use pelo menos 8 caracteres. |
| Confirmar senha | `passwordConfirmation` | `password` | `new-password` | — | — | — |

Regra visível ao usuário: a senha tem **no mínimo 8 caracteres**. A
confirmação é verificada só no cliente; a api recebe e-mail e senha.

## Textos da interface

| Lugar | Texto |
| --- | --- |
| Título | Criar conta |
| Descrição | Preencha os dados abaixo para começar. |
| Rótulo | E-mail |
| Placeholder | voce@exemplo.com |
| Rótulo | Senha |
| Ajuda da senha | Use pelo menos 8 caracteres. |
| Rótulo | Confirmar senha |
| Botão | Criar conta |
| Botão carregando | Criando conta… |
| Link para login | Já tem uma conta? **Entrar** (só "Entrar" é link) |

### Erros de validação (cliente)

| Campo | Condição | Mensagem |
| --- | --- | --- |
| E-mail | Vazio | Informe o e-mail. |
| E-mail | Formato inválido | Informe um e-mail válido. |
| Senha | Vazia | Informe a senha. |
| Senha | Menos de 8 caracteres | A senha deve ter pelo menos 8 caracteres. |
| Confirmar senha | Vazia | Confirme a senha. |
| Confirmar senha | Diferente da senha | As senhas não coincidem. |

O e-mail é aparado nas pontas antes de validar e enviar; a senha não.

### Erros da api

| Situação | Onde | Mensagem |
| --- | --- | --- |
| E-mail já cadastrado (409) | Erro de campo em "E-mail" | Este e-mail já está cadastrado. |
| Dados inválidos (400) | Alert `error` | Verifique os dados informados e tente novamente. |
| Qualquer outro erro ou falha de rede | Alert `error` | Não foi possível criar a conta agora. Tente novamente em instantes. |

## Estados

| Estado | Comportamento |
| --- | --- |
| Inicial | Campos vazios, ajuda da senha visível, sem erros, sem Alert; sem `autoFocus` |
| Erro de validação | Ao enviar com erro: mensagens abaixo dos campos (o erro da senha substitui a ajuda), `aria-invalid="true"`, foco no primeiro campo inválido; nada é enviado à api. Depois do primeiro envio, cada campo é revalidado ao sair dele e ao digitar; mudar a senha revalida também a confirmação |
| Carregando | Button em estado carregando com "Criando conta…"; novo envio ignorado até a resposta |
| E-mail já cadastrado | Erro "Este e-mail já está cadastrado." no campo E-mail, com `aria-invalid="true"` e foco no campo; senha e confirmação são mantidas. O erro some quando o e-mail é editado. O link "Entrar" no fim do Card continua sendo o caminho para quem já tem conta |
| Erro da api (outros) | Alert `error` acima dos campos; valores mantidos; o Alert some no próximo envio ou ao editar qualquer campo |
| Sucesso | Redireciona para `/dashboard` sem mensagem (a sessão já foi aberta pela api); o botão continua carregando até a navegação |
| Com sessão | Quem já está logado e abre `/registro` é redirecionado para `/dashboard` |
| Vazio | Não se aplica |

## Responsividade

Igual a `02-login.md`: abaixo de `md`, padding da página `--space-8` e Card
com padding `--space-6`; a partir de `md`, topo `--space-12`, Card com
padding `--space-8` e largura `--layout-auth-card-width`. Mensagens de erro e
de ajuda quebram em várias linhas quando necessário.

## Acessibilidade

- Landmark único `<main>`; o `<h1>` "Criar conta" é o título da página.
- Ordem de foco: Logo → E-mail → Senha → Confirmar senha → Criar conta →
  Entrar.
- O Input de senha tem `aria-describedby="password-help"` sem erro e
  `aria-describedby="password-error"` com erro, para a regra dos 8
  caracteres ser lida ao focar o campo.
- Erros de campo (incluindo o de e-mail já cadastrado) são anunciados pelo
  foco no campo; o Alert de erro genérico usa `role="alert"`.
- O botão carregando usa `aria-busy="true"`.
- Sem verificação de e-mail, termos de uso, login social ou avatar.

## Tokens usados

`--color-bg`, `--space-2`, `--space-4`, `--space-6`, `--space-8`,
`--space-12`, `--layout-gutter-mobile`, `--layout-auth-card-width`.
