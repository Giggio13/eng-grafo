import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToString } from 'ink';
import React from 'react';
import stringWidth from 'string-width';
import stripAnsi from 'strip-ansi';
import { CONFIG_EXEMPLO, criarConfigExemplo } from '../src/config.js';
import { executarDeploy } from '../src/deploy/execucao.js';
import { aprovar } from '../src/loops/controle.js';
import { planejarLoop } from '../src/loops/planejador.js';
import { executarVigia } from '../src/loops/vigia.js';
import { App, type Tela } from '../src/ui/App.js';
import { dimensoesFixas } from '../src/ui/hooks.js';
import { repositorio } from './apoio.js';

void React;

test('cada tela ocupa exatamente o terminal (largura e altura) em vários tamanhos', async () => {
  const { projeto } = repositorio();
  criarConfigExemplo(projeto);
  await planejarLoop(projeto, 'tela', 'Um app (plano grande)');
  aprovar(projeto, 'tela');
  await executarVigia(projeto, 'tela');
  const deploy = await executarDeploy(projeto, CONFIG_EXEMPLO.deploy!, CONFIG_EXEMPLO.deploy!.ambientes[0]);
  const telas: Tela[] = [
    { tipo: 'menu' },
    { tipo: 'menu', submenu: 'migracoes' },
    { tipo: 'loops' },
    { tipo: 'loop', nome: 'tela' },
    { tipo: 'logs', nome: 'tela' },
    { tipo: 'logs', nome: 'tela', etapa: 1, passo: 'aplicar' },
    { tipo: 'novoLoop' },
    { tipo: 'deploy', ambiente: 'homologacao' },
    { tipo: 'deploy', ambiente: 'homologacao', registro: deploy },
    { tipo: 'deploys' },
    { tipo: 'status' },
  ];
  for (const [cols, rows] of [
    [80, 24],
    [120, 40],
    [200, 60],
  ]) {
    dimensoesFixas.cols = cols;
    dimensoesFixas.rows = rows;
    for (const tela of telas) {
      const linhas = stripAnsi(renderToString(<App projeto={projeto} inicial={[tela]} />, { columns: cols })).split('\n');
      const nome = `${tela.tipo}${'submenu' in tela && tela.submenu ? `/${tela.submenu}` : ''} em ${cols}×${rows}`;
      assert.equal(linhas.length, rows, `${nome}: ${linhas.length} linhas`);
      const larga = linhas.find((l) => stringWidth(l) > cols);
      assert.equal(larga, undefined, `${nome}: linha mais larga que a tela`);
      // a moldura vai de ponta a ponta: a primeira linha começa em ╭ e termina em ╮ na última coluna
      if (tela.tipo !== 'deploy' || !('registro' in tela)) assert.equal(stringWidth(linhas[0].trimEnd()), cols, `${nome}: moldura não ocupa a largura`);
      // o menu usa sempre o logo grande (a lista rola embaixo), com ou sem busca
      if (tela.tipo === 'menu') assert.ok(linhas.some((l) => l.includes('██████╗')), `${nome}: menu sem o logo grande`);
    }
  }
  dimensoesFixas.cols = undefined;
  dimensoesFixas.rows = undefined;
});
