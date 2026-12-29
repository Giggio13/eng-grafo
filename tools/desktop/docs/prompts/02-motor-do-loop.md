Implemente o **motor** seguindo `tools/FORMATO.md`: plano em fases e etapas (de um objetivo ou de specs
prontas), os 7 passos de cada etapa com as pós-condições, sessões `claude -p` com stream-json,
recuperação de falhas, proposta da próxima etapa em paralelo, pausar/parar, o deploy e o status.

O loop roda num **vigia**: o mesmo executável com `--vigia <nome> --raiz <pasta>`, sem janela,
lançado destacado para fechar a janela não parar o loop. Para testar sem gastar tokens, use o Claude
falso do CLI (`DEVKIT_CLAUDE=tools/cli/scripts/claude-falso.mjs`).
