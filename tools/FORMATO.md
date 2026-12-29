# devkit · formato compartilhado e motor do grafo

As duas ferramentas desta pasta, `cli/` (Ink + React, Node) e `desktop/` (.NET +
Avalonia), são **a mesma aplicação** em duas interfaces. Elas não compartilham
código, mas compartilham **o formato em disco e a semântica do motor**: um loop
criado no CLI aparece no desktop, um loop iniciado no desktop pode ser pausado no
CLI, e o histórico de deploys é o mesmo. Este documento é o contrato.

Tudo fica em `<raiz>/.devkit/`, onde `<raiz>` é a raiz do repositório git
(`git rev-parse --show-toplevel`); sem git, a pasta mais próxima (a atual ou uma acima) que já tem
`.devkit/`; e, sem nenhuma, a pasta atual. Assim, abrir a ferramenta de dentro de `tools/` usa a raiz
do projeto, e não `tools/`.

```
.devkit/
  .gitignore            loops/*/.execucao/ e deploys/ (criado pelo devkit)
  config.json           opcional: testes, deploy e itens extras do menu
  loops/<nome>/
    loop.json           fonte da verdade: configuração, grafo, iteração, totais
    plano.md            exportado do loop.json a cada gravação (só leitura humana)
    specs/NN-assunto/   proposta.md + tarefas.md da etapa
    specs/arquivo/NN-assunto/   specs das etapas entregues
    .execucao/          fora do git
      vigia.pid         pid do processo que executa o loop
      agora.json        retrato ao vivo (atualizado a cada evento, no máx. 4x/s)
      eventos.jsonl     log completo, uma linha JSON por evento
      controle.json     pedidos da interface para o vigia
      sessoes/          stream-json bruto de cada sessão do Claude
      verificacoes/     saída de cada comando de verificação
  deploys/
    AAAAMMDD-HHMMSS-<ambiente>.json   registro do deploy
    AAAAMMDD-HHMMSS-<ambiente>.log    log completo
```

Todo JSON é gravado de forma **atômica** (grava em `arquivo.tmp-<pid>` e renomeia),
UTF-8, indentado com 2 espaços. Datas: `em`/`desde`/`atualizadoEm` em
milissegundos Unix; campos terminados em `Em`/`inicio`/`fim` dentro do `loop.json`
em ISO-8601. Durações em milissegundos, custo em dólares (número).

## O grafo

Um **loop** tem um plano em **fases** (ex.: Fundamentos, Dados, Telas, Entrega).
Cada fase tem **etapas** numeradas continuamente (1..N no loop inteiro). Cada
etapa vira uma **spec** e é entregue por uma **iteração**, que percorre sempre os
mesmos **passos**, nesta ordem (as arestas do grafo):

| id               | nome                       | o que faz | pós-condição (quem decide se deu certo) |
| ---------------- | -------------------------- | --------- | --------------------------------------- |
| `propor`         | Propor a spec              | sessão do Claude cria `specs/NN-assunto/proposta.md` e `tarefas.md` (prompt `propor`). Spec pronta: só cria o `tarefas.md` se faltar (prompt `tarefas`); se já houver tarefas, termina `ok` sem Claude, detalhe `spec pronta`. Proposta antecipada já escrita: revisa (mesmo prompt `propor`) | `proposta.md` existe e `tarefas.md` tem ≥ 1 tarefa |
| `partida`        | Verificar ponto de partida | roda as verificações; falhou → repete uma vez; falhou de novo → sessão `corrigir` (até `limites.correcoes`). Sem verificações → `pulado` | todas as verificações passam |
| `commitProposta` | Commit da proposta         | `git add -A -- <pasta do loop>` + `git commit -m "docs(<loop>): proposta da etapa N · <título>" -- <pasta do loop>`. Sem git ou nada a commitar → `pulado` | — |
| `aplicar`        | Aplicar a spec             | sessões do Claude em lotes de até `limites.tarefasPorSessao` tarefas abertas (prompt `aplicar`). Uma sessão que não marca nenhuma tarefa conta como continuação; mais de `limites.continuacoes` seguidas → falha. Durante o passo, `agora.json.tarefas` mostra o progresso. Começa a proposta antecipada da próxima etapa | todas as tarefas do `tarefas.md` marcadas `[x]` |
| `verificar`      | Verificar a mudança        | igual a `partida`, depois da implementação | todas as verificações passam |
| `arquivar`       | Arquivar a spec            | move `specs/NN-assunto` para `specs/arquivo/NN-assunto` (sem Claude) | a pasta existe em `specs/arquivo/` |
| `commitEntrega`  | Commit da entrega          | `git add -A -- <escopo...> <pasta do loop>` + `git commit -m "<prefixoCommit>: <título>" -- <mesmos caminhos>`; marca a etapa como `entregue` com o hash, duração, custo e o resumo dos passos | — |

