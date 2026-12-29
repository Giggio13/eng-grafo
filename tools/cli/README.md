# devkit · CLI

A central de ferramentas do projeto no terminal, feita com [Ink](https://github.com/vadimdemedes/ink)
(React para terminal). O coração é o **loop**: um processo longo e automático em que o Claude Code
implementa um objetivo **etapa por etapa, seguindo um grafo** de fases → etapas → passos fixos, com
verificações, recuperação de falhas e commits automáticos. Junto vêm o deploy em marcos (com etapas em
paralelo), testes integrados, itens do projeto declarados em configuração e o status do ambiente.

A versão desktop (.NET + Avalonia) está em [`../desktop`](../desktop). As duas leem e gravam o
**mesmo formato** em `.devkit/` (veja [`../FORMATO.md`](../FORMATO.md)): um loop criado aqui aparece lá,
e vice-versa.

## Uso

```bash
cd tools/cli
npm install
npm run dev                      # abre a interface (no projeto da pasta atual)
```

Para usar em outro projeto, rode de dentro dele (a raiz é o topo do repositório git):

```bash
node /caminho/para/tools/cli/bin/devkit.js
```

ou `npm link` dentro de `tools/cli` e depois só `devkit`. `npm run build` gera `dist/` (o `bin/` usa o
build quando ele existe; senão roda o fonte com `tsx`).

Precisa de Node 22+, `git` e do [Claude Code](https://docs.claude.com/claude-code) (`claude`) no `PATH`.

A interface ocupa **o terminal inteiro**: detecta a largura e a altura reais (e acompanha quando a
janela muda de tamanho), estica as molduras de ponta a ponta e dá a altura que sobra para a área
principal de cada tela (a lista do menu, o plano e a atividade do agente, o log, as etapas do deploy).
Quando algo não cabe, a lista rola em volta do item selecionado. Abaixo de 80 colunas o painel do loop
usa o layout compacto; de 125 colunas em diante a lateral do plano fica mais larga. Da pasta `tools/`
também dá para abrir com `npm run cli`.

### Sem tela (scripts e CI)

```bash
devkit init                                      # cria .devkit/config.json de exemplo
devkit status                                    # confere ferramentas e configuração
devkit loops                                     # lista os loops
devkit loops:new --nome=app-mobile --objetivo="App de finanças com login, contas e lançamentos"
devkit loops:new --nome=entregas --specs=docs/specs   # de specs prontas (já nasce aprovado)
devkit loops:approve --loop=app-mobile
devkit loops:start --loop=app-mobile             # sobe o vigia em segundo plano
devkit loops:status --loop=app-mobile
devkit loops:log --loop=app-mobile --seguir
devkit loops:pause --loop=app-mobile             # ao fim do passo atual (de novo: cancela)
devkit loops:stop --loop=app-mobile              # para agora; continua do mesmo passo depois
devkit deploy --ambiente=homologacao --yes
```

## Como o loop funciona (engenharia de loop + grafo)

```
LOOP ── FASE 1 ── etapa 1 ─┐
     │        └── etapa 2 ─┤   cada etapa = uma iteração, sempre com os mesmos 7 passos:
     ├── FASE 2 ── etapa 3 ─┤
     │        └── …        ─┘   Propor a spec → Verificar ponto de partida → Commit da proposta
     └── …                      → Aplicar a spec → Verificar a mudança → Arquivar a spec → Commit da entrega
```

1. **Plano.** De um **objetivo** (o Claude lê o repositório, só leitura, e devolve fases, etapas, escopo,
   prefixo de commit e comandos de verificação; o loop nasce como **rascunho** e você aprova) ou de
   **specs prontas** (uma pasta de `.md`: cada arquivo é uma etapa; subpastas viram fases; checklists
   `- [ ]` viram as tarefas).
2. **Iteração.** Para cada etapa, os 7 passos rodam em ordem. Cada sessão do Claude é **nova** (sem
   memória acumulada): o que passa de uma para outra fica em arquivo (a spec `proposta.md` +
   `tarefas.md`, o código, o `loop.json`).
3. **Aplicar** roda em lotes de tarefas (uma sessão por lote) até todas estarem marcadas `[x]`.
   Enquanto isso, uma sessão **em paralelo** já escreve a spec da próxima etapa (proposta antecipada).
4. **Verificações** (build, lint, tipos, testes) rodam antes e depois. Falhou: repete uma vez (falha
   intermitente) e, se continuar, o Claude corrige (até `correcoes`).
5. **Recuperação.** Se um passo falha, abre uma sessão do Claude focada no erro. Quem decide se resolveu
   é a **pós-condição do passo**, conferida pelo devkit (tarefas marcadas, verificações passando, spec
   arquivada…). Resolvido: o passo fica `aviso · recuperado`. Precisa de uma pessoa (login,
   credencial, decisão): o loop fica **aguardando você**, com o que fazer.
6. **Commits restritos** ao escopo do loop + pasta do loop, com o trailer `Loop: <nome>`.
7. **Segundo plano.** Iniciar sobe um **vigia** destacado do terminal: fechar a interface não para o
   loop. A interface só lê `agora.json`, `eventos.jsonl` e `loop.json` (a cada 1 s).

Os limites ficam em `config.limites` no `loop.json` (`tentativasPorPasso`, `recuperacoesPorIteracao`,
`correcoes`, `continuacoes`, `tarefasPorSessao`, `sessaoMin`, `sessaoOciosaMin`, `comandoMin`,
`iteracoesPorExecucao`); o modelo em `config.modelo`. Os prompts ficam em `src/loops/prompts/*.md`.

## As telas

| Tela | O que tem | Teclas |
| --- | --- | --- |
| **Menu** | logo em degradê, pasta e branch, grupos (Desenvolvimento, Dados, Infraestrutura, Configuração), busca ao digitar (nome, descrição e palavras-chave, sem acento: "infra deploy"), itens indisponíveis apagados com o motivo, resumo vivo dos loops (`▶ 1 executando · ⚑ 1 aguardando`), submenus com trilha | `↑↓` `enter` · `esc` limpa a busca, volta do submenu e, no menu principal, fecha a ferramenta (ou o item "sair") |
| **Loops** | todos os loops, executando/aguardando primeiro, com mini-barras por fase, tempo, custo | `enter` `n` |
| **Painel do loop** | status, tempo, custo, fase e barra geral; à esquerda o plano (fases e etapas com marcador); no centro a etapa com os 7 passos (duração, custo, `2× · recuperado`, barra de tarefas do Aplicar), a atividade do agente e o que roda em paralelo; faixa "precisa de você". Em 80 colunas a lateral vira uma linha `✔ Fundamentos 3/3 · ▶ Dados 2/4` | `i` iniciar/continuar · `p` pausar · `x` parar · `l` logs · `d` detalhes · `↑↓` etapas · `enter` abrir etapa · `a`/`D` aprovar/descartar rascunho |
| **Detalhe / logs** | tentativas, sessões do agente (duração, custo, turnos), recuperações (erro, causa, ação, resolvida), log rolável com nível colorido | `1-8` níveis · `/` busca · `n` próxima · `t` passo · `f` seguir |
| **Novo loop** | nome, origem (objetivo ou specs), objetivo em várias linhas, planejamento ao vivo | `ctrl+d` planeja |
| **Deploy** | confirmar (sim/não; produção pede um código), painel "num relance" (barra, `N de M etapas`, cronômetro, `agora: …`, marcos), etapas com subetapas e guia `╭│╰` das paralelas, visor do log com abas, desfecho verde/amarelo/vermelho com avisos e o caminho do log | `l` log em tela cheia · `tab` trocar log · `c` cancelar · `r` novo |
| **Histórico de deploys**, **Status**, **comandos do projeto** (testes integrados, itens do `config.json`) | | |

Para ver as telas renderizadas sem abrir o terminal, `FORCE_COLOR=3 npx tsx scripts/capturar.tsx` monta
um projeto de demonstração, roda um loop e deploys de verdade com o Claude falso e grava cada tela em
`capturas/index.html` (fora do git).

Nenhuma tecla de letra fecha a ferramenta (digitar uma busca com "q" não sai): `esc` volta uma tela e, no
menu principal, sai. Também dá para sair pelo item "sair" do menu.

Cores com significado em todas as telas: verde ok/entregue, ciano executando, amarelo aviso/pausado,
vermelho falha, magenta aguardando uma pessoa, cinza pendente/pulado.

## `.devkit/config.json`

Opcional. Liga os testes integrados, o deploy e itens extras do menu (`devkit init` cria um exemplo).
Formato completo em [`../FORMATO.md`](../FORMATO.md#configjson).

## Estrutura

```
bin/devkit.js            entrada (dist/ se existir; senão src/ com tsx)
src/
  main.tsx               argumentos → modo sem tela ou interface
  headless.ts            comandos sem tela (loops:*, deploy, init, status, vigia)
  projeto.ts config.ts status.ts args.ts
  util/                  formato, arquivos (JSON atômico), processo (spawn com grupo, timeout, ocioso), git
  loops/                 o motor (sem Ink)
    tipos.ts             loop.json, agora.json, eventos
    loops.ts             pasta do loop, leitura/gravação, plano.md, specs prontas
    planejador.ts        objetivo → plano (sessão só de leitura)
    vigia.ts             o processo em segundo plano
    iteracao.ts          os passos, tentativas, recuperação, retomada
    passos.ts            os 7 passos e as pós-condições
    verificacoes.ts      comandos de verificação + correções pelo Claude
    claude.ts            claude -p (stream-json), novas tentativas, limite de uso, ociosidade
    monitor.ts           agora.json + eventos.jsonl
    controle.ts          iniciar, pausar, parar, aprovar, descartar
    prompts/*.md         o que o Claude recebe em cada passo
  deploy/execucao.ts     marcos, etapas em paralelo, registro e log
  ui/                    App (navegação), moldura, tema, comum
    menu/ loops/ deploy/ TelaComando TelaStatus
scripts/claude-falso.mjs imita o claude -p (testes e demonstração, sem gastar tokens)
scripts/capturar.tsx     gera capturas/ (telas renderizadas, fora do git)
test/                    motor de ponta a ponta (com o Claude falso), deploy, busca, formatos
```

## Testes

```bash
npm test             # node --test: motor de ponta a ponta com o Claude falso, deploy, busca, formatos,
                     # e cada tela ocupando exatamente 80×24, 120×40 e 200×60
npm run check-types
```

Para experimentar o loop inteiro sem gastar tokens:

```bash
DEVKIT_CLAUDE=$PWD/scripts/claude-falso.mjs npm run dev
```

Variáveis: `DEVKIT_RAIZ` (raiz do projeto), `DEVKIT_CLAUDE` (executável do Claude; `.js`/`.mjs` roda com
node), `DEVKIT_FALSO_ATRASO` (ms entre eventos do Claude falso), `DEVKIT_FALSO_FALHAR` (tipo de tarefa que
o Claude falso faz falhar), `DEVKIT_ESPERA_MS` (espera entre novas tentativas de sessão).

## Documentação (`docs/`)

- [`docs/telas/`](docs/telas): as telas desenhadas que serviram de base.
- [`docs/prompts/`](docs/prompts): prompts simples, em ordem, para recriar esta aplicação (comece por `00-LEIA-ME.md`).
  Em [`docs/prompts/telas/`](docs/prompts/telas) estão os prompts que geraram as telas.
