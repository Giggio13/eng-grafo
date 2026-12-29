Quero que você desenhe a tela de deploy de uma aplicação desktop moderna: a tela em que a pessoa dispara e acompanha a publicação da aplicação em homologação ou produção. Precisa transmitir segurança: quem bate o olho sabe na hora em que ponto o deploy está, o que está rodando e se algo deu errado.

Como o deploy funciona: é uma sequência de ETAPAS, algumas em paralelo, agrupadas em MARCOS:
- Preparação: Versão 0.5.7 · Merge feat/x → main · Conferência (sem publicações de outras pessoas no meio do caminho)
- Builds: um por projeto (web, admin, backend…), cada um com subetapas
- Testes: um por pacote; se falhar, mostra os testes que quebraram
- Firebase: segredos · deploy das functions e regras · apagar functions removidas do código
- Push: push de main · volta para a branch de origem
- Vercel: build na Vercel, acompanhado até o fim

Cada etapa tem estado (pendente, executando, ok, falhou, pulada), início, duração e um detalhe opcional ("2/5 projetos", "aguardando a Vercel").

Telas e estados:

1. PREPARAR O DEPLOY
   - Escolha do ambiente (homologação / produção) em cards grandes, cada um com a versão publicada hoje e quando.
   - Resumo do que vai entrar: branch, versão atual → nova, lista de commits e quais projetos mudaram.
   - Opções: quais testes rodar.
   - Confirmação: em homologação, um botão; em produção, a pessoa digita um código exibido na tela (o botão só libera depois).

2. DEPLOY EM ANDAMENTO (a tela principal)
   - Topo: ambiente em destaque (produção com um tom de alerta discreto), versão, barra de progresso geral, "7 de 12 etapas", cronômetro e o que roda agora.
   - Pipeline visual: os marcos como blocos conectados da esquerda para a direita (Preparação → Builds → Testes → Firebase → Push → Vercel), cada um com estado por cor e ícone. As etapas paralelas aparecem lado a lado dentro do marco. O bloco ativo anima suavemente.
   - Ao clicar num marco ou etapa, um painel lateral mostra as subetapas, duração, comando executado e o log ao vivo daquela etapa.
   - Console embaixo, recolhível, com o log completo, filtro por nível, busca e rolagem automática que pode ser pausada.

3. DESFECHO
   - Sucesso: banner verde com versão, duração total, link do site publicado e o commit.
   - Sucesso com avisos: banner âmbar com a lista dos avisos.
   - Falha: banner vermelho com a etapa que falhou, a mensagem principal, os testes que quebraram (se for o caso), as etapas seguintes marcadas como puladas e um botão "Abrir log completo".

4. (opcional) HISTÓRICO: lista dos últimos deploys por ambiente, com versão, quem fez, duração, resultado e uma mini-pipeline colorida de cada um.

Estilo: o mesmo da página inicial e da tela do grafo. Ferramenta de desenvolvedor moderna e limpa, tema escuro como padrão e variante clara, sans na interface e mono em logs, versões, commits e comandos. Cores: verde ok, azul-ciano executando, âmbar aviso, vermelho falha, cinza pendente/pulado.

Use dados de exemplo realistas: um deploy de produção no meio dos testes, com builds concluídos e um build na Vercel ainda pendente; e uma variação com falha num teste do pacote "web". Entregue as telas navegáveis e os componentes separados (SeletorDeAmbiente, Pipeline, Marco, PainelDaEtapa, Console, BannerDeDesfecho), porque depois vou portar isso para um app real.
