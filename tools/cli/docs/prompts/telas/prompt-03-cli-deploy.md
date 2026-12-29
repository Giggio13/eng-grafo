Quero que você desenhe a tela de deploy de uma ferramenta CLI interna, que depois vou implementar com Ink (React para terminal). É a tela que a pessoa fica olhando enquanto a aplicação é publicada em homologação ou produção. Pense em caixas, texto, cores ANSI e caracteres Unicode.

Como o deploy funciona: é uma sequência de ETAPAS, algumas rodando em paralelo. Por exemplo:
1. Versão 0.5.7 (sobe a versão)
2. Merge feat/x → main
3. Builds (um por projeto: web, admin, backend…), cada um podendo ter subetapas
4. Validações (lint, tipos)
5. Testes (um por pacote; se falhar, lista os testes que quebraram, até um limite, e "… e mais N no log")
6. Conferência: sem publicações de outras pessoas no meio do caminho
7. Segredos do Firebase
8. Firebase (deploy das functions e regras)
9. Apagar functions removidas do código
10. Push de main
11. Volta para a branch de origem
12. Build na Vercel (acompanhado até o fim)

Cada etapa tem um estado: pendente (○), executando (spinner), ok (✔), falhou (✘) ou pulada (–), além de duração e, às vezes, um detalhe curto ("2/5 projetos", "aguardando a Vercel").

Quero três estados da mesma tela:

1. ANTES DE COMEÇAR: um resumo do que vai acontecer (ambiente, branch, versão atual → nova, commits que entram) e uma confirmação. Em homologação é sim/não; em produção a pessoa precisa digitar um código de confirmação exibido na tela.

2. EM ANDAMENTO: o mais importante.
   - No topo, fixo, um painel "num relance": barra de progresso do todo, "7 de 12 etapas", cronômetro, uma linha "agora: Testes · web + Builds · admin" e os MARCOS em linha (builds ✔ · testes ▶ · firebase ○ · push ○ · vercel ○).
   - Embaixo, a lista das etapas com marcador, nome, detalhe e duração. Subetapas aparecem recuadas. Etapas em paralelo ficam visíveis ao mesmo tempo.
   - Um visor com as últimas linhas do log do comando em execução, que pode ser expandido em tela cheia com [l].

3. FIM: o painel do topo muda de cor e mostra o desfecho, que pode ser sucesso (verde), sucesso com avisos (amarelo, "2 aviso(s) abaixo") ou falha (vermelho, com a mensagem principal e onde falhou). Em caso de falha, as etapas depois dela ficam como puladas e aparece o caminho do log completo.

Restrições: caber em 100 colunas e se adaptar a 80. Mesma linguagem visual das outras telas da ferramenta (menu e painel do grafo): verde ok, ciano executando, amarelo aviso, vermelho erro, cinza pendente/pulado. Use dados de exemplo realistas, incluindo um teste que falhou numa variação da tela. Se puder, mostre o esqueleto dos componentes Ink (ProgressoDoDeploy, ListaDeEtapas, VisorDeLog, Confirmacao).
