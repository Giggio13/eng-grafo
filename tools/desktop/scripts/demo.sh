#!/bin/sh
# Monta um repositório de demonstração com loops em vários estados, rodados pelo
# Claude falso (tools/cli/scripts/claude-falso.mjs), e deploys de exemplo.
#
#   scripts/demo.sh [pasta-do-projeto]          (padrão: uma pasta temporária)
#   DEMO_AO_VIVO=1 scripts/demo.sh ...           deixa um loop executando no vigia
#
# Usa o executável já compilado (dotnet build). Não usa o Claude de verdade.
set -eu

DIR=$(cd "$(dirname "$0")/.." && pwd)
APP="$DIR/src/Devkit.Desktop/bin/Debug/net10.0/Devkit.Desktop"
[ -x "$APP" ] || { echo "compile antes: dotnet build $DIR/Devkit.Desktop.sln" >&2; exit 1; }
RAIZ=${1:-"$(mktemp -d)/financas-app"}
export DEVKIT_CLAUDE="$DIR/../cli/scripts/claude-falso.mjs"
export DEVKIT_FALSO_ATRASO=${DEVKIT_FALSO_ATRASO:-15}
export DEVKIT_ESPERA_MS=${DEVKIT_ESPERA_MS:-200}

mkdir -p "$RAIZ"
cd "$RAIZ"
git init -q -b main
git config user.name "Leonardo"
git config user.email "demo@example.com"
git config commit.gpgsign false

cat > README.md <<'EOF'
# financas-app

Projeto de demonstração do devkit (loops com o Claude falso).
EOF
mkdir -p .devkit specs-app-mobile
cat > .devkit/config.json <<'EOF'
{
  "testes": { "comando": "sh -c 'echo \"rodando 12 suítes\"; sleep 1; echo \"✓ core (212 testes)\"; echo \"✓ backend (148 testes)\"; echo \"412 testes passaram\"'", "pasta": "." },
  "deploy": {
    "ambientes": [
      { "id": "homologacao", "nome": "homologação", "confirmacao": "simnao" },
      { "id": "producao", "nome": "produção", "confirmacao": "codigo", "exigeBranch": "main" }
    ],
    "marcos": [
      { "id": "preparacao", "nome": "Preparação", "etapas": [
        { "id": "versao", "nome": "Versão", "comando": "echo \"versão 0.5.7 para {ambiente}\"; sleep 0.4" },
        { "id": "conferencia", "nome": "Conferência", "comando": "echo 'sem publicações no meio'; sleep 0.3" } ] },
      { "id": "builds", "nome": "Builds", "paralelo": true, "etapas": [
        { "id": "web", "nome": "web", "comando": "sleep 1.2; echo 'next build · 41 rotas'" },
        { "id": "admin", "nome": "admin", "comando": "echo 'warning: 2 páginas acima de 250 kB (/relatorios, /importar)'; sleep 0.9; echo '63 páginas'" },
        { "id": "backend", "nome": "backend", "comando": "sleep 0.6; echo 'tsc + esbuild'" } ] },
      { "id": "testes", "nome": "Testes", "paralelo": true, "etapas": [
        { "id": "core", "nome": "core", "comando": "sleep 0.5; echo '212 testes'" },
        { "id": "web-testes", "nome": "web", "comando": "sleep 0.8; if [ -n \"${DEMO_FALHAR:-}\" ]; then echo '✗ Filtro de período › inclui o último dia do mês'; echo '✗ Resumo mensal › soma receitas e despesas'; echo '5 de 180 testes falharam'; exit 1; fi; echo '180 testes'" },
        { "id": "admin-testes", "nome": "admin", "comando": "sleep 1.5; echo '74 testes'" } ] },
      { "id": "publicar", "nome": "Publicar", "etapas": [
        { "id": "firebase", "nome": "Firebase", "comando": "sleep 0.4; echo 'functions e regras publicadas'" },
        { "id": "vercel", "nome": "Vercel", "comando": "sleep 0.4; echo 'https://financas.example.com'", "opcional": true } ] }
    ]
  },
  "menu": [
    { "grupo": "Dados", "itens": [
      { "id": "migracoes", "nome": "migrações e ajustes", "descricao": "Migrações e ajustes de dados por ambiente", "palavras": ["banco", "db"],
        "itens": [
          { "id": "m-limite", "nome": "2026-10-19 contas-limite-credito", "comando": "echo 'aplicando contas-limite-credito'; sleep 0.5; echo ok", "etiqueta": { "texto": "pendente: produção", "cor": "yellow" } },
          { "id": "m-indice", "nome": "2026-10-17 indice-lancamentos-data", "comando": "echo 'aplicando indice'; echo ok", "etiqueta": { "texto": "pendente: produção", "cor": "yellow" } },
          { "id": "m-moeda", "nome": "2026-10-14 contas-moeda", "comando": "echo 'nada a fazer'", "etiqueta": { "texto": "✔ executado", "cor": "green" } }
        ] } ] },
    { "grupo": "Infraestrutura", "itens": [
      { "id": "administradores", "nome": "administradores", "descricao": "Convida, remove e redefine o 2FA de administradores", "comando": "echo 'admins: ana, leonardo, marina'" },
      { "id": "usuarios-de-teste", "nome": "usuários de teste", "descricao": "Cria e reseta contas para testes manuais", "comando": "echo 'conta qa-01 resetada'" },
      { "id": "service-account", "nome": "service account", "indisponivel": "Requer permissão de owner no projeto GCP" } ] }
  ]
}
EOF

