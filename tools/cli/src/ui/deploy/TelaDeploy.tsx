import { Box, Text, useInput } from 'ink';
import { useEffect, useMemo, useRef, useState } from 'react';
import { lerConfig } from '../../config.js';
import {
  codigoDeConfirmacao,
  executarDeploy,
  type EtapaExecutada,
  type MarcoExecutado,
  novoRegistro,
  type RegistroDeDeploy,
  situacaoDoMarco,
  todasAsEtapas,
  ultimoDeploy,
} from '../../deploy/execucao.js';
import { lerTexto } from '../../util/arquivos.js';
import { duracao, duracaoCurta, ha, til } from '../../util/formato.js';
import { branchAtual, commitsDesde, curto, head } from '../../util/git.js';
import { useNavegacao } from '../App.js';
import { Atalhos, Barra, Spinner } from '../comum.js';
import { useDimensoes, useTique } from '../hooks.js';
import { Base, Bloco, Divisor, Tela, Topo } from '../moldura.js';
import { MARCA_DEPLOY } from '../tema.js';
import path from 'node:path';

const COR = { executando: 'cyan', sucesso: 'green', avisos: 'yellow', falha: 'red' } as const;

const MarcadorDeploy = ({ s }: { s: EtapaExecutada['situacao'] }) =>
  s === 'rodando' ? <Spinner cor="cyan" /> : <Text color={MARCA_DEPLOY[s].cor}>{MARCA_DEPLOY[s].icone}</Text>;

const nomeCompleto = (m: MarcoExecutado, e: EtapaExecutada) => (m.etapas.length > 1 ? `${m.nome} · ${e.nome}` : m.nome);

function SeloAmbiente({ id, nome }: { id: string; nome: string }) {
  const producao = /prod/i.test(id);
  return (
    <Text backgroundColor={producao ? '#b8860b' : '#2f3a46'} color={producao ? 'black' : 'white'} bold>
      {' '}
      {nome.toUpperCase()}{' '}
    </Text>
  );
}

function ProgressoDoDeploy({ r, cols }: { r: RegistroDeDeploy; cols: number }) {
  const agora = useTique(500);
  const todas = todasAsEtapas(r);
  const feitas = todas.filter((e) => e.situacao === 'ok' || e.situacao === 'aviso').length;
  const rodando = r.marcos.flatMap((m) => m.etapas.filter((e) => e.situacao === 'rodando').map((e) => ({ m, e })));
  const cor = COR[r.desfecho];
  const fim = r.fim ? new Date(r.fim).getTime() : agora;
  const proximo = r.marcos.find((m) => situacaoDoMarco(m) === 'pendente');
  return (
    <Box flexDirection="column" borderStyle="round" borderColor={cor} paddingX={1} width={cols}>
      <Box justifyContent="space-between">
        <Text wrap="truncate-end">
          {r.desfecho === 'executando' ? (
            <Text color="cyan" bold>
              <Spinner cor="cyan" /> PUBLICANDO{' '}
            </Text>
          ) : r.desfecho === 'sucesso' ? (
            <Text color="green" bold>
              ✔ PUBLICADO{' '}
            </Text>
          ) : r.desfecho === 'avisos' ? (
            <Text color="yellow" bold>
              ! PUBLICADO COM AVISOS{' '}
            </Text>
          ) : (
            <Text color="red" bold>
              ✘ FALHOU{' '}
            </Text>
          )}
          <SeloAmbiente id={r.ambiente} nome={r.nomeAmbiente} />
          <Text color="gray">
            {'  '}
            {r.branch} @ {r.commit} · por {r.quem}
          </Text>
        </Text>
        <Text>
          <Text color="gray">tempo </Text>
          <Text bold>{duracao(fim - new Date(r.inicio).getTime())}</Text>
        </Text>
      </Box>
      <Box>
        <Barra feitas={feitas} total={todas.length} atual={rodando.length} largura={cols - 32} cor={cor} />
        <Text bold>
          {'  '}
          {feitas} de {todas.length} etapas
        </Text>
        <Text color="gray"> · {todas.length ? Math.round((feitas / todas.length) * 100) : 0}%</Text>
      </Box>
      {r.desfecho === 'executando' ? (
        <Box justifyContent="space-between">
          <Text wrap="truncate-end">
            <Text color="gray">agora   </Text>
            {rodando.map(({ m, e }, i) => (
              <Text key={m.id + e.id}>
                {i > 0 && <Text color="gray">  +  </Text>}
                <Text bold>{m.nome}</Text>
                {m.etapas.length > 1 && <Text color="cyan"> · {e.nome}</Text>}
              </Text>
            ))}
          </Text>
          {proximo && <Text color="gray">depois: {proximo.nome}</Text>}
        </Box>
      ) : (
        <Text color={cor} wrap="truncate-end">
          {r.desfecho === 'falha'
            ? r.mensagem
            : r.desfecho === 'avisos'
              ? `${r.avisos.length} aviso(s) abaixo`
              : `${r.nomeAmbiente} atualizado com ${r.commit}`}
        </Text>
      )}
      <Text wrap="truncate-end">
        <Text color="gray">marcos  </Text>
        {r.marcos.map((m, i) => {
          const s = situacaoDoMarco(m);
          return (
            <Text key={m.id}>
              {i > 0 && <Text color="gray"> · </Text>}
              <Text dimColor={s === 'pendente' || s === 'pulado'}>{m.nome.toLowerCase()} </Text>
              <MarcadorDeploy s={s} />
            </Text>
          );
        })}
      </Text>
    </Box>
  );
}

