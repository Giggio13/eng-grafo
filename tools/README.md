# tools · devkit

Duas versões da mesma ferramenta interna de desenvolvimento, construídas a partir das telas e prompts do
`telas.zip` e dos padrões dos CLIs de referência (`ecommerce-jaja/apps/cli` e `formacaodev/plataforma/apps/cli`):

| pasta | o quê | stack |
| --- | --- | --- |
| [`cli/`](cli) | interface de terminal | Node 22+, TypeScript, React 19 + [Ink](https://github.com/vadimdemedes/ink) 7 |
| [`desktop/`](desktop) | aplicação desktop multiplataforma | .NET 10, [Avalonia UI](https://avaloniaui.net) 12, MVVM |
| [`FORMATO.md`](FORMATO.md) | o contrato entre as duas | formato em disco + semântica do motor |

## A ideia: engenharia de loop + grafo

Um **loop** entrega um objetivo grande sem participação humana, seguindo um **grafo** bem definido:

```
plano ─▶ FASES ─▶ ETAPAS (uma spec cada) ─▶ ITERAÇÃO com 7 passos fixos
                                            Propor a spec
                                            Verificar ponto de partida   (build, lint, tipos, testes)
                                            Commit da proposta
                                            Aplicar a spec               (lotes de tarefas, sessões novas)
                                            Verificar a mudança          (+ correções pelo Claude)
                                            Arquivar a spec
                                            Commit da entrega
```

- O plano vem de **um objetivo** (o Claude estuda o repositório e propõe fases e etapas; você aprova) ou de
  **specs prontas** (uma pasta de `.md`, cada arquivo uma etapa).
- Cada passo tem uma **pós-condição** conferida pela ferramenta. Quando um passo falha, uma sessão de
  **recuperação** do Claude tenta corrigir, e é a pós-condição — não a resposta do agente — que decide se
  resolveu. O que só uma pessoa resolve vira **aguardando você**, com o que fazer.
- Enquanto uma etapa é implementada, a spec da próxima já é escrita **em paralelo**.
- Tudo roda num **vigia** em segundo plano: fechar a interface não para o loop; continuar retoma do passo
  exato em que parou.

As duas interfaces também trazem o **deploy** em marcos (etapas em paralelo, confirmação por código em
produção, desfecho com avisos/falha), os testes integrados, itens do projeto declarados em
`.devkit/config.json` e o status do ambiente.

## Interoperabilidade

As duas versões gravam e leem `<repo>/.devkit/` no mesmo formato. Dá para criar um loop no terminal,
acompanhá-lo no desktop, pausar de qualquer uma, e ver o histórico de deploys nas duas.

## Começar rápido

Da raiz do repositório ou da pasta `tools/` (funciona em Linux, macOS e Windows):

```bash
npm run cli                          # interface de terminal, em tela cheia
npm run desktop                      # aplicação desktop
```

O projeto aberto é a raiz do repositório (o topo do git; sem git, a pasta acima que já tem `.devkit/`),
mesmo chamando de dentro de `tools/`. Para abrir
outro projeto: `npm run cli -- --raiz ../meu-app` ou `npm run desktop -- --raiz ../meu-app`. Na
primeira vez, `npm run cli` instala as dependências do CLI sozinho; o desktop precisa do .NET SDK 10
(o `dotnet run` compila e restaura os pacotes). Os demais argumentos vão para a aplicação
(`npm run cli -- loops:status --loop=x`).

Sem gastar tokens (um Claude falso imita o `claude -p` e faz o trabalho mínimo de cada passo):

```bash
export DEVKIT_CLAUDE=$PWD/tools/cli/scripts/claude-falso.mjs
```

Detalhes de cada uma nos READMEs: [`cli/README.md`](cli/README.md) · [`desktop/README.md`](desktop/README.md).
