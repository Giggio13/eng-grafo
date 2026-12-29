# devkit · desktop

A versão desktop do **devkit**: uma central de ferramentas de desenvolvimento que roda
**loops de IA em grafo** (um plano em fases → etapas → passos fixos, executado por sessões
do Claude Code), testes integrados, itens de menu do projeto e **deploy**.

É a mesma aplicação do CLI (`../cli`, Ink + TypeScript) em outra interface: as duas leem e
gravam o mesmo formato em `<raiz>/.devkit/`, definido em [`../FORMATO.md`](../FORMATO.md).
Um loop criado ou iniciado numa pode ser acompanhado, pausado e continuado na outra.

Feito com .NET 10, Avalonia 12 (Fluent, Inter), CommunityToolkit.Mvvm e xUnit v3.

![Início](docs/telas/01-inicio/inicio-tema-escuro.png)

## Compilar, rodar e testar

Requisitos: .NET SDK 10, `git`, `node` (para o Claude falso e para o CLI) e, para uso real,
o `claude` (Claude Code) no PATH.

```sh
cd tools/desktop
dotnet build Devkit.Desktop.sln          # 0 erros, 0 avisos
dotnet test  Devkit.Desktop.sln          # testes do motor (usam o Claude falso, nunca o real)
dotnet run --project src/Devkit.Desktop -- --raiz /caminho/do/projeto
```

O executável fica em `src/Devkit.Desktop/bin/Debug/net10.0/Devkit.Desktop`.

### Linha de comando

| Uso | O que faz |
| --- | --- |
| `Devkit.Desktop [--raiz <pasta>]` | Abre a janela. Sem `--raiz`: a pasta atual se estiver num repositório git (sobe até o toplevel); senão o último projeto aberto. |
| `Devkit.Desktop --vigia <loop> --raiz <pasta>` | **O vigia**: executa o loop sem janela (é o processo destacado que a interface lança). Sai com 0 concluído, 10 pausado, 11 aguardando, 12 falhou, 13 interrompido, 2 recusado. |
| `Devkit.Desktop --captura <pasta> --raiz <pasta> [--loop <nome>]` | Renderiza as telas com Avalonia.Headless (Skia de verdade) e grava PNGs. Não grava preferências. |
| `--planejar <nome> --objetivo "…" [--modelo m]` | Cria um loop de um objetivo (sessão `planejar`) → `rascunho`. |
| `--de-specs <nome> --pasta <specs> [--titulo t]` | Cria um loop de specs prontas → `pendente`. |
| `--aprovar <nome>` | Rascunho → pendente. |
| `--deploy <ambiente>` | Deploy sem tela (sem confirmação: use em scripts). |

Os quatro últimos existem para scripts e demonstrações (o CLI tem equivalentes:
`loops:new`, `loops:approve`, `deploy`).

### Variáveis de ambiente

| Variável | Efeito |
| --- | --- |
| `DEVKIT_CLAUDE` | Executável do Claude (padrão `claude`). Terminando em `.js`/`.mjs`, roda com `node`. Para testar sem gastar: `DEVKIT_CLAUDE=../cli/scripts/claude-falso.mjs`. |
| `DEVKIT_FALSO_ATRASO`, `DEVKIT_FALSO_FALHAR` | Do Claude falso: atraso entre eventos (ms) e tipo de tarefa que sempre falha. |
| `DEVKIT_ESPERA_MS` | Encurta as esperas entre novas tentativas de sessão (30 s / 2 min / 10 min). Só para testes e demonstrações. |
| `DEVKIT_DESKTOP_CONFIG` | Pasta das preferências (padrão: `~/Library/Application Support/devkit-desktop` no macOS, `%APPDATA%\devkit-desktop` no Windows). |
| `DEVKIT_IGNORAR_ULTIMO` | Não reabre o último projeto. |

### Demonstração com o Claude falso

```sh
dotnet build Devkit.Desktop.sln
scripts/demo.sh /tmp/demo/financas-app        # ~30 s: loops em vários estados + 3 deploys
DEMO_AO_VIVO=1 scripts/demo.sh /tmp/demo2/app  # idem, e deixa o app-mobile executando no vigia
src/Devkit.Desktop/bin/Debug/net10.0/Devkit.Desktop --raiz /tmp/demo/financas-app
```

O script cria um repositório git com `.devkit/config.json` (testes, deploy com marco paralelo,
menu com submenu de migrações) e roda de verdade, com o Claude falso: um loop concluído com
uma recuperação resolvida, um rascunho, um que falha no `aplicar`, um aguardando você (erro de
autenticação), um de specs prontas com 4 fases pausado depois de 5 etapas e três deploys (com
avisos, falha em Testes › web, com avisos).

## Arquitetura

