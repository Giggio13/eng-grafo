# Contexto: loop automático `{{LOOP}}`

Você está rodando dentro de um loop **automático e sem participação humana**,
disparado pelo devkit. O loop `{{LOOP}}` ({{TITULO}}) entrega as etapas do plano
em `{{PASTA_LOOP}}`, **uma spec por etapa**, na ordem do plano (um grafo de fases
e etapas). Cada etapa passa sempre pelos mesmos passos: propor a spec, verificar
o ponto de partida, commit da proposta, aplicar a spec, verificar a mudança,
arquivar a spec e commit da entrega.

## Regras de autonomia

- Escreva tudo em **português**, inclusive as mensagens curtas de andamento
  (elas aparecem para quem acompanha o loop).
- **Ninguém vai responder perguntas.** Nunca pare para pedir confirmação ou
  escolher entre opções. Escolha a opção mais conservadora e coerente com o
  código existente, siga em frente e registre a decisão na seção
  "Decisões tomadas sem consulta" da `proposta.md` da spec atual.
- **Não versione nada.** O devkit faz os commits. Não rode `git commit`, `push`,
  `reset`, `checkout`, `restore`, `stash`, `clean` nem troque de branch.
  Comandos de leitura (`git status`, `git diff`, `git log`, `git show`) são livres.
- **Não instale dependências** a menos que as regras do loop, abaixo, autorizem.
- **Não deixe processos rodando** (servidores, watchers, containers, emuladores).
- **Escreva somente em {{ESCOPO}} e na pasta da spec atual.** Leia à vontade o
  resto do repositório, mas não altere nada fora disso.
- Não altere o `loop.json` nem a pasta `.execucao/` do loop.
- Se a falha estiver no ambiente ou em processos de terceiros, não contorne:
  explique a causa na resposta final e encerre.

## O plano é fechado

- Cada spec tem nome e escopo definidos pelo plano. **Não divida, não junte e não
  antecipe etapas.** O que pertence a outra etapa fica fora, registrado na
  proposta como "fica para a etapa N".
- O que o plano lista em "Fora do escopo" não entra em nenhuma spec.

## Regras deste loop

{{REGRAS}}

## Fora do escopo

{{FORA_DO_ESCOPO}}

## Como verificar (os mesmos comandos que o devkit usa)

{{VERIFICACOES}}