Escopo vazio = o repositório inteiro (`.`). Os commits levam o trailer
`Loop: <nome>` no fim da mensagem.

### Situação de um passo

`pendente` (·, cinza) · `rodando` (spinner/▶, ciano) · `ok` (✔, verde) ·
`aviso` (!, amarelo: deu certo depois de recuperação ou com ressalva) ·
`falhou` (✖, vermelho) · `pulado` (–, cinza).

### Status do loop

`rascunho` → `pendente` → `executando` → `aguardando` / `pausado` / `falhou` /
`interrompido` → … → `concluido`.

- `rascunho`: plano gerado e ainda não aprovado (tecla `a` / botão "Aprovar").
- `executando` só vale com o vigia vivo (o pid de `vigia.pid` existe). Com o pid
  morto, as interfaces **mostram** `interrompido` (sem gravar).
- `aguardando`: precisa de uma pessoa; `ultimaExecucao.oQueFazer` diz o quê.
- `pausado`, `falhou`, `interrompido`, `aguardando`: continuar retoma do passo em
  que parou (`iteracao.passoAtual`).

Cores do status: executando ciano ▶, aguardando magenta ◉ ("AGUARDANDO VOCÊ"),
pausado amarelo ‖, falhou vermelho ✖, interrompido branco ■, concluído verde ✔,
rascunho/pendente cinza ○.

### Recuperação

Quando um passo lança erro:

1. Erro de autenticação (`not logged in`, `invalid api key`, `401`,
   `authentication failed`, `permission denied (publickey)`) → status
   `aguardando` direto, com `oQueFazer`.
2. Senão, se a iteração ainda tem recuperações (`limites.recuperacoesPorIteracao`)
   abre uma sessão do Claude com o prompt `recuperar` (resposta estruturada,
   esquema abaixo). Registra em `passos[i].recuperacoes`.
3. `precisaPessoa: true` → `aguardando` com `oQueFazer`.
4. A pós-condição do passo é conferida pelo motor: cumprida → passo `aviso`
   (detalhe `recuperado`), segue em frente. Não cumprida → o passo roda de novo,
   até `limites.tentativasPorPasso` execuções. O mesmo erro (mesma primeira
   linha, sem números) depois de uma recuperação encerra as tentativas.
5. Esgotou → passo `falhou`, loop `falhou` com `ultimaExecucao.motivo`.

### Proposta antecipada

Com `config.antecipar` (padrão `true`), quando o passo `aplicar` da etapa N
começa e a etapa N+1 não é spec pronta e ainda não tem pasta, uma sessão do
Claude em paralelo escreve `specs/<N+1>/` (prompt `antecipar`).
`agora.json.paralelo` mostra `"proposta antecipada da etapa N+1"`. O `aplicar`
espera ela terminar antes de concluir. Se falhar, a pasta é apagada. Na
iteração de N+1, o `propor` revisa o que já existe.

### Pausar e parar

`controle.json` = `{ "pausar": bool, "parar": bool, "em": ms }`.

- `pausar`: o vigia termina o passo atual, grava status `pausado` e sai.
  Pedir de novo com `pausar: false` cancela.
- `parar`: o vigia mata a sessão/comando em andamento, grava o passo como
  `pendente`, status `interrompido` com motivo `parado por uma pessoa`, e sai.

O vigia apaga o `controle.json` ao começar.

### O vigia

É um processo separado da interface, destacado, que executa o loop até o fim (ou
pausa/falha/aguardando) e grava os arquivos. Fechar a interface não para o loop.

- CLI: `node <cli>/bin/devkit.js vigia <nome>` (cwd = raiz).
- Desktop: `<Devkit.Desktop> --vigia <nome> --raiz <raiz>` (sem janela).

Ao começar: confere se outro vigia vivo já roda este loop (recusa), grava
`vigia.pid`, status `executando`, `totais.execucoes += 1`,
`ultimaExecucao = { inicio }`. Ao terminar: `ultimaExecucao.fim/desfecho`, apaga
`vigia.pid`. Entre as iterações confere `controle.json`. O loop termina
`concluido` quando todas as etapas estão entregues.
`limites.iteracoesPorExecucao` > 0 limita quantas etapas uma execução entrega
(depois disso: `pausado`).

