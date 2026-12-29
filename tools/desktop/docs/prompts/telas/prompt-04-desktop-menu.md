Quero que você desenhe a página inicial de uma aplicação desktop moderna e bonita: uma central de ferramentas internas de desenvolvimento. Ela reúne num só lugar processos automáticos com IA (os "loops", que executam um plano em grafo de fases e etapas), testes integrados, migrações de dados, deploy e administração. A página inicial funciona como o menu da aplicação, mas não deve parecer uma lista seca: é um painel de entrada que já mostra o que está acontecendo.

Estrutura:

- BARRA LATERAL fixa com a marca da ferramenta (logo com degradê laranja → coral → rosa → roxo), a versão e a navegação por grupos:
  - Desenvolvimento: Loops · Novo loop · Testes integrados
  - Dados: Migrações e ajustes (com contador de pendentes)
  - Infraestrutura: Deploy · Administradores · Usuários de teste · Service account
  - Configuração: Status
  No rodapé da lateral: pasta do projeto e branch atual do git.
- BUSCA GLOBAL no topo (estilo command palette, com ⌘K), que encontra qualquer ação pelo nome, pela descrição ou por palavras-chave ("infra deploy", "loop", "2fa").
- ÁREA PRINCIPAL (a "home"):
  - Em destaque, os loops em execução: card com nome, status (executando / aguardando pessoa / pausado), progresso por fase em mini-barras, etapa e passo atuais e um botão "Abrir". Se algum loop estiver aguardando uma pessoa, ele sobe para o topo com uma faixa magenta dizendo o que fazer.
  - Último deploy de cada ambiente (homologação e produção): versão, quando, quem, resultado e um atalho "Novo deploy".
  - Migrações de dados: quantas estão executadas em todos os ambientes e quantas faltam, com etiquetas "✔ executado" / "pendente: produção".
  - Últimos testes integrados: passou/falhou, duração e um link para o relatório.
  - Grade de "ações rápidas" com ícone, nome e descrição de uma linha para cada funcionalidade. Itens indisponíveis aparecem apagados com o motivo no tooltip.
- Clicar em qualquer item leva para a tela da funcionalidade. As telas de execução do grafo e de deploy são desenhadas em outros prompts; aqui basta deixar os pontos de entrada claros e coerentes com elas.

Estilo: ferramenta de desenvolvedor, moderna e limpa, tema escuro como padrão e uma variante clara. Tipografia sans para a interface e mono para versões, branches e nomes técnicos. Cores com significado consistente com as outras telas: verde ok, azul-ciano em execução, âmbar aviso/pausado, vermelho falha, magenta aguardando pessoa, cinza secundário. Informação densa, mas com hierarquia clara.

Use dados de exemplo realistas: um loop "app-mobile" executando na fase 2, um loop aguardando uma pessoa, o deploy de produção feito há 2 horas, 3 migrações pendentes em produção. Entregue a tela navegável e os componentes separados (Lateral, Busca, CardDeLoop, CardDeDeploy, AcaoRapida), porque depois vou portar isso para um app real.
