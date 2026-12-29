Quero que você desenhe uma aplicação desktop moderna e bonita para acompanhar a execução de "loops": processos longos (horas ou dias) em que um agente de IA implementa um projeto de software etapa por etapa, sozinho, com verificações e commits automáticos. A tela precisa mostrar o processo inteiro de forma enxuta, mas bem descritiva: em dois segundos olhando, a pessoa sabe se está tudo bem, onde está e o que vem depois.

O modelo de dados:
- LOOP: nome, título, status (executando, aguardando pessoa, pausado, falhou, interrompido, concluído) e totais (tempo, custo em US$, iterações, sessões do agente, verificações, correções, recuperações, commits).
- FASES: grupos ordenados do plano (ex.: "Fundamentos", "Dados", "Telas", "Publicação"), cada uma com progresso entregues/total.
- ETAPAS: itens numerados dentro das fases. Cada etapa vira uma spec que é proposta, aplicada e arquivada. Estados: entregue, em andamento, falhou, pendente. As entregues guardam commit, duração, custo e o resumo de cada passo.
- ITERAÇÃO (a etapa em execução): passos fixos em sequência, que são Propor a spec → Verificar ponto de partida → Commit da proposta → Aplicar a spec → Verificar a mudança → Arquivar a spec → Commit da entrega. Cada passo tem situação (pendente, rodando, ok, aviso, falhou, pulado), duração, custo, tentativas e, se falhou, recuperações (erro, causa, o que o agente fez, se resolveu, se precisa de uma pessoa).
- AO VIVO: passo atual e há quanto tempo está nele, tarefas feitas/total no "Aplicar", atividades recentes do agente (ferramenta ou texto), sessões do agente (custo, turnos, duração), algo rodando em paralelo (a proposta da próxima etapa sendo escrita antecipadamente), aviso ou motivo de espera.
- LOGS: linhas com hora, nível (info, ok, aviso, erro, passo, claude, comando, saída) e texto.

Telas:

1. DASHBOARD DO LOOP (tela principal)
   - Topo: nome, status em destaque, progresso geral (ex.: 7 de 18 etapas, 39%), tempo decorrido, custo e ações (pausar/retomar, abrir logs).
   - Visualização do grafo: as fases como colunas ou trilhas, as etapas como nós conectados em sequência, com estado por cor e ícone. A etapa atual fica pulsando suavemente. Quero ver de relance o que já foi entregue, o que está rodando e o que falta.
   - Painel da etapa atual: os passos da iteração como um stepper horizontal ou vertical, com tempo e custo em cada um, o passo ativo animado, a barra de tarefas do "Aplicar" e um selo quando houve recuperação.
   - Feed curto das atividades do agente em tempo real.
   - Faixa de alerta bem visível quando o loop estiver "aguardando", dizendo exatamente o que a pessoa precisa fazer.
   - Cards pequenos de métricas: sessões, verificações, correções, recuperações (resolvidas/total), commits.

2. DETALHE DA ETAPA / LOGS
   - Linha do tempo dos passos, com as tentativas e recuperações aninhadas (erro → causa → correção → resolvido ou não).
   - Lista das sessões do agente, com custo, turnos e duração.
   - Visualizador de log estilo console, com filtro por nível, busca, rolagem automática que pode ser pausada e destaque de erros.
   - Para etapas já entregues: commit, duração e custo por passo.

3. (opcional) LISTA DE LOOPS: cards ordenados por status (executando primeiro, concluídos por último), cada um com seu mini-progresso por fase.

Estilo: visual de ferramenta de desenvolvedor, moderno, limpo, tema escuro como padrão e uma variante clara. Tipografia sans para a interface e mono para logs, nomes de spec e commits. Cores com significado consistente: verde entregue/ok, azul-ciano rodando, âmbar aviso/pausado, vermelho falha, magenta aguardando pessoa, cinza pendente. Densidade de informação alta, mas com hierarquia clara: nada de painel poluído.

Use dados de exemplo realistas (um loop "app-mobile" com 4 fases e 18 etapas, no meio da fase 2, com um passo de verificação que falhou uma vez e foi recuperado). Entregue as telas navegáveis e os componentes separados, porque depois vou portar isso para um app real.