type Linha = { chave: string; tipo: 'etapa' | 'sub' | 'aviso'; numero?: number; nome: string; situacao: EtapaExecutada['situacao']; detalhe?: string; duracaoMs?: number; inicio?: number; galho?: string; guia?: 'inicio' | 'meio' | 'fim'; guiaAtiva?: boolean };

function achatar(r: RegistroDeDeploy): Linha[] {
  const linhas: Linha[] = [];
  r.marcos.forEach((m, i) => {
    const s = situacaoDoMarco(m);
    if (m.etapas.length === 1) {
      const e = m.etapas[0];
      linhas.push({ chave: m.id, tipo: 'etapa', numero: i + 1, nome: m.nome, situacao: e.situacao, detalhe: e.detalhe, duracaoMs: e.duracaoMs, inicio: e.inicio });
      return;
    }
    const prontas = m.etapas.filter((e) => e.situacao === 'ok' || e.situacao === 'aviso').length;
    const inicio = Math.min(...m.etapas.map((e) => e.inicio ?? Number.POSITIVE_INFINITY));
    const fim = Math.max(...m.etapas.map((e) => e.fim ?? 0));
    const dur = Number.isFinite(inicio) && s !== 'rodando' && fim ? fim - inicio : undefined;
    const ativa = s === 'rodando';
    linhas.push({
      chave: m.id,
      tipo: 'etapa',
      numero: i + 1,
      nome: m.nome,
      situacao: s,
      detalhe: s === 'pulado' ? undefined : `${prontas}/${m.etapas.length} ${m.paralelo ? 'em paralelo' : 'etapas'}`,
      duracaoMs: dur,
      inicio: ativa && Number.isFinite(inicio) ? inicio : undefined,
      guia: m.paralelo ? 'inicio' : undefined,
      guiaAtiva: ativa,
    });
    m.etapas.forEach((e, k) => {
      const ultima = k === m.etapas.length - 1;
      linhas.push({
        chave: `${m.id}/${e.id}`,
        tipo: 'sub',
        nome: e.nome,
        situacao: e.situacao,
        detalhe: e.detalhe,
        duracaoMs: e.duracaoMs,
        inicio: e.situacao === 'rodando' ? e.inicio : undefined,
        galho: ultima ? '└' : '├',
        guia: m.paralelo ? (ultima ? 'fim' : 'meio') : undefined,
        guiaAtiva: ativa,
      });
    });
  });
  return linhas;
}

