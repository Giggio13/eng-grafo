Crie em `tools/cli` o **devkit CLI**, uma ferramenta interna de desenvolvimento para terminal, com
Node 22+, TypeScript e React + Ink. Tudo em português. Leia `tools/FORMATO.md`: é o contrato que o
projeto segue (os dados ficam em `<repo>/.devkit/`).

Neste passo, a base: `bin/devkit.js`, utilitários (formatos de tempo e custo, JSON com gravação
atômica, processos, git), leitura do `.devkit/config.json` e comandos sem tela (`init`, `status`,
`--help`). Sem argumentos, abre a interface.