```
tools/desktop/
  Devkit.Desktop.sln
  src/Devkit.Core/            motor, sem interface
    Infra/                    Json (atômico), Caminhos, Processos (shell, árvore, PATH), Git, Formatos, Diagnostico
    Modelo/                   loop.json, agora.json, eventos, controle, config.json, registro de deploy
    Motor/                    Vigia (os 7 passos, recuperação, antecipação, pausa/parada), Claude (sessões
                              stream-json com novas tentativas e vigia de ociosidade), Monitor (agora.json ≤ 4x/s +
                              eventos.jsonl), Criacao (planejar / specs prontas), Loops (leitura, controle, lançar o vigia)
    Deploy/                   ExecutorDeDeploy (marcos, paralelo, avisos, puladas, histórico, log)
    Prompts/*.md              cópia embutida de ../cli/src/loops/prompts
  src/Devkit.Desktop/         Avalonia (MVVM)
    Program.cs                modos: janela, --vigia, --captura, comandos de script
    ViewModels/               Principal (lateral, relógio de 1 s), Busca, Inicio, ListaENovo, Loop, Deploy, Comando, Console…
    Views/                    uma view por página + ConsoleView e CartaoLoopView reutilizáveis
    Tema/                     Cores (tokens escuro/claro), Estilos, Tons (classes de cor geradas), Componentes
    Ui/                       Icone (ícones de traço), Tom (classes de cor por binding), PainelProporcional
  tests/Devkit.Core.Tests/    xUnit v3: formato, prompts, stream-json, motor ponta a ponta, deploy
  scripts/demo.sh             repositório de demonstração
  docs/                       telas do design e prompts para recriar o projeto
```

**A interface só lê arquivos.** O relógio de 1 s relê `loop.json`, `agora.json`, o fim de
`eventos.jsonl` (leitura incremental) e os registros de deploy. Ela grava apenas o
`controle.json` (pausar / parar), o `status` na aprovação e cria/descarta loops.

**O vigia é um processo separado.** "Iniciar/Continuar" lança o próprio executável com
`--vigia <nome> --raiz <raiz>` via `/bin/sh -c "nohup … &"` (no Windows, `Process.Start` sem
janela), com a saída em `.execucao/vigia.log`. Fechar a janela não para o loop. O vigia
recusa rodar se outro vigia vivo já executa o loop, grava `vigia.pid`, apaga o
`controle.json` ao começar, confere o controle a cada 400 ms e trata SIGTERM/SIGINT como
"parar" (mata a sessão/comando em andamento com a árvore de processos).

**O motor** segue o FORMATO.md: `propor → partida → commitProposta → aplicar → verificar →
arquivar → commitEntrega`, pós-condições conferidas pelo motor, recuperação por sessão
`recuperar` (autenticação → aguardando; `precisaPessoa` → aguardando; pós-condição cumprida →
passo `aviso`/`recuperado`; mesmo erro depois de uma recuperação encerra as tentativas),
correções nas verificações (`corrigir`), lotes de tarefas no `aplicar` com continuações,
proposta antecipada da próxima etapa em paralelo, `iteracoesPorExecucao`, commits com o
trailer `Loop: <nome>`. Toda gravação de JSON é atômica (`arquivo.tmp-<pid>` + rename),
indentada com 2 espaços, em camelCase português, ignorando campos desconhecidos.

**O deploy** roda dentro do processo da interface (fechar a janela interrompe), grava
`deploys/<AAAAMMDD-HHMMSS-ambiente>.json` (atualizado ao vivo) e `.log`.

## As telas

Os desenhos de referência estão em [`docs/telas/`](docs/telas). Para ver as telas implementadas sem
abrir a janela, gere as capturas numa pasta qualquer com `--captura <pasta>` contra o repositório do
`scripts/demo.sh` (Claude falso); os arquivos gerados têm os nomes da coluna à direita:

