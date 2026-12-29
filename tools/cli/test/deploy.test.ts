import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import type { ConfigDevkit } from '../src/config.js';
import { executarDeploy, listarDeploys, situacaoDoMarco } from '../src/deploy/execucao.js';
import { repositorio } from './apoio.js';

const config = (testes: string): NonNullable<ConfigDevkit['deploy']> => ({
  ambientes: [{ id: 'homologacao', nome: 'homologação', confirmacao: 'simnao' }],
  marcos: [
    { id: 'prep', nome: 'Preparação', etapas: [{ id: 'v', nome: 'Versão', comando: 'echo versão para {ambiente}' }] },
    { id: 'builds', nome: 'Builds', paralelo: true, etapas: [{ id: 'web', nome: 'web', comando: 'sleep 0.2; echo web' }, { id: 'admin', nome: 'admin', comando: 'echo admin' }] },
    { id: 'testes', nome: 'Testes', etapas: [{ id: 't', nome: 'Testes', comando: testes }] },
    { id: 'pub', nome: 'Publicação', etapas: [{ id: 'p', nome: 'Publicar', comando: 'echo $DEVKIT_AMBIENTE' }] },
  ],
});

test('deploy com sucesso, aviso na saída e marcos em paralelo', async () => {
  const { projeto } = repositorio();
  const c = config('echo "warning: teste lento"');
  const r = await executarDeploy(projeto, c, c.ambientes[0]);
  assert.equal(r.desfecho, 'avisos');
  assert.equal(r.avisos.length, 1);
  assert.ok(r.marcos.every((m) => situacaoDoMarco(m) === 'ok'));
  const web = r.marcos[1].etapas[0];
  const admin = r.marcos[1].etapas[1];
  assert.ok((admin.inicio ?? 0) < (web.fim ?? 0), 'as etapas do marco paralelo rodam juntas');
  const log = fs.readFileSync(path.join(projeto.raiz, r.log), 'utf8');
  assert.match(log, /versão para homologacao/);
  assert.match(log, /\] homologacao$/m);
  assert.equal(listarDeploys(projeto)[0].id, r.id);
});

test('deploy que falha pula as etapas seguintes e explica onde', async () => {
  const { projeto } = repositorio();
  const c = config('echo "FAIL web/filtro.test.ts"; exit 1');
  const r = await executarDeploy(projeto, c, c.ambientes[0]);
  assert.equal(r.desfecho, 'falha');
  assert.match(r.mensagem ?? '', /Testes falhou.*FAIL web\/filtro/);
  assert.equal(r.marcos[3].etapas[0].situacao, 'pulado');
});