function ListaDeEtapas({ r, cols, altura }: { r: RegistroDeDeploy; cols: number; altura: number }) {
  const agora = useTique(1000);
  const linhas = achatar(r);
  const foco = linhas.findIndex((l) => l.situacao === 'rodando' || l.situacao === 'falhou');
  const inicio = Math.max(0, Math.min(foco - 3, linhas.length - altura));
  const largo = cols >= 100;
  return (
    <Box flexDirection="column">
      {linhas.slice(inicio, inicio + altura).map((l) => {
        const ativo = l.situacao === 'rodando';
        const apagado = l.situacao === 'pendente' || l.situacao === 'pulado';
        const dur = l.inicio ? agora - l.inicio : l.duracaoMs;
        return (
          <Box key={l.chave}>
            <Box width={3}>
              <Text color={l.guiaAtiva ? 'cyan' : 'gray'}>{l.guia === 'inicio' ? '╭' : l.guia === 'fim' ? '╰' : l.guia ? '│' : ' '}</Text>
            </Box>
            <Box width={largo ? 44 : 34} flexShrink={0}>
              <Text wrap="truncate-end">
                {l.tipo === 'sub' && <Text color="gray">{`    ${l.galho} `}</Text>}
                <MarcadorDeploy s={l.situacao} />
                {l.numero != null && <Text color="gray">  {String(l.numero).padStart(2)}</Text>}
                {'  '}
                <Text bold={l.tipo === 'etapa' || ativo} dimColor={apagado} color={ativo ? 'cyan' : l.situacao === 'falhou' ? 'red' : undefined}>
                  {l.nome}
                </Text>
              </Text>
            </Box>
            <Box flexGrow={1}>
              <Text wrap="truncate-end" color={ativo ? 'cyan' : l.situacao === 'falhou' ? 'red' : 'gray'}>
                {l.situacao === 'pulado' ? 'pulada' : l.situacao === 'pendente' && l.tipo === 'sub' ? 'na fila' : (l.detalhe ?? '')}
              </Text>
            </Box>
            <Box width={9} justifyContent="flex-end">
              <Text color={ativo ? 'cyan' : undefined}>{dur !== undefined ? duracaoCurta(dur) : ''}</Text>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

function Confirmacao({ ambienteId, aoConfirmar }: { ambienteId: string; aoConfirmar: () => void }) {
  const nav = useNavegacao();
  const { projeto } = nav;
  const config = lerConfig(projeto).deploy;
  const ambiente = config?.ambientes.find((a) => a.id === ambienteId);
  const codigo = useMemo(codigoDeConfirmacao, []);
  const [digitado, setDigitado] = useState('');
  const ultimo = ultimoDeploy(projeto, ambienteId);
  const branch = projeto.git ? branchAtual(projeto.raiz) : '–';
  const commit = projeto.git ? curto(head(projeto.raiz)) : '–';
  const commits = projeto.git ? commitsDesde(projeto.raiz, ultimo?.commit && ultimo.commit !== '–' ? ultimo.commit : undefined, 8) : [];
  const bloqueio = ambiente?.exigeBranch && branch !== ambiente.exigeBranch ? `este ambiente exige a branch ${ambiente.exigeBranch} (atual: ${branch})` : undefined;
  const confere = digitado.toUpperCase() === codigo;

  useInput((input, key) => {
    if (key.escape) return nav.voltar();
    if (!ambiente || bloqueio) return;
    if (ambiente.confirmacao === 'simnao') {
      if (input === 's' || input === 'y' || key.return) return aoConfirmar();
      if (input === 'n') return nav.voltar();
      return;
    }
    if (key.return && confere) return aoConfirmar();
    if (key.backspace || key.delete) return setDigitado(digitado.slice(0, -1));
    if (input && /^[a-z0-9]$/i.test(input) && digitado.length < 4) setDigitado(digitado + input.toUpperCase());
  });

  if (!config || !ambiente) return <Text color="red">ambiente "{ambienteId}" não está em .devkit/config.json · esc volta</Text>;
  const producao = ambiente.confirmacao === 'codigo';
  return (
    <Box flexDirection="column">
      <Text>
        <Text bold>Publicar em </Text>
        <SeloAmbiente id={ambiente.id} nome={ambiente.nome} />
      </Text>
      <Text> </Text>
      <Text>
        <Text color="gray">branch     </Text>
        <Text color="cyan">{branch}</Text>
        <Text color="gray"> @ {commit}</Text>
      </Text>
      <Text>
        <Text color="gray">último     </Text>
        {ultimo ? (
          <>
            {ultimo.commit} <Text color="gray">· {ha(ultimo.inicio)} · {ultimo.quem} · </Text>
            <Text color={COR[ultimo.desfecho]}>{ultimo.desfecho}</Text>
          </>
        ) : (
          <Text color="gray">nenhum deploy registrado neste ambiente</Text>
        )}
      </Text>
      <Text>
        <Text color="gray">etapas     </Text>
        {config.marcos.map((m) => `${m.nome}${m.etapas.length > 1 ? ` (${m.etapas.length}${m.paralelo ? ' ∥' : ''})` : ''}`).join(' → ')}
      </Text>
      <Text> </Text>
      <Text color="gray" bold>
        {ultimo ? 'COMMITS QUE ENTRAM' : 'ÚLTIMOS COMMITS'}
      </Text>
      {commits.length ? (
        commits.map((c) => (
          <Text key={c} wrap="truncate-end">
            <Text color="yellow">{c.slice(0, 7)}</Text> {c.slice(8)}
          </Text>
        ))
      ) : (
        <Text color="gray">nenhum commit novo</Text>
      )}
      <Text> </Text>
      {bloqueio ? (
        <Text color="red">✘ {bloqueio}</Text>
      ) : producao ? (
        <Box flexDirection="column" borderStyle="round" borderColor="yellow" paddingX={1}>
          <Text color="yellow" bold>
            Isto publica em {ambiente.nome.toUpperCase()}.
          </Text>
          <Text>
            Digite o código{' '}
            <Text bold inverse>
              {' '}
              {codigo}{' '}
            </Text>{' '}
            para confirmar:{' '}
            <Text bold color={confere ? 'green' : 'white'}>
              {digitado.padEnd(4, '_')}
            </Text>
            {confere && <Text color="green">  ✔ enter publica</Text>}
          </Text>
        </Box>
      ) : (
        <Text>
          Publicar agora? <Text bold>[s]</Text> sim · <Text bold>[n]</Text> não
        </Text>
      )}
    </Box>
  );
}

function VisorDeLog({ linhas, abas, aba, falhou, altura }: { linhas: string[]; abas: string[]; aba: number; falhou: boolean; altura: number }) {
  return (
    <Box flexDirection="column">
      <Box justifyContent="space-between">
        <Text wrap="truncate-end">
          <Text bold>log </Text>
          {abas.map((a, i) => (
            <Text key={a} inverse={i === aba} color={i === aba && falhou ? 'red' : undefined} dimColor={i !== aba}>
              {' '}
              {a}{' '}
            </Text>
          ))}
        </Text>
        <Text color="gray">[tab] trocar · [l] tela cheia</Text>
      </Box>
      {linhas.slice(-altura).map((t, i) => (
        <Text key={i} wrap="truncate-end" color="gray">
          {t || ' '}
        </Text>
      ))}
      {Array.from({ length: Math.max(0, altura - linhas.length) }, (_, i) => (
        <Text key={`v${i}`}> </Text>
      ))}
    </Box>
  );
}

export function TelaDeploy({ ambiente, registro: inicial }: { ambiente: string; registro?: RegistroDeDeploy }) {
  const nav = useNavegacao();
  const { projeto } = nav;
  const { cols, rows } = useDimensoes();
  const [registro, setRegistro] = useState<RegistroDeDeploy | undefined>(inicial);
  const [, setVersao] = useState(0);
  const [aba, setAba] = useState(0);
  const [logCheio, setLogCheio] = useState(false);
  const [rolagem, setRolagem] = useState<number | 'fim'>('fim');
  const controlador = useRef<AbortController | null>(null);

  useEffect(() => () => controlador.current?.abort(), []);

  const iniciar = () => {
    const config = lerConfig(projeto).deploy;
    const amb = config?.ambientes.find((a) => a.id === ambiente);
    if (!config || !amb) return;
    controlador.current = new AbortController();
    const r = novoRegistro(projeto, config, amb);
    setRegistro(r);
    let pendente = false;
    executarDeploy(
      projeto,
      config,
      amb,
      {
        sinal: controlador.current.signal,
        aoMudar: () => {
          if (pendente) return;
          pendente = true;
          setTimeout(() => {
            pendente = false;
            setVersao((v) => v + 1);
          }, 120);
        },
      },
      r,
    ).then(() => setVersao((v) => v + 1));
  };

  const ativas = registro ? registro.marcos.flatMap((m) => m.etapas.filter((e) => e.situacao === 'rodando').map((e) => ({ m, e }))) : [];
  const falha = registro?.desfecho === 'falha' ? registro.marcos.flatMap((m) => m.etapas.filter((e) => e.situacao === 'falhou').map((e) => ({ m, e }))) : [];
  const exibidas = ativas.length ? ativas : falha.length ? falha : registro ? registro.marcos.flatMap((m) => m.etapas.filter((e) => e.saida.length).map((e) => ({ m, e }))).slice(-1) : [];
  const abaAtual = Math.min(aba, Math.max(0, exibidas.length - 1));
  const executando = registro?.desfecho === 'executando';

  useInput(
    (input, key) => {
      if (!registro) return;
      if (input === 'l') return setLogCheio(!logCheio);
      if (key.tab) return setAba((abaAtual + 1) % Math.max(1, exibidas.length));
      if (logCheio) {
        if (key.upArrow) return setRolagem((r) => (r === 'fim' ? 0 : r) + 1);
        if (key.downArrow) return setRolagem((r) => (r === 'fim' || r <= 1 ? 'fim' : r - 1));
        if (key.escape) return setLogCheio(false);
      }
      if (executando) {
        if (input === 'c') controlador.current?.abort();
        return;
      }
      if (key.escape || key.return) return nav.voltar();
      if (input === 'r') {
        setRegistro(undefined);
        setAba(0);
      }
    },
    { isActive: !!registro },
  );

  if (!registro)
    return (
      <Tela cols={cols} rows={rows}>
        <Topo cols={cols} titulo="deploy" sub="confirmar" />
        <Bloco crescer>
          <Box paddingY={1}>
            <Confirmacao ambienteId={ambiente} aoConfirmar={iniciar} />
          </Box>
        </Bloco>
        <Divisor cols={cols} />
        <Bloco>
          <Atalhos itens={[['enter', 'confirmar'], ['esc', 'cancelar']]} />
        </Bloco>
        <Base cols={cols} />
      </Tela>
    );

  if (logCheio) {
    const todas = (lerTexto(path.join(projeto.raiz, registro.log)) ?? '').split('\n');
    const altura = rows - 3;
    const deslocamento = rolagem === 'fim' ? 0 : rolagem;
    const fim = Math.max(altura, todas.length - deslocamento);
    return (
      <Tela cols={cols} rows={rows}>
        <Topo cols={cols} titulo="log do deploy" sub={til(path.join(projeto.raiz, registro.log))} />
        <Bloco crescer>
          {todas.slice(Math.max(0, fim - altura), fim).map((l, i) => (
            <Text key={i} wrap="truncate-end" color={/\b(falhou|erro|error|fail)/i.test(l) ? 'red' : /\b(warn|aviso)/i.test(l) ? 'yellow' : undefined}>
              {l || ' '}
            </Text>
          ))}
        </Bloco>
        <Base cols={cols} />
        <Atalhos itens={[['l', 'voltar'], ['↑↓', 'rolar'], ['esc', 'voltar']]} />
      </Tela>
    );
  }

  // em telas altas o visor do log cresce junto; a lista de etapas fica com o resto
  const alturaVisor = rows >= 44 ? Math.floor(rows / 4) : 6;
  const mostraAvisos = registro.desfecho !== 'executando' && (registro.avisos.length > 0 || registro.desfecho === 'falha');
  const linhasDosAvisos = mostraAvisos ? Math.min(6, registro.avisos.length) + (registro.avisos.length > 6 ? 1 : 0) + 2 : 0;
  const alturaLista = Math.max(3, rows - 6 - 1 - linhasDosAvisos - 1 - (1 + alturaVisor) - 3);
  return (
    <Tela cols={cols} rows={rows}>
      <Box flexShrink={0}>
        <ProgressoDoDeploy r={registro} cols={cols} />
      </Box>
      <Topo cols={cols} titulo="etapas" sub={registro.marcos.some((m) => m.paralelo) ? '╭╰ em paralelo' : undefined} />
      <Bloco crescer>
        <ListaDeEtapas r={registro} cols={cols} altura={alturaLista} />
      </Bloco>
      {mostraAvisos && (
        <>
          <Divisor cols={cols} />
          <Bloco>
            {registro.avisos.slice(0, 6).map((a) => (
              <Text key={a} color="yellow" wrap="truncate-end">
                ! {a}
              </Text>
            ))}
            {registro.avisos.length > 6 && <Text color="gray">… e mais {registro.avisos.length - 6} no log</Text>}
            <Text color="gray" wrap="truncate-end">
              log completo: {til(path.join(projeto.raiz, registro.log))}
            </Text>
          </Bloco>
        </>
      )}
      <Divisor cols={cols} />
      <Bloco>
        <VisorDeLog
          linhas={exibidas[abaAtual]?.e.saida ?? []}
          abas={exibidas.map(({ m, e }) => nomeCompleto(m, e))}
          aba={abaAtual}
          falhou={registro.desfecho === 'falha'}
          altura={alturaVisor}
        />
      </Bloco>
      <Divisor cols={cols} />
      <Bloco>
        <Atalhos
          estilo="ponto"
          itens={
            executando
              ? [['l', 'log em tela cheia'], ['tab', 'trocar log'], ['c', 'cancelar']]
              : [['enter', 'voltar ao menu'], ['l', 'log completo'], ['r', 'novo deploy'], ['esc', 'voltar']]
          }
        />
      </Bloco>
      <Base cols={cols} />
    </Tela>
  );
}
