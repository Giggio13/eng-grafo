#!/usr/bin/env node
/**
 * Imita o `claude -p --output-format stream-json` para testar o motor dos loops
 * sem gastar tokens. Lê a linha `[devkit] tarefa=<tipo> spec=<pasta>` do prompt,
 * emite eventos plausíveis e faz o trabalho mínimo de cada tarefa.
 *
 *   DEVKIT_CLAUDE=tools/cli/scripts/claude-falso.mjs devkit
 *
 * Variáveis: DEVKIT_FALSO_ATRASO (ms entre eventos, padrão 150),
 * DEVKIT_FALSO_FALHAR (tipo de tarefa que sempre termina com erro).
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const prompt = args[args.indexOf('-p') + 1] ?? '';
const meta = /\[devkit\] tarefa=(\S+) spec=(.*)$/m.exec(prompt);
const tarefa = meta?.[1] ?? 'desconhecida';
const spec = meta?.[2]?.trim() ?? '';
const atraso = Number(process.env.DEVKIT_FALSO_ATRASO ?? 150);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const emitir = (evento) => process.stdout.write(`${JSON.stringify(evento)}\n`);
let turnos = 0;
let id = 0;

async function ferramenta(name, input) {
  turnos++;
  const toolId = `toolu_${++id}`;
  emitir({ type: 'assistant', message: { content: [{ type: 'tool_use', id: toolId, name, input }] } });
  await espera(atraso);
  emitir({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: toolId, content: 'ok' }] } });
}

async function texto(text) {
  turnos++;
  emitir({ type: 'assistant', message: { content: [{ type: 'text', text }] } });
  await espera(atraso);
}

function fim(structured, result = 'pronto') {
  emitir({
    type: 'result',
    subtype: 'success',
    is_error: false,
    result,
    total_cost_usd: Math.round((0.05 + Math.random() * 0.4) * 100) / 100,
    num_turns: turnos,
    duration_ms: turnos * atraso,
    ...(structured ? { structured_output: structured } : {}),
  });
}

const tarefasPadrao = (titulo) => `# Tarefas · ${titulo}

## 1. Base

- [ ] 1.1 Criar a estrutura inicial
- [ ] 1.2 Escrever os tipos
- [ ] 1.3 Implementar o núcleo

## 2. Acabamento

- [ ] 2.1 Cobrir com testes
- [ ] 2.2 Ajustar mensagens
- [ ] 2.3 Atualizar a documentação
`;

const tituloDoPrompt = () => /\*\*([^*]+)\*\*\)?\.?\s*$/m.exec(prompt.split('\n').slice(0, 3).join('\n'))?.[1] ?? 'Etapa';

emitir({ type: 'system', subtype: 'init', session_id: `falso-${process.pid}` });
await espera(atraso);

if (process.env.DEVKIT_FALSO_FALHAR === tarefa) {
  await texto('Algo deu errado de propósito (DEVKIT_FALSO_FALHAR).');
  emitir({ type: 'result', is_error: true, result: `falha simulada em ${tarefa}`, total_cost_usd: 0.01, num_turns: turnos });
  process.exit(1);
}

switch (tarefa) {
  case 'planejar': {
    await ferramenta('Read', { file_path: 'README.md' });
    await ferramenta('Glob', { pattern: '**/*.ts' });
    await texto('Li a estrutura do projeto; montando as fases.');
    fim({
      titulo: /grande/i.test(prompt) ? 'App de finanças pessoais' : 'Loop de demonstração',
      regras: '- Siga o estilo do código existente.',
      foraDoEscopo: '- Deploy e infraestrutura.',
      escopo: [],
      prefixoCommit: 'feat(demo)',
      verificacoes: [{ rotulo: 'Sanidade', comando: 'node -e "process.exit(0)"', pasta: '.' }],
      fases: /grande/i.test(prompt)
        ? [
            { nome: 'Fundamentos', etapas: [
              { titulo: 'Estrutura do monorepo', assunto: 'estrutura-monorepo', descricao: 'Workspaces, tsconfig base e scripts.' },
              { titulo: 'Lint e testes', assunto: 'lint-e-testes', descricao: 'ESLint, Prettier e Vitest configurados.' },
              { titulo: 'Config. de ambiente', assunto: 'config-ambiente', descricao: 'Variáveis de ambiente validadas.' },
            ] },
            { nome: 'Dados', etapas: [
              { titulo: 'Esquema do banco', assunto: 'esquema-banco', descricao: 'Tabelas de contas e lançamentos.' },
              { titulo: 'Repo. de contas', assunto: 'repo-contas', descricao: 'Repositório de contas com testes.' },
              { titulo: 'Repo. de lançamentos', assunto: 'repo-lancamentos', descricao: 'Repositório de lançamentos com filtro por período.' },
              { titulo: 'Seeds de exemplo', assunto: 'seeds-exemplo', descricao: 'Dados de exemplo para desenvolvimento.' },
            ] },
            { nome: 'Telas', etapas: [
              { titulo: 'Tela de login', assunto: 'tela-login', descricao: 'Login com e-mail e senha.' },
              { titulo: 'Lista de lançamentos', assunto: 'lista-lancamentos', descricao: 'Lista com filtros.' },
              { titulo: 'Resumo mensal', assunto: 'resumo-mensal', descricao: 'Totais por categoria.' },
            ] },
            { nome: 'Entrega', etapas: [
              { titulo: 'Build de produção', assunto: 'build-producao', descricao: 'Build e variáveis de produção.' },
              { titulo: 'Documentação', assunto: 'documentacao', descricao: 'README e guia de uso.' },
            ] },
          ]
        : [
            {
              nome: 'Fundamentos',
              etapas: [
                { titulo: 'Estrutura inicial', assunto: 'estrutura-inicial', descricao: 'Cria a estrutura base.' },
                { titulo: 'Modelo de dados', assunto: 'modelo-de-dados', descricao: 'Define as entidades.' },
              ],
            },
            {
              nome: 'Telas',
              etapas: [{ titulo: 'Tela inicial', assunto: 'tela-inicial', descricao: 'Primeira tela.' }],
            },
          ],
    });
    break;
  }
  case 'propor':
  case 'antecipar': {
    const titulo = tituloDoPrompt();
    await ferramenta('Read', { file_path: 'README.md' });
    await texto(`Escrevendo a proposta de "${titulo}".`);
    fs.mkdirSync(spec, { recursive: true });
    const proposta = path.join(spec, 'proposta.md');
    if (!fs.existsSync(proposta))
      fs.writeFileSync(proposta, `# ${titulo}\n\nProposta gerada pelo Claude falso.\n\n## Decisões tomadas sem consulta\n`);
    await ferramenta('Write', { file_path: proposta });
    const tarefas = path.join(spec, 'tarefas.md');
    if (!fs.existsSync(tarefas)) fs.writeFileSync(tarefas, tarefasPadrao(titulo));
    await ferramenta('Write', { file_path: tarefas });
    fim({ titulo: titulo.toLowerCase(), comparacao: 'Ponto de partida conferido (Claude falso).' });
    break;
  }
  case 'tarefas': {
    await ferramenta('Read', { file_path: path.join(spec, 'proposta.md') });
    fs.writeFileSync(path.join(spec, 'tarefas.md'), tarefasPadrao('spec pronta'));
    await ferramenta('Write', { file_path: path.join(spec, 'tarefas.md') });
    fim({ titulo: 'implementa a spec pronta', comparacao: 'Spec pronta lida.' });
    break;
  }
  case 'aplicar': {
    const arquivo = path.join(spec, 'tarefas.md');
    const linhas = fs.readFileSync(arquivo, 'utf8').split('\n');
    let marcadas = 0;
    const saida = path.join(process.cwd(), 'devkit-demo', `${path.basename(spec)}.md`);
    fs.mkdirSync(path.dirname(saida), { recursive: true });
    for (let i = 0; i < linhas.length && marcadas < 3; i++) {
      const m = /^(\s*[-*] )\[ \] (.+)$/.exec(linhas[i]);
      if (!m) continue;
      await texto(`Implementando: ${m[2]}`);
      fs.appendFileSync(saida, `- ${m[2]}\n`);
      await ferramenta('Edit', { file_path: saida });
      await ferramenta('Bash', { command: 'node -e "process.exit(0)"' });
      linhas[i] = `${m[1]}[x] ${m[2]}`;
      fs.writeFileSync(arquivo, linhas.join('\n'));
      marcadas++;
    }
    fim(undefined, `${marcadas} tarefa(s) concluída(s)`);
    break;
  }
  case 'recuperar': {
    await ferramenta('Bash', { command: 'git status --short' });
    // a demonstração de recuperação usa a verificação `test -f devkit-demo/recuperado.txt`
    fs.mkdirSync(path.join(process.cwd(), 'devkit-demo'), { recursive: true });
    fs.writeFileSync(path.join(process.cwd(), 'devkit-demo', 'recuperado.txt'), 'ok\n');
    await ferramenta('Write', { file_path: 'devkit-demo/recuperado.txt' });
    await texto('Encontrei a causa e corrigi.');
    fim({ resolvido: true, causa: 'faltava o arquivo devkit-demo/recuperado.txt', oQueFez: 'criou devkit-demo/recuperado.txt', precisaPessoa: false, oQueFazer: '' });
    break;
  }
  default: {
    await ferramenta('Bash', { command: 'git diff --stat' });
    await texto('Corrigido.');
    fim(undefined);
  }
}