### O Claude

Cada sessão é um processo novo, sem memória:

```
claude -p "<prompt>\n\n[devkit] tarefa=<tipo> spec=<pasta absoluta da spec ou vazio>"
  --output-format stream-json --verbose
  --append-system-prompt "<sistema.md preenchido>"
  --dangerously-skip-permissions
  --disallowedTools "Bash(git commit:*)" "Bash(git push:*)" "Bash(git reset:*)" "Bash(git checkout:*)" "Bash(git stash:*)" "Bash(git clean:*)" "Bash(npm install:*)"
  [--model <config.modelo>] [--json-schema '<esquema>']
```

`tarefa` ∈ `planejar | propor | tarefas | antecipar | aplicar | corrigir | recuperar`.
A última linha `[devkit] …` existe para o Claude falso dos testes; o Claude real
a ignora. O executável vem de `DEVKIT_CLAUDE` (padrão `claude`); se terminar em
`.js`/`.mjs`, roda com `node`. O stream fica em `.execucao/sessoes/<HHmmss>-<rotulo>.jsonl`.

Leitura do stream-json (uma linha por evento):
- `{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Edit","input":{"file_path":"..."}}]}}`
  → atividade `ferramenta` (`ferramenta` = name, `texto` = `input.command ?? file_path ?? pattern ?? path ?? description`, sem o prefixo da raiz).
- `{"type":"assistant","message":{"content":[{"type":"text","text":"..."}]}}` → atividade `texto`.
- `{"type":"result","is_error":false,"total_cost_usd":0.41,"num_turns":12,"result":"...","structured_output":{...}}`
  → fim da sessão. Sem `structured_output`, procura o último bloco `{...}` no `result`.

Sessão com erro (código ≠ 0 ou `is_error`) é tentada de novo depois de 30 s e
2 min (10 min se for limite de uso: `rate limit|usage limit|overloaded|429|529`).
Limites: `sessaoMin` (encerra), `sessaoOciosaMin` sem nenhuma linha (encerra e
tenta de novo).

Esquemas das respostas estruturadas:

- `planejar`: `{ titulo, regras, foraDoEscopo, escopo: string[], prefixoCommit, verificacoes: [{ rotulo, comando, pasta }], fases: [{ nome, etapas: [{ titulo, assunto, descricao }] }] }`
- `propor` / `tarefas` / `antecipar`: `{ titulo, comparacao }`
- `recuperar`: `{ resolvido: bool, causa, oQueFez, precisaPessoa: bool, oQueFazer }`

Os prompts ficam em `cli/src/loops/prompts/*.md` (o desktop embute uma cópia),
com marcadores `{{NOME}}`.

## `loop.json`

```jsonc
{
  "formato": 1,
  "nome": "app-mobile",                 // kebab-case, nome da pasta
  "titulo": "App mobile de finanças",
  "criadoEm": "2026-10-27T10:50:00.000Z",
  "status": "executando",
  "origem": "objetivo",                 // "objetivo" (planejado pelo Claude) | "specs" (specs prontas)
  "objetivo": "texto livre",
  "config": {
    "modelo": "",                       // vazio = padrão do Claude Code
    "escopo": ["apps/mobile"],          // vazio = repositório inteiro
    "prefixoCommit": "feat(mobile)",
    "verificacoes": [{ "id": "tipos", "rotulo": "Tipos", "comando": "npm run check-types", "pasta": "." }],
    "regras": "markdown",
    "foraDoEscopo": "markdown",
    "antecipar": true,
    "limites": {                        // só o que difere do padrão
      "tentativasPorPasso": 3, "recuperacoesPorIteracao": 4, "correcoes": 3,
      "continuacoes": 2, "tarefasPorSessao": 8, "sessaoMin": 60,
      "sessaoOciosaMin": 10, "comandoMin": 15, "iteracoesPorExecucao": 0
    }
  },
  "fases": [
    { "nome": "Fundamentos", "etapas": [
      { "numero": 1, "titulo": "Estrutura do monorepo", "assunto": "estrutura-monorepo",
        "descricao": "…", "spec": "01-estrutura-monorepo", "specPronta": false,
        "status": "entregue",           // "pendente" | "entregue"
        "commit": "a1b2c3d", "duracaoMs": 812000, "custo": 2.31,
        "entregueEm": "…", "iteracao": 1,
        "passos": [{ "id": "propor", "situacao": "ok", "duracaoMs": 134000, "custo": 0.41, "tentativas": 1,
                     "detalhe": "6 tarefas", "recuperacoes": [] }],
        "sessoes": [ /* as sessões da iteração que entregou a etapa, no formato de agora.json */ ] }
    ] }
  ],
  "iteracao": {                         // null entre etapas
    "numero": 8, "etapa": 8, "inicio": "…", "commitInicial": "sha", "passoAtual": 3,
    "titulo": "repositório de lançamentos com filtro por período",
    "passos": [
      { "id": "propor", "situacao": "ok", "duracaoMs": 134000, "custo": 0.41, "tentativas": 1, "detalhe": "" },
      { "id": "partida", "situacao": "aviso", "duracaoMs": 161000, "custo": 0.58, "tentativas": 2, "detalhe": "recuperado",
        "recuperacoes": [{ "numero": 1, "erro": "…", "causa": "…", "oQueFez": "…", "resolvida": true,
                           "precisaPessoa": false, "custo": 0.22, "em": "…" }] }
    ]
  },
  "totais": { "duracaoMs": 0, "custo": 0, "execucoes": 0, "iteracoes": 0, "entregues": 0,
              "sessoes": 0, "turnos": 0, "verificacoes": 0, "correcoes": 0,
              "recuperacoes": 0, "recuperacoesResolvidas": 0, "falhas": 0, "commits": 0 },
  "ultimaExecucao": { "inicio": "…", "fim": "…", "desfecho": "pausado", "motivo": "…", "oQueFazer": "…" }
}
```