# specs prontas do app-mobile: 4 fases (subpastas) com várias etapas
mk() { mkdir -p "specs-app-mobile/$1"; printf '# %s\n\n%s\n' "$3" "$4" > "specs-app-mobile/$1/$2.md"; }
mk 1-fundamentos 01-estrutura "Estrutura do projeto Expo" "Monorepo, Expo Router e lint."
mk 1-fundamentos 02-navegacao "Navegação base" "Abas e pilhas de navegação."
mk 1-fundamentos 03-tema "Tema e design tokens" "Cores, tipografia e espaçamentos."
mk 2-dados 01-autenticacao "Autenticação com biometria" "Login por biometria com fallback de PIN."
mk 2-dados 02-armazenamento "Armazenamento local" "SQLite com migrações."
mk 2-dados 03-lancamentos "Repositório de lançamentos" "CRUD e filtro por período."
mk 2-dados 04-sincronizacao "Sincronização offline" "Fila de operações com retry e backoff."
mk 3-telas 01-login "Login" "Tela de login."
mk 3-telas 02-inicio "Início" "Resumo do mês."
mk 3-telas 03-extrato "Extrato" "Lista de lançamentos com filtros."
mk 4-publicação 01-e2e "Testes E2E (Detox)" "Fluxos principais."
mk 4-publicação 02-lojas "Envio às lojas" "Build EAS e metadados."
git add -A
git commit -q -m "projeto inicial"

# loops ─────────────────────────────────────────────────────────────────────
ajustar() { node -e "const f='.devkit/loops/$1/loop.json';const fs=require('fs');const l=JSON.parse(fs.readFileSync(f));($2)(l);fs.writeFileSync(f,JSON.stringify(l,null,2))"; }

echo "▸ site-docs: objetivo → aprovado → concluído (com uma recuperação resolvida)"
"$APP" --planejar site-docs --objetivo "Site de documentação do app com guias de uso" --raiz . >/dev/null
ajustar site-docs "l=>{l.status='pendente';l.config.verificacoes=[{id:'guia',rotulo:'Guia publicado',comando:'test -f devkit-demo/recuperado.txt',pasta:'.'}];l.config.limites={correcoes:1}}"
"$APP" --vigia site-docs --raiz . >/dev/null || true

echo "▸ painel-admin: rascunho (plano aguardando aprovação)"
"$APP" --planejar painel-admin --objetivo "Painel administrativo para suporte: busca de usuários, reset de 2FA e auditoria" --raiz . >/dev/null

echo "▸ importador-ofx: falha no aplicar (DEVKIT_FALSO_FALHAR=aplicar)"
"$APP" --planejar importador-ofx --objetivo "Importar extratos OFX dos bancos" --raiz . >/dev/null
"$APP" --aprovar importador-ofx --raiz . >/dev/null
DEVKIT_FALSO_FALHAR=aplicar "$APP" --vigia importador-ofx --raiz . >/dev/null || true

echo "▸ relatorios: aguardando você (verificação sem acesso ao git remoto)"
"$APP" --planejar relatorios --objetivo "Relatórios mensais em PDF" --raiz . >/dev/null
ajustar relatorios "l=>{l.status='pendente';l.config.verificacoes=[{id:'remoto',rotulo:'Remoto',comando:'echo \"git@github.com: Permission denied (publickey).\" >&2; exit 128',pasta:'.'}];l.config.limites={correcoes:1}}"
"$APP" --vigia relatorios --raiz . >/dev/null || true

echo "▸ app-mobile: specs prontas, 5 etapas entregues e pausado"
"$APP" --de-specs app-mobile --pasta specs-app-mobile --titulo "App de finanças pessoais em React Native" --raiz . >/dev/null
ajustar app-mobile "l=>{l.config.limites={iteracoesPorExecucao:5};l.config.verificacoes=[{id:'tipos',rotulo:'Tipos',comando:'node -e \"process.exit(0)\"',pasta:'.'},{id:'testes',rotulo:'Testes',comando:'node -e \"console.log(\\'112 testes ok\\')\"',pasta:'.'}]}"
"$APP" --vigia app-mobile --raiz . >/dev/null || true
ajustar app-mobile "l=>{l.config.limites={}}"

# deploys ───────────────────────────────────────────────────────────────────
echo "▸ deploys"
"$APP" --deploy homologacao --raiz . >/dev/null || true
sleep 1
DEMO_FALHAR=1 "$APP" --deploy producao --raiz . >/dev/null || true
sleep 1
"$APP" --deploy homologacao --raiz . >/dev/null || true

if [ -n "${DEMO_AO_VIVO:-}" ]; then
  echo "▸ app-mobile: continuando no vigia destacado (Claude falso lento)"
  DEVKIT_FALSO_ATRASO=${DEMO_ATRASO_AO_VIVO:-900} nohup "$APP" --vigia app-mobile --raiz . > .devkit/loops/app-mobile/.execucao/vigia.log 2>&1 &
fi
echo "$RAIZ"
