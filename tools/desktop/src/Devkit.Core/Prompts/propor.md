Passo **PROPOR A SPEC** do loop `{{LOOP}}`: etapa {{NUMERO}} de {{TOTAL}}
(fase {{FASE}}: **{{TITULO}}**).

O que o plano diz desta etapa:

> {{DESCRICAO}}

Crie a spec da etapa na pasta `{{PASTA_SPEC}}` com dois arquivos:

1. `proposta.md`: o porquê, o que muda, o que fica de fora, as decisões de
   design e os critérios de aceite. Comece com `# {{TITULO}}`. Termine com a
   seção `## Decisões tomadas sem consulta` (pode ficar vazia).
2. `tarefas.md`: a lista de tarefas, em grupos `## N. nome do grupo`, cada tarefa
   uma linha `- [ ] N.M descrição curta e verificável`. Entre 4 e 30 tarefas,
   em ordem de execução. Inclua as tarefas de teste junto do que elas testam.

A spec cobre essa etapa inteira, nem mais nem menos. Se a pasta já tiver
arquivos (execução anterior interrompida ou proposta antecipada), revise e
complete em vez de recriar, conferindo contra o código atual.
Não altere código da aplicação neste passo.

Responda com:
- `titulo`: frase curta para a mensagem de commit da entrega (sem ponto final e
  sem prefixo como `feat:`);
- `comparacao`: 3 a 6 linhas com o que você observou do ponto de partida.