A pasta da spec de uma etapa é `specs/<spec>` com `spec = NN-assunto` (NN com 2
dígitos). Tarefas: linhas `^\s*[-*] \[( |x|X)\] (.+)$` do `tarefas.md`.

### Criar um loop

- **De um objetivo**: sessão `planejar` (só leitura) → `loop.json` com
  `status: "rascunho"`. Aprovar → `pendente`.
- **De specs prontas**: uma pasta com arquivos `.md`. Cada arquivo (ou subpasta
  com `proposta.md`/`spec.md`/`README.md`) é uma etapa, em ordem alfabética; se a
  pasta tiver subpastas que só contêm `.md`, cada subpasta é uma fase. O título
  vem do primeiro `# ` do arquivo. O conteúdo é copiado para
  `specs/NN-assunto/proposta.md`; se ele tiver checklist (`- [ ]`), as linhas
  viram o `tarefas.md`. Nasce `pendente` (já aprovado), com `specPronta: true`.

## `agora.json`

```jsonc
{
  "pid": 4242, "atualizadoEm": 1761562364000,
  "iteracao": 8, "etapa": 8, "passo": 3, "passoDesde": 1761561892000,
  "tarefas": { "feitas": 5, "total": 12, "atual": "filtro por período" },
  "atividades": [ { "em": 1761562327000, "tipo": "ferramenta", "ferramenta": "Edit", "texto": "src/repos/lancamento.repo.ts" },
                  { "em": 1761562351000, "tipo": "texto", "texto": "2 testes falhando em findByPeriodo; ajustando o filtro" } ],
  "sessoes": [ { "rotulo": "aplicar-1", "passo": "aplicar", "tentativa": 1, "ok": true, "custo": 0.62,
                 "turnos": 23, "duracaoMs": 412000, "inicio": 1761561892000, "fim": 1761562304000, "erro": "" } ],
  "sessaoAtual": { "rotulo": "aplicar-2", "passo": "aplicar", "inicio": 1761562304000, "turnos": 7 },
  "paralelo": "proposta antecipada da etapa 9",
  "aviso": "", "espera": ""
}
```

`atividades` guarda as últimas 50; `sessoes` as da iteração atual.

## `eventos.jsonl`

```json
{"em":1761562327000,"nivel":"passo","texto":"Aplicar a spec","etapa":8,"passo":"aplicar"}
```

`nivel` ∈ `info | ok | aviso | erro | passo | claude | comando | saida`.
Rótulos e cores: INFO (padrão), OK (verde), AVISO (amarelo), ERRO (vermelho),
PASSO (negrito), CLAUDE (negrito; texto em itálico), COMANDO (ciano), SAÍDA (cinza).

## `config.json`

