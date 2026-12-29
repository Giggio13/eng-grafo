# Tarefas: Design system e telas de referência

## 1. Ponto de partida

- [x] 1.1 Confirmar se existe `projeto-web/design/handoff/`; se existir, usá-lo como fonte dos tokens e do inventário de telas em todas as tarefas abaixo
- [x] 1.2 Criar `projeto-web/design/README.md` com propósito, regra de precedência do handoff, origem da referência (handoff ou definida sem ele) e índice dos arquivos

## 2. Tokens

- [x] 2.1 Escrever em `tokens.md` as cores: escala de cinzas, primária, semânticas com fundo suave e tokens semânticos de superfície/texto/borda/foco
- [x] 2.2 Escrever em `tokens.md` a tipografia (famílias, escala de tamanhos, pesos, alturas de linha) e os estilos de texto nomeados (títulos, corpo, legenda)
- [x] 2.3 Escrever em `tokens.md` espaçamento, raios, sombras, breakpoints, larguras de layout, z-index e movimento (durações e easing)
- [x] 2.4 Escrever em `tokens.md` a paleta do gráfico (`--color-chart-1` a `--color-chart-4`) e as cores de grade e eixos
- [x] 2.5 Calcular a razão de contraste de cada par texto/fundo e registrar a tabela em `tokens.md`, todos ≥ 4,5:1 (ou ≥ 3:1 para texto grande e elementos de UI)
- [x] 2.6 Conferir que não há nome de token duplicado em `tokens.md`

## 3. Componentes base

- [x] 3.1 Especificar em `componentes.md` Button (primário, secundário, fantasma, perigo; tamanhos; estados incluindo carregando) e Spinner
- [x] 3.2 Especificar Input e Label/FormField (rótulo, ajuda, erro, desabilitado, foco, `aria-describedby`)
- [x] 3.3 Especificar Card, Avatar (iniciais) e Alert (sucesso, erro, aviso, info; `role` adequado)
- [x] 3.4 Especificar Dropdown/Menu (gatilho, itens, separador, item de perigo, navegação por teclado, Esc fecha) e Table (cabeçalho, linhas, badge de status, estado vazio)
- [x] 3.5 Especificar os blocos de apoio das telas: logo/monograma e cabeçalho de página

## 4. Telas públicas

- [x] 4.1 Escrever `telas/01-landing.md`: header com Entrar/Criar conta, hero, seção de recursos genéricos e rodapé, com wireframes desktop e mobile
- [x] 4.2 Escrever `telas/02-login.md`: card centralizado, campos, textos, erros de validação e da api, estado de carregamento e link para registro
- [x] 4.3 Escrever `telas/03-registro.md`: e-mail, senha e confirmação, regra de 8 caracteres, erro de e-mail já cadastrado e link para login

## 5. Telas privadas

- [x] 5.1 Escrever `telas/04-layout-privado.md`: top bar com logo, navegação Dashboard/Perfil, item ativo e dropdown do usuário (e-mail, Perfil, Sair), comportamento abaixo de `md`
- [x] 5.2 Escrever `telas/05-perfil.md`: cards independentes "E-mail" e "Senha" (atual, nova, confirmação), textos de sucesso e erro com Alert
- [x] 5.3 Escrever `telas/06-dashboard.md`: 4 cards de métricas, gráfico de área de 30 dias, tabela de registros recentes e lista de atividades, com os valores ilustrativos e o grid responsivo

## 6. Verificação

- [x] 6.1 Conferir por busca que todo token `--*` citado em `componentes.md` e `telas/*.md` existe em `tokens.md`
- [x] 6.2 Conferir que cada tela tem rota, wireframes desktop e mobile, textos em português, estados, responsividade e acessibilidade
- [x] 6.3 Conferir que nenhuma tela exibe função fora do escopo (recuperação de senha, login social, tema escuro, upload de avatar)
- [x] 6.4 Conferir que `projeto-web/` contém apenas `design/` e que nada fora dela e da pasta da spec foi alterado
