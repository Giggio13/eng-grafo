Passo **APLICAR A SPEC** do loop `{{LOOP}}`: etapa {{NUMERO}} de {{TOTAL}},
spec `{{PASTA_SPEC}}`.

Esta sessão começa com **contexto limpo** e implementa só uma parte da spec: o
**lote {{LOTE}}**, com estas tarefas do `tarefas.md`:

{{TAREFAS}}

- Antes de começar, leia `proposta.md` e `tarefas.md` e veja o que as sessões
  anteriores já fizeram (tarefas marcadas e `git status`/`git diff`). Não refaça
  o que está pronto.
- Implemente **só as tarefas deste lote**, na ordem, marcando cada uma como
  concluída (`- [x]`) no `tarefas.md` assim que terminar.
- Se uma tarefa estiver ambígua, escolha a solução mais próxima do que o código
  já faz e registre na `proposta.md` ("Decisões tomadas sem consulta").
- Se uma tarefa for inviável, reescreva-a no `tarefas.md` explicando o motivo e
  marque-a como concluída, em vez de parar.
- Ao terminar o lote, rode as verificações ligadas ao que mudou e corrija o que
  quebrar. A verificação completa roda depois, pelo devkit:

{{VERIFICACOES}}