```jsonc
{
  "testes": { "comando": "npm test", "pasta": "." },
  "deploy": {
    "ambientes": [
      { "id": "homologacao", "nome": "homologação", "confirmacao": "simnao" },
      { "id": "producao", "nome": "produção", "confirmacao": "codigo", "exigeBranch": "main" }
    ],
    "marcos": [
      { "id": "preparacao", "nome": "Preparação", "etapas": [
        { "id": "versao", "nome": "Versão", "comando": "npm version patch --no-git-tag-version" } ] },
      { "id": "builds", "nome": "Builds", "paralelo": true, "etapas": [
        { "id": "web", "nome": "web", "comando": "npm run build -w web" },
        { "id": "admin", "nome": "admin", "comando": "npm run build -w admin" } ] },
      { "id": "testes", "nome": "Testes", "etapas": [
        { "id": "testes", "nome": "Testes", "comando": "npm test", "opcional": false } ] }
    ]
  },
  "menu": [
    { "grupo": "Dados", "itens": [
      { "id": "migracoes", "nome": "migrações", "descricao": "Roda as migrações pendentes",
        "comando": "npm run db:migrate", "palavras": ["banco", "db"] } ] }
  ]
}
```

Cada item do `menu` pode ter ainda `itens` (lista do mesmo formato: o item abre um
submenu com a trilha "Menu principal › nome"), `etiqueta: { "texto", "cor" }`
(etiqueta fixa à direita; cor `green|yellow|red|cyan|magenta|gray`, por exemplo
"✔ executado" em verde ou "pendente: produção" em amarelo) e `indisponivel`
(motivo; o item fica apagado). `comando` é opcional: item sem comando e sem
itens fica indisponível.

## Deploy

Marcos em sequência; dentro de um marco, etapas em sequência ou em paralelo
(`paralelo: true`). Cada etapa roda `comando` no shell (`sh -c` / `cmd /c`) na
raiz, com `DEVKIT_AMBIENTE=<id>`; `{ambiente}` no comando é trocado pelo id.
Etapa que falha: se `opcional`, vira **aviso** e o deploy segue; senão o deploy
**falha** e todas as etapas seguintes ficam `pulado`. Linhas da saída com
`warn`/`aviso`/`warning` também viram avisos (até 20).

Confirmação: `simnao` (sim/não) ou `codigo` (a pessoa digita um código de 4
caracteres exibido na tela). `exigeBranch`: o ambiente fica indisponível em
outra branch.

Registro (`deploys/<id>.json`):

```jsonc
{
  "id": "20261027-143012-producao", "ambiente": "producao", "nomeAmbiente": "produção",
  "inicio": "…", "fim": "…", "branch": "main", "commit": "a1b2c3d", "quem": "Fulana",
  "desfecho": "executando",            // executando | sucesso | avisos | falha
  "mensagem": "Testes › web falhou (código 1)", "avisos": ["…"], "log": ".devkit/deploys/<id>.log",
  "marcos": [ { "id": "builds", "nome": "Builds", "paralelo": true, "etapas": [
    { "id": "web", "nome": "web", "comando": "…", "situacao": "ok", "inicio": 0, "fim": 0, "duracaoMs": 0, "detalhe": "", "saida": ["últimas 40 linhas"] } ] } ]
}
```

Situações de etapa de deploy: `pendente` (○), `rodando` (spinner), `ok` (✔),
`aviso` (!), `falhou` (✘), `pulado` (–).

## Testes do motor sem o Claude

`cli/scripts/claude-falso.mjs` imita o `claude -p`: lê a linha `[devkit]` do
prompt, emite um stream-json plausível (com atrasos de `DEVKIT_FALSO_ATRASO` ms,
padrão 150) e faz o trabalho mínimo de cada tarefa (escreve a spec, marca
tarefas, devolve o plano). As duas ferramentas são testadas com
`DEVKIT_CLAUDE=<caminho>/claude-falso.mjs`.

## Diferenças conhecidas entre as duas versões

- **Linhas do `.log` de deploy:** o CLI grava `[HH:MM:SS] [marco › etapa] texto`; o desktop grava
  `HH:mm:ss<TAB>NÍVEL<TAB>texto`. Cada uma exibe o log da outra como texto simples.
- **Desktop, comandos extras do executável:** `--planejar`, `--de-specs`, `--aprovar`, `--deploy`, `--captura`
  (equivalentes aos comandos sem tela do CLI).
- **Desktop:** se um marco paralelo falha, as etapas irmãs ainda em execução são canceladas (`pulado`,
  "cancelada"); no CLI elas terminam. O histórico dos testes integrados fica nas preferências do usuário.
- **Ordem da lista de loops:** o CLI mostra `aguardando` primeiro; o desktop mostra `executando` primeiro e
  destaca os que aguardam numa faixa magenta no topo do Início.
