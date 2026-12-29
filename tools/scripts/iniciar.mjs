#!/usr/bin/env node
/**
 * Abre o CLI ou o desktop, em Linux, macOS e Windows.
 *
 *   npm run cli                       projeto = a pasta de onde o npm foi chamado
 *   npm run desktop -- --raiz ../app  outro projeto
 *
 * Na primeira vez instala o que falta (npm install no CLI; o dotnet restaura
 * sozinho no desktop). Os demais argumentos vão para a aplicação.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const tools = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const windows = process.platform === 'win32';
const [alvo, ...resto] = process.argv.slice(2);

// --raiz <pasta> (ou --raiz=<pasta>); sem ele, a pasta onde o npm foi chamado
let raiz = process.env.INIT_CWD || process.cwd();
const argumentos = [];
for (let i = 0; i < resto.length; i++) {
  const a = resto[i];
  if (a === '--raiz' && resto[i + 1]) raiz = resto[++i];
  else if (a.startsWith('--raiz=')) raiz = a.slice('--raiz='.length);
  else argumentos.push(a);
}
raiz = path.resolve(process.env.INIT_CWD || process.cwd(), raiz);

function falhar(mensagem) {
  process.stderr.write(`devkit: ${mensagem}\n`);
  process.exit(1);
}

/** Existe o executável no PATH? (npm e dotnet são .cmd/.exe no Windows) */
function existe(comando) {
  const r = spawnSync(comando, ['--version'], { stdio: 'ignore', shell: windows });
  return r.status === 0;
}

/** Roda e repassa o terminal (stdin/stdout/stderr), devolvendo o código de saída. */
function rodar(comando, args, opcoes = {}) {
  const filho = spawn(comando, args, { stdio: 'inherit', shell: windows, ...opcoes });
  // ctrl+c chega ao filho pelo terminal; o lançador só espera ele terminar
  for (const sinal of ['SIGINT', 'SIGTERM']) process.on(sinal, () => {});
  filho.on('error', (erro) => falhar(`não consegui executar ${comando}: ${erro.message}`));
  filho.on('exit', (codigo, sinal) => process.exit(codigo ?? (sinal ? 1 : 0)));
}

if (!fs.existsSync(raiz)) falhar(`a pasta do projeto não existe: ${raiz}`);

if (alvo === 'cli') {
  const cli = path.join(tools, 'cli');
  if (!fs.existsSync(path.join(cli, 'node_modules', 'ink'))) {
    process.stdout.write('Instalando as dependências do CLI (só na primeira vez)…\n');
    const r = spawnSync('npm', ['install', '--no-audit', '--no-fund'], { cwd: cli, stdio: 'inherit', shell: windows });
    if (r.status !== 0) falhar('npm install falhou em tools/cli');
  }
  // node direto (sem shell): o Ink recebe o terminal intacto em qualquer sistema
  rodar(process.execPath, [path.join(cli, 'bin', 'devkit.js'), ...argumentos], {
    cwd: raiz,
    shell: false,
    env: { ...process.env, DEVKIT_RAIZ: raiz },
  });
} else if (alvo === 'desktop') {
  if (!existe('dotnet')) falhar('o .NET SDK 10 não está instalado (https://dotnet.microsoft.com/download)');
  const projeto = path.join(tools, 'desktop', 'src', 'Devkit.Desktop', 'Devkit.Desktop.csproj');
  const args = ['run', '--project', projeto, '--', '--raiz', raiz, ...argumentos];
  rodar('dotnet', windows ? args.map((a) => (/\s/.test(a) ? `"${a}"` : a)) : args, { cwd: raiz });
} else {
  falhar('use "npm run cli" ou "npm run desktop"');
}
