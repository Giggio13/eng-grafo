import { lerArgumentos } from './args.js';
import { executarSemTela } from './headless.js';
import { mensagemDeErro } from './util/formato.js';

const argumentos = lerArgumentos(process.argv.slice(2));

try {
  const codigo = await executarSemTela(argumentos);
  if (codigo !== undefined) process.exit(codigo);
  const { abrirInterface } = await import('./ui/App.js');
  await abrirInterface();
} catch (erro) {
  process.stderr.write(`devkit: ${mensagemDeErro(erro)}\n`);
  process.exit(1);
}