| Tela | Arquivo |
| --- | --- |
| **Início**: lateral (logo em degradê, grupos Desenvolvimento / Dados / Infraestrutura / Configuração, itens do `config.json`, itens indisponíveis apagados com o motivo na dica, rodapé com pasta, branch e "Trocar"), loops aguardando você no topo com faixa magenta, cards de loops com mini-barras por fase, último deploy por ambiente, migrações (submenu com etiquetas), testes integrados, ações rápidas. Tema escuro e claro (botão no topo, preferência salva). | `01-inicio.png`, `02-inicio-claro.png` |
| **Busca global** (⌘K / Ctrl+K): nome, descrição, grupo e palavras-chave, sem acentos, todos os termos ("infra deploy"); ↑↓ ↵ esc. Também acha cada loop. | `03-busca-global.png` |
| **Lista de loops**, ordenada por status (executando primeiro, concluído por último). | `04-lista-de-loops.png` |
| **Dashboard do loop**: cabeçalho (status, progresso por fase, tempo, custo, iteração, agora/depois, Iniciar/Continuar, Pausar ⇄ Cancelar pausa, Parar, Abrir logs), faixa de alerta (aguardando / falhou / pausado / interrompido), **grafo de fases** (colunas por fase, nós conectados por estado, etapa atual pulsando, ↻ quando houve recuperação; clique abre a etapa), etapa atual com o stepper dos 7 passos (tempo e custo, passo ativo animado, barra "3/6 tarefas", selo "recuperado", linha "Em paralelo"), atividade do agente ao vivo, métricas. | `05-loop-executando.png`, `06-loop-executando-claro.png`, `08-loop-aguardando.png`, `11-loop-rascunho.png` |
| **Etapa e logs**: cabeçalho com ← →, linha do tempo dos passos com tentativas e recuperações aninhadas (erro → causa → o que fez → resultado), sessões do agente (custo, turnos, duração), console (filtros por nível, busca, só erros, rolagem automática que pausa, erros destacados). Etapas entregues mostram commit, duração e custo por passo. | `07-loop-etapa-e-logs.png`, `09-loop-falhou-linha-do-tempo.png`, `10-etapa-entregue.png` |
| **Novo loop**: nome (kebab-case validado), de um objetivo (sessão `planejar`, progresso e atividade ao vivo, cria o rascunho) ou de specs prontas (escolher pasta). O rascunho abre no dashboard com Aprovar / Descartar. | `12-novo-loop.png` |
| **Deploy**: Preparar (ambientes do `config.json`, `exigeBranch`, o que vai entrar: branch, commit e commits desde o último deploy daquele ambiente; etapas do pipeline; confirmação sim/não ou código de 4 caracteres), Em andamento (topo com ambiente, barra, "N de M etapas", cronômetro, "agora: …"; pipeline de marcos com etapas paralelas lado a lado; painel lateral da etapa com comando, duração e saída ao vivo; console recolhível), Desfecho (verde / âmbar com avisos / vermelho com a etapa que falhou e as puladas, "Abrir log completo"), Histórico com mini-pipeline. | `13-deploy-preparar.png`, `14-deploy-ultimo.png`, `15-deploy-historico.png` |
| **Testes integrados** (`config.testes.comando`) e itens do menu do `config.json` (comando, ou subitens com etiqueta e botão Rodar), num console. | `16-testes-integrados.png` |
| **Status**: `claude`, `git`, `node`, `dotnet` no PATH, repositório git, `.devkit/config.json`. | `17-status.png` |

## Interoperabilidade com o CLI

Verificado com o CLI de `../cli` e o Claude falso, no mesmo repositório:

- `devkit loops` e `devkit loops:status` leem os loops criados e executados pelo desktop
  (status, etapas, custo, último desfecho).
- Loop criado e iniciado pelo CLI (`loops:new`, `loops:approve`, `loops:start`) → o desktop
  pede a pausa (grava `controle.json`) → o vigia do CLI pausa no fim do passo → o vigia do
  desktop continua do `passoAtual` e conclui; o CLI mostra `concluido`.
- Loop criado e iniciado pelo desktop → `devkit loops:pause` → o vigia do desktop pausa →
  `devkit vigia` continua e conclui.

## Diferenças e limites conhecidos

- **Versões:** o FORMATO.md não define versão de release; os cards de deploy mostram o commit.
- **Log do deploy** (`deploys/<id>.log`): o formato das linhas não está no contrato; o desktop
  grava `HH:mm:ss<TAB>NÍVEL<TAB>texto` e lê qualquer outra linha como SAÍDA.
- **Marco paralelo que falha:** as etapas irmãs ainda rodando são canceladas e ficam `pulado`
  (detalhe `cancelada`).
- **Histórico de testes integrados** fica nas preferências da pessoa (não há lugar para ele no
  `.devkit/`).
- `etapa.sessoes` inclui a sessão da proposta antecipada da etapa seguinte (ela rodou durante
  aquela iteração).
- As sessões do `planejar` ficam em `loops/<nome>/.execucao/sessoes/`; a saída do vigia em
  `.execucao/vigia.log`.
- Testado no macOS (Apple Silicon). Windows e Linux compilam, mas não foram executados.

## Documentação (`docs/`)

- [`docs/telas/`](docs/telas): as telas desenhadas que serviram de base.
- [`docs/prompts/`](docs/prompts): prompts simples, em ordem, para recriar esta aplicação (comece por `00-LEIA-ME.md`).
  Em [`docs/prompts/telas/`](docs/prompts/telas) estão os prompts que geraram as telas.
