# Tela 02 — Login

| Item | Valor |
| --- | --- |
| Rota | `/login` |
| Grupo | `app/(publico)` |
| Título do documento (`<title>`) | `Entrar · Projeto Web` |
| Acesso | Público; usuário com sessão é redirecionado para `/dashboard` |
| Implementação | Etapa 10 |

## Objetivo

Autenticar o usuário com e-mail e senha e levá-lo ao `/dashboard`.

## Layout de autenticação

Login e registro (`03-registro.md`) usam o mesmo layout: página em fundo
`--color-bg`, sem header nem rodapé, com o Logo acima de um Card centralizado.

## Wireframe — desktop (a partir de `md`)

```
┌──────────────────────────────────────────────────────────────────────────┐
│                                                                          │
│                            [PW] Projeto Web                              │ logo
│                                                                          │
│                ┌──────────────────────────────────────┐                  │
│                │ Entrar                               │                  │ card 400px
│                │ Acesse sua conta para continuar.     │                  │
│                │                                      │                  │
│                │ ┌──────────────────────────────────┐ │                  │
│                │ │ E-mail ou senha incorretos.      │ │ ← Alert (erro    │
│                │ └──────────────────────────────────┘ │   da api)        │
│                │                                      │                  │
│                │ E-mail                               │                  │
│                │ ┌──────────────────────────────────┐ │                  │
│                │ │ voce@exemplo.com                 │ │                  │
│                │ └──────────────────────────────────┘ │                  │
│                │                                      │                  │
│                │ Senha                                │                  │
│                │ ┌──────────────────────────────────┐ │                  │
│                │ │                                  │ │                  │
│                │ └──────────────────────────────────┘ │                  │
│                │                                      │                  │
│                │ [             Entrar               ] │                  │
│                │                                      │                  │
│                │     Não tem uma conta? Criar conta   │                  │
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
│ │ Entrar                   │ │
│ │ Acesse sua conta para    │ │
│ │ continuar.               │ │
│ │                          │ │
│ │ E-mail                   │ │
│ │ ┌──────────────────────┐ │ │
│ │ │ voce@exemplo.com     │ │ │
│ │ └──────────────────────┘ │ │
│ │ Informe o e-mail.        │ │ ← erro de campo
│ │                          │ │
│ │ Senha                    │ │
│ │ ┌──────────────────────┐ │ │
│ │ │                      │ │ │
│ │ └──────────────────────┘ │ │
│ │                          │ │
│ │ [        Entrar        ] │ │
│ │                          │ │
│ │ Não tem uma conta?       │ │
│ │ Criar conta              │ │
│ └──────────────────────────┘ │
│                              │
└──────────────────────────────┘
```

## Estrutura (ordem visual)

### Bloco 1 — Página

- `<main>` com fundo `--color-bg`, altura mínima de 100% da janela, conteúdo
  centralizado na horizontal e alinhado pelo topo.
- Padding: `--space-12` no topo e `--space-8` na base a partir de `md`;
  `--space-8` no topo e na base abaixo de `md`; margem lateral
  `--layout-gutter-mobile`.

### Bloco 2 — Logo

- **Logo** `full` (componentes, 10.1), centralizado, link para `/`.
- `--space-8` até o Card.

### Bloco 3 — Card do formulário

- **Card** `raised`, largura 100% com máximo `--layout-auth-card-width`.
- **Título** `<h1>`, estilo `heading-1` (não usa o cabeçalho `heading-3` do
  Card).
- **Descrição** `<p>`, estilo `caption`, `--space-2` abaixo do título.
- **Formulário** `<form noValidate>`, `--space-6` abaixo da descrição:
  1. **Alert** `error` com o erro da api (só quando houver), `--space-4`
     acima do primeiro campo.
  2. **FormField** "E-mail" (Input `type="email"`).
  3. **FormField** "Senha" (Input `type="password"`), `--space-4` abaixo do
     anterior.
  4. **Button** `primary` `lg` `block`, `type="submit"`, `--space-6` abaixo
     do último campo.
