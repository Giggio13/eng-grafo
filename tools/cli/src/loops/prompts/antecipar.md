Passo **PROPOSTA ANTECIPADA** do loop `{{LOOP}}`: enquanto a etapa {{ATUAL}} é
implementada por outra sessão, você escreve a spec da **próxima** etapa,
{{NUMERO}} de {{TOTAL}} (fase {{FASE}}: **{{TITULO}}**).

O que o plano diz desta etapa:

> {{DESCRICAO}}

Escreva **somente** na pasta `{{PASTA_SPEC}}`: `proposta.md` (comece com
`# {{TITULO}}`, termine com `## Decisões tomadas sem consulta`) e `tarefas.md`
(grupos `## N. nome` e tarefas `- [ ] N.M descrição`, entre 4 e 30).

O código está mudando enquanto você escreve (a etapa {{ATUAL}} ainda não foi
entregue): baseie-se no que já está pronto e no plano. Quando chegar a vez desta
etapa, a proposta será revisada contra o que a etapa {{ATUAL}} entregou.

Responda com:
- `titulo`: frase curta para a mensagem de commit da entrega;
- `comparacao`: 3 a 6 linhas com o que você observou do ponto de partida.
