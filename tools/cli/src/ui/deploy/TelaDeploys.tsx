import { Box, Text, useInput } from 'ink';
import { listarDeploys, situacaoDoMarco } from '../../deploy/execucao.js';
import { duracao, ha } from '../../util/formato.js';
import { useNavegacao } from '../App.js';
import { Atalhos } from '../comum.js';
import { useDimensoes, usePolling } from '../hooks.js';
import { Base, Bloco, Divisor, Tela, Topo } from '../moldura.js';
import { MARCA_DEPLOY } from '../tema.js';

const COR = { executando: 'cyan', sucesso: 'green', avisos: 'yellow', falha: 'red' } as const;
const ROTULO = { executando: 'executando', sucesso: 'sucesso', avisos: 'com avisos', falha: 'falhou' } as const;

export function TelaDeploys() {
  const nav = useNavegacao();
  const { cols, rows } = useDimensoes();
  const deploys = usePolling(() => listarDeploys(nav.projeto), 2000);
  useInput((input, key) => {
    if (key.escape || key.return) return nav.voltar();
  });
  return (
    <Tela cols={cols} rows={rows}>
      <Topo cols={cols} titulo="deploys" sub="histórico" />
      <Bloco crescer>
        {!deploys.length && <Text color="gray">nenhum deploy registrado em .devkit/deploys/</Text>}
        {deploys.slice(0, Math.max(1, rows - 5)).map((d) => (
          <Box key={d.id}>
            <Box width={14}>
              <Text bold={/prod/i.test(d.ambiente)} color={/prod/i.test(d.ambiente) ? 'yellow' : undefined}>
                {d.nomeAmbiente}
              </Text>
            </Box>
            <Box width={9}>
              <Text color="gray">{d.commit}</Text>
            </Box>
            <Box width={14}>
              <Text color="gray">{ha(d.inicio)}</Text>
            </Box>
            <Box width={14}>
              <Text wrap="truncate-end">{d.quem}</Text>
            </Box>
            <Box width={9} justifyContent="flex-end">
              <Text>{d.fim ? duracao(new Date(d.fim).getTime() - new Date(d.inicio).getTime()) : '…'}</Text>
            </Box>
            <Box width={13} paddingLeft={2}>
              <Text color={COR[d.desfecho]}>{ROTULO[d.desfecho]}</Text>
            </Box>
            <Text>
              {d.marcos.map((m) => {
                const s = situacaoDoMarco(m);
                return (
                  <Text key={m.id} color={MARCA_DEPLOY[s].cor}>
                    {s === 'pendente' || s === 'pulado' ? '○' : '●'}
                  </Text>
                );
              })}
            </Text>
          </Box>
        ))}
      </Bloco>
      <Divisor cols={cols} />
      <Bloco>
        <Atalhos itens={[['esc', 'voltar']]} />
      </Bloco>
      <Base cols={cols} />
    </Tela>
  );
}