- **Link para registro**: parágrafo centralizado, estilo `caption`,
  `--space-6` abaixo do botão, com **Link de texto** (componentes, 10.3)
  "Criar conta" → `/registro`.

## Campos

| Campo | id | Tipo | `autocomplete` | `inputMode` | Placeholder | Ajuda |
| --- | --- | --- | --- | --- | --- | --- |
| E-mail | `email` | `email` | `email` | `email` | voce@exemplo.com | — |
| Senha | `password` | `password` | `current-password` | — | — | — |

O login não exibe a regra de tamanho da senha: basta a senha não estar vazia.

## Textos da interface

| Lugar | Texto |
| --- | --- |
| Título | Entrar |
| Descrição | Acesse sua conta para continuar. |
| Rótulo | E-mail |
| Placeholder | voce@exemplo.com |
| Rótulo | Senha |
| Botão | Entrar |
| Botão carregando | Entrando… |
| Link para registro | Não tem uma conta? **Criar conta** (só "Criar conta" é link) |

### Erros de validação (cliente)

| Campo | Condição | Mensagem |
| --- | --- | --- |
| E-mail | Vazio | Informe o e-mail. |
| E-mail | Formato inválido | Informe um e-mail válido. |
| Senha | Vazia | Informe a senha. |

O e-mail é comparado sem espaços nas pontas (o valor enviado é aparado).

### Erros da api (Alert `error`)

| Situação | Mensagem |
| --- | --- |
| Credenciais inválidas (401) | E-mail ou senha incorretos. |
| Qualquer outro erro ou falha de rede | Não foi possível entrar agora. Tente novamente em instantes. |

A mensagem de credenciais não diz qual dos dois campos está errado.

## Estados

| Estado | Comportamento |
| --- | --- |
| Inicial | Campos vazios, sem erros, sem Alert; foco em nenhum campo (sem `autoFocus`) |
| Erro de validação | Ao enviar com erro: mensagens abaixo dos campos (substituem a ajuda), Inputs com `aria-invalid="true"`, foco no primeiro campo inválido; nada é enviado à api. Depois do primeiro envio, cada campo é revalidado ao sair dele e ao digitar |
| Carregando | Button em estado carregando com "Entrando…"; campos continuam editáveis, mas um novo envio é ignorado até a resposta |
| Erro da api | Alert `error` acima dos campos com a mensagem da tabela; o botão volta a "Entrar"; os valores digitados são mantidos e a senha **não** é apagada. O Alert some no próximo envio ou ao editar qualquer campo |
| Sucesso | Redireciona para `/dashboard` sem mensagem; o botão continua carregando até a navegação |
| Com sessão | Quem já está logado e abre `/login` é redirecionado para `/dashboard` antes de ver a tela |
| Vazio | Não se aplica |

## Responsividade

| Faixa | Mudanças |
| --- | --- |
| Abaixo de `md` (< 768 px) | Padding da página `--space-8`; Card `raised` com padding `--space-6`; Card ocupa a largura disponível menos `--layout-gutter-mobile` de cada lado |
| A partir de `md` (≥ 768 px) | Padding do topo `--space-12`; Card com padding `--space-8` e largura `--layout-auth-card-width` |

O link "Não tem uma conta? Criar conta" pode quebrar em duas linhas no
mobile; continua centralizado.

## Acessibilidade

- Landmark único `<main>`; o `<h1>` "Entrar" é o título da página.
- Ordem de foco: Logo → E-mail → Senha → Entrar → Criar conta.
- Cada Input tem `<label>` visível; `aria-describedby` aponta para o erro
  quando houver (ver FormField).
- Alert de erro da api com `role="alert"`; erros de campo são anunciados
  pelo foco no primeiro campo inválido (o leitor lê o rótulo e a descrição).
- O botão carregando usa `aria-busy="true"`.
- Sem link de "Esqueci minha senha" nem botões de login social.

## Tokens usados

`--color-bg`, `--space-2`, `--space-4`, `--space-6`, `--space-8`,
`--space-12`, `--layout-gutter-mobile`, `--layout-auth-card-width`.
