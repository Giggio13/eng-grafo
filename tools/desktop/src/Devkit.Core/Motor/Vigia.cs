using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Core.Motor;

/// <summary>Códigos de saída do vigia.</summary>
public static class SaidaVigia
{
    public const int Concluido = 0;
    public const int Erro = 1;
    public const int Recusado = 2;
    public const int Pausado = 10;
    public const int Aguardando = 11;
    public const int Falhou = 12;
    public const int Interrompido = 13;
}

/// <summary>O passo precisa de uma pessoa (status <c>aguardando</c>).</summary>
public sealed class PrecisaPessoa(string motivo, string oQueFazer) : Exception(motivo)
{
    public string OQueFazer { get; } = oQueFazer;
}

/// <summary>Falha de um passo, com o final da saída que ajuda a recuperação.</summary>
public sealed class FalhaDoPasso(string mensagem, IEnumerable<string>? final = null) : Exception(mensagem)
{
    public List<string> Final { get; } = final?.ToList() ?? [];
}

sealed record ResultadoPasso(bool Pulado = false, string? Detalhe = null);

/// <summary>
/// O processo que executa um loop até o fim (ou pausa, falha, aguardando, parada), gravando
/// <c>loop.json</c>, <c>agora.json</c> e <c>eventos.jsonl</c> (FORMATO.md › O vigia).
/// </summary>
public sealed partial class Vigia : IDisposable
{
    readonly Loops _loops;
    readonly CaminhosDoLoop _c;
    readonly Git _git;
    readonly bool _temGit;
    readonly object _trava = new();
    Loop _loop = null!;
    Monitor _mon = null!;
    LimitesEfetivos _lim = null!;
    readonly CancellationTokenSource _parar = new();
    Timer? _controle;
    volatile bool _pausaPedida;
    volatile bool _paradaPedida;
    string _motivoParada = "parado por uma pessoa";
    Task? _antecipacao;

    public string Nome { get; }
    public Action<Evento>? AoEvento { get; set; }

    public Vigia(string raiz, string nome)
    {
        Nome = nome;
        _loops = new Loops(new Caminhos(raiz));
        _c = _loops.Caminhos.Loop(nome);
        _git = new Git(_loops.Caminhos.Raiz);
        _temGit = _git.EhRepositorio;
    }

    /// <summary>Pede a parada (SIGTERM, Ctrl+C): mata a sessão/comando em andamento.</summary>
    public void Parar(string motivo = "parado por uma pessoa")
    {
        _motivoParada = motivo;
        _paradaPedida = true;
        try { _parar.Cancel(); } catch { }
    }

    void Salvar()
    {
        lock (_trava) _loops.Gravar(_loop);
    }

    void Log(string nivel, string texto) => _mon.Log(nivel, texto);

    // ─── execução ───────────────────────────────────────────────────────────

    public async Task<int> Executar()
    {
        var lido = _loops.Ler(Nome);
        if (lido is null)
        {
            Console.Error.WriteLine($"loop {Nome} não encontrado em {_c.Pasta}");
            return SaidaVigia.Erro;
        }
        _loop = lido;
        if (_loop.Status == StatusLoop.Rascunho)
        {
            Console.Error.WriteLine($"o loop {Nome} é um rascunho: aprove o plano antes de executar");
            return SaidaVigia.Recusado;
        }
        if (_loop.Status == StatusLoop.Concluido && _loop.ProximaEtapa() is null)
        {
            Console.Error.WriteLine($"o loop {Nome} já está concluído");
            return SaidaVigia.Concluido;
        }
        if (_loops.PidDoVigia(Nome) is { } outro && outro != Environment.ProcessId && Processos.Vivo(outro))
        {
            Console.Error.WriteLine($"outro vigia (pid {outro}) já executa o loop {Nome}");
            return SaidaVigia.Recusado;
        }
        Directory.CreateDirectory(_c.Execucao);
        File.WriteAllText(_c.VigiaPid, Environment.ProcessId.ToString());
        try { File.Delete(_c.ControleJson); } catch { }
        _mon = new Monitor(_c) { AoEvento = e => AoEvento?.Invoke(e) };
        _lim = _loop.Config.Limites.Efetivos();
        var inicioExecucao = DateTimeOffset.UtcNow;
        _loop.Status = StatusLoop.Executando;
        _loop.Totais.Execucoes++;
        _loop.UltimaExecucao = new UltimaExecucao { Inicio = Formatos.Iso(inicioExecucao) };
        Salvar();
        Log(NivelEvento.Info, $"vigia iniciado (pid {Environment.ProcessId}) · execução {_loop.Totais.Execucoes} · {_loop.Entregues} de {_loop.TotalEtapas} etapas entregues");
        _controle = new Timer(_ => ConferirControle(), null, 300, 400);

        string desfecho;
        int codigo;
        try
        {
            (desfecho, codigo) = await Laco();
        }
        catch (Exception ex)
        {
            Log(NivelEvento.Erro, $"erro inesperado do motor: {ex.Message}");
            _loop.Status = StatusLoop.Falhou;
            _loop.UltimaExecucao!.Motivo = $"erro do motor: {Formatos.UmaLinha(ex.Message, 300)}";
            (desfecho, codigo) = (StatusLoop.Falhou, SaidaVigia.Erro);
        }
        finally
        {
            _controle?.Dispose();
        }
        if (_antecipacao is { IsCompleted: false })
        {
            try { _parar.Cancel(); await _antecipacao.WaitAsync(TimeSpan.FromSeconds(15)); } catch { }
        }
        _loop.Totais.DuracaoMs += (long)(DateTimeOffset.UtcNow - inicioExecucao).TotalMilliseconds;
        _loop.UltimaExecucao!.Fim = Formatos.Iso();
        _loop.UltimaExecucao.Desfecho = desfecho;
        Salvar();
        _mon.Alterar(a => { a.Paralelo = null; a.SessaoAtual = null; a.Espera = null; });
        Log(desfecho == StatusLoop.Concluido ? NivelEvento.Ok : NivelEvento.Info, $"vigia encerrado: {StatusLoop.Rotulo(desfecho)}");
        _mon.Dispose();
        try { File.Delete(_c.VigiaPid); } catch { }
        try { File.Delete(_c.ControleJson); } catch { }
        return codigo;
    }

    void ConferirControle()
    {
        try
        {
            var ctl = _loops.LerControle(Nome);
            if (ctl is null) { _pausaPedida = false; return; }
            _pausaPedida = ctl.Pausar;
            if (ctl.Parar && !_paradaPedida) Parar();
        }
        catch { }
    }

    async Task<(string, int)> Laco()
    {
        var entregasNestaExecucao = 0;
        while (true)
        {
            if (_paradaPedida) return Interromper();
            if (_pausaPedida) return Pausar("pausado por uma pessoa");
            if (_loop.Iteracao is null)
            {
                var proxima = _loop.ProximaEtapa();
                if (proxima is null)
                {
                    _loop.Status = StatusLoop.Concluido;
                    _loop.UltimaExecucao!.Motivo = null;
                    _loop.UltimaExecucao.OQueFazer = null;
                    Log(NivelEvento.Ok, $"loop concluído: {_loop.TotalEtapas} etapas entregues");
                    return (StatusLoop.Concluido, SaidaVigia.Concluido);
                }
                if (_lim.IteracoesPorExecucao > 0 && entregasNestaExecucao >= _lim.IteracoesPorExecucao)
                    return Pausar($"limite de {_lim.IteracoesPorExecucao} etapa(s) por execução");
                _loop.Totais.Iteracoes++;
                _loop.Iteracao = new Iteracao
                {
                    Numero = _loop.Totais.Iteracoes,
                    Etapa = proxima.Numero,
                    Inicio = Formatos.Iso(),
                    CommitInicial = _temGit ? _git.Head : "",
                    PassoAtual = 0,
                    Titulo = proxima.Titulo,
                    Passos = Passos.Ordem.Select(id => new Passo { Id = id }).ToList(),
                };
                Salvar();
                _mon.Alterar(a => { a.Sessoes.Clear(); a.Tarefas = null; a.Aviso = null; });
                Log(NivelEvento.Info, $"iteração {_loop.Iteracao.Numero}: etapa {proxima.Numero} de {_loop.TotalEtapas} · {proxima.Titulo}");
            }
            else
            {
                AlinharPassos(_loop.Iteracao);
                Log(NivelEvento.Info, $"retomando a iteração {_loop.Iteracao.Numero} (etapa {_loop.Iteracao.Etapa}) no passo {_loop.Iteracao.PassoAtual + 1}");
            }
            var r = await Iterar();
            if (r is { } fim) return fim;
            entregasNestaExecucao++;
        }
    }

    static void AlinharPassos(Iteracao it)
    {
        var por = it.Passos.ToDictionary(p => p.Id);
        it.Passos = Passos.Ordem.Select(id => por.TryGetValue(id, out var p) ? p : new Passo { Id = id }).ToList();
        it.PassoAtual = Math.Clamp(it.PassoAtual, 0, Passos.Ordem.Length);
    }

    (string, int) Pausar(string motivo)
    {
        _loop.Status = StatusLoop.Pausado;
        _loop.UltimaExecucao!.Motivo = motivo;
        _loop.UltimaExecucao.OQueFazer = null;
        Log(NivelEvento.Aviso, $"pausado: {motivo}");
        return (StatusLoop.Pausado, SaidaVigia.Pausado);
    }

    (string, int) Interromper()
    {
        _loop.Status = StatusLoop.Interrompido;
        _loop.UltimaExecucao!.Motivo = _motivoParada;
        _loop.UltimaExecucao.OQueFazer = null;
        Log(NivelEvento.Aviso, $"interrompido: {_motivoParada}");
        return (StatusLoop.Interrompido, SaidaVigia.Interrompido);
    }

    (string, int) Aguardar(string motivo, string oQueFazer)
    {
        _loop.Status = StatusLoop.Aguardando;
        _loop.UltimaExecucao!.Motivo = Formatos.UmaLinha(motivo, 400);
        _loop.UltimaExecucao.OQueFazer = oQueFazer;
        Log(NivelEvento.Aviso, $"aguardando uma pessoa: {oQueFazer}");
        return (StatusLoop.Aguardando, SaidaVigia.Aguardando);
    }

    (string, int) Falhar(int indice, string motivo)
    {
        _loop.Status = StatusLoop.Falhou;
        _loop.Totais.Falhas++;
        _loop.UltimaExecucao!.Motivo = Formatos.UmaLinha($"passo {indice + 1} ({Passos.Nome(Passos.Ordem[indice])}) falhou: {motivo}", 500);
        _loop.UltimaExecucao.OQueFazer = null;
        Log(NivelEvento.Erro, _loop.UltimaExecucao.Motivo);
        return (StatusLoop.Falhou, SaidaVigia.Falhou);
    }

    Iteracao It => _loop.Iteracao ?? throw new InvalidOperationException("nenhuma iteração em andamento");
    Etapa EtapaAtual => _loop.Etapa(It.Etapa) ?? throw new InvalidOperationException($"a etapa {It.Etapa} não existe mais no plano");

    /// <summary>Roda os passos da iteração atual. Devolve null quando a etapa foi entregue.</summary>
    async Task<(string, int)?> Iterar()
    {
        var etapa = EtapaAtual;
        _mon.EtapaAtual = etapa.Numero;
        _mon.Alterar(a => { a.Iteracao = It.Numero; a.Etapa = etapa.Numero; });
        for (var indice = It.PassoAtual; indice < Passos.Ordem.Length; indice++)
        {
            var id = Passos.Ordem[indice];
            if (_paradaPedida) return Interromper();
            if (_pausaPedida) return Pausar($"pausado por uma pessoa antes do passo {Passos.Nome(id)}");
            for (var tentativa = 1; ; tentativa++)
            {
                var passo = It.Passos[indice];
                It.PassoAtual = indice;
                passo.Tentativas++;
                passo.Situacao = Situacao.Rodando;
                passo.Detalhe = null;
                Salvar();
                _mon.PassoAtualId = id;
                _mon.Alterar(a => { a.Passo = indice; a.PassoDesde = Formatos.AgoraMs(); });
                Log(NivelEvento.Passo, $"▸ {indice + 1}. {Passos.Nome(id)}{(tentativa > 1 ? $" (execução {tentativa} de {_lim.TentativasPorPasso})" : "")}");
                var inicio = Formatos.AgoraMs();
                try
                {
                    var r = await ExecutarPasso(id, passo);
                    if (_loop.Iteracao is null) return null; // commitEntrega entregou a etapa
                    passo.DuracaoMs += Formatos.AgoraMs() - inicio;
                    passo.Situacao = r.Pulado ? Situacao.Pulado : passo.Recuperacoes?.Any(x => x.Resolvida) == true ? Situacao.Aviso : Situacao.Ok;
                    passo.Detalhe = r.Detalhe;
                    It.PassoAtual = indice + 1;
                    Salvar();
                    Log(NivelEvento.Ok, $"✔ {Passos.Nome(id)} em {Formatos.Duracao(Formatos.AgoraMs() - inicio)}{(r.Pulado ? " (pulado)" : "")}{(string.IsNullOrEmpty(r.Detalhe) ? "" : $" · {r.Detalhe}")}");
                    break;
                }
                catch (Exception ex) when (ex is OperationCanceledException && _paradaPedida)
                {
                    passo.DuracaoMs += Formatos.AgoraMs() - inicio;
                    passo.Situacao = Situacao.Pendente;
                    Salvar();
                    return Interromper();
                }
                catch (Exception ex)
                {
                    passo.DuracaoMs += Formatos.AgoraMs() - inicio;
                    passo.Situacao = Situacao.Falhou;
                    passo.Detalhe = Formatos.UmaLinha(ex.Message, 300);
                    Salvar();
                    Log(NivelEvento.Erro, $"✖ {Passos.Nome(id)} falhou: {Formatos.UmaLinha(ex.Message, 300)}");
                    if (ex is PrecisaPessoa pp) return Aguardar(pp.Message, pp.OQueFazer);
                    var final = ex is FalhaDoPasso fp ? string.Join("\n", fp.Final.TakeLast(40)) : "";
                    if (Autenticacao().IsMatch($"{ex.Message}\n{final}"))
                        return Aguardar(ex.Message, "confira a autenticação (claude, git) indicada no erro e continue o loop");

                    var assinatura = Assinatura(ex.Message);
                    if (passo.Recuperacoes?.Any(r => Assinatura(r.Erro) == assinatura) == true)
                        return Falhar(indice, $"mesmo erro depois da recuperação ({Formatos.UmaLinha(ex.Message, 200)})");
                    var feitas = It.Passos.Sum(p => p.Recuperacoes?.Count ?? 0);
                    if (feitas >= _lim.RecuperacoesPorIteracao)
                        return Falhar(indice, $"{Formatos.UmaLinha(ex.Message, 200)} (limite de {_lim.RecuperacoesPorIteracao} recuperações da iteração)");
                    if (_paradaPedida) { passo.Situacao = Situacao.Pendente; Salvar(); return Interromper(); }

                    Recuperacao rec;
                    try { rec = await Recuperar(id, passo, ex.Message, final); }
                    catch (OperationCanceledException) when (_paradaPedida)
                    {
                        passo.Situacao = Situacao.Pendente;
                        Salvar();
                        return Interromper();
                    }
                    if (rec.PrecisaPessoa) return Aguardar(string.IsNullOrWhiteSpace(rec.Causa) ? ex.Message : rec.Causa,
                        string.IsNullOrWhiteSpace(_ultimoOQueFazer) ? "veja a causa nos detalhes do loop e continue depois de resolver" : _ultimoOQueFazer);
                    if (rec.Resolvida)
                    {
                        if (id == Passos.Aplicar) await EsperarAntecipacao();
                        passo.Situacao = Situacao.Aviso;
                        passo.Detalhe = "recuperado";
                        It.PassoAtual = indice + 1;
                        Salvar();
                        Log(NivelEvento.Ok, $"↻ recuperação {rec.Numero} resolveu: {Formatos.UmaLinha(rec.Causa, 200)}");
                        break;
                    }
                    Log(NivelEvento.Aviso, $"↻ recuperação {rec.Numero} não cumpriu o passo");
                    if (tentativa < _lim.TentativasPorPasso) continue;
                    return Falhar(indice, $"{Formatos.UmaLinha(ex.Message, 200)} ({_lim.TentativasPorPasso} execuções, recuperação sem sucesso)");
                }
            }
        }
        return null;
    }

    [GeneratedRegex(@"not logged in|please run /login|invalid api key|\b401\b|authentication failed|permission denied \(publickey\)", RegexOptions.IgnoreCase)]
    private static partial Regex Autenticacao();

    /// <summary>Primeira linha do erro, sem números (o "mesmo erro").</summary>
    public static string Assinatura(string erro)
    {
        var primeira = (erro.Split('\n').FirstOrDefault(l => l.Trim().Length > 0) ?? "").ToLowerInvariant();
        return Espacos().Replace(Numeros().Replace(primeira, "#"), " ").Trim();
    }

    [GeneratedRegex(@"\d+")]
    private static partial Regex Numeros();

    [GeneratedRegex(@"\s+")]
    private static partial Regex Espacos();

    // ─── os passos ──────────────────────────────────────────────────────────

    Task<ResultadoPasso> ExecutarPasso(string id, Passo passo) => id switch
    {
        Passos.Propor => Propor(),
        Passos.Partida => Verificar("no ponto de partida (antes da implementação)"),
        Passos.CommitProposta => Task.FromResult(CommitProposta()),
        Passos.Aplicar => Aplicar(),
        Passos.Verificar => Verificar("depois da implementação"),
        Passos.Arquivar => Task.FromResult(Arquivar()),
        Passos.CommitEntrega => Task.FromResult(CommitEntrega()),
        _ => throw new InvalidOperationException($"passo desconhecido: {id}"),
    };

    /// <summary>Faltas da pós-condição (vazia = cumprida).</summary>
    async Task<List<string>> PosCondicao(string id)
    {
        var etapa = EtapaAtual;
        switch (id)
        {
            case Passos.Propor:
                return FaltasDaSpec(_c.Spec(etapa.Spec));
            case Passos.Partida:
            case Passos.Verificar:
                var falhas = await RodarVerificacoes(registrar: true);
                return falhas.Select(f => $"{f.v.Rotulo} falhou").ToList();
            case Passos.Aplicar:
                var (feitas, total) = ArquivoDeTarefas.Contar(Path.Combine(_c.Spec(etapa.Spec), "tarefas.md"));
                return total > 0 && feitas == total ? [] : [$"{total - feitas} tarefa(s) abertas"];
            case Passos.Arquivar:
                return Directory.Exists(_c.SpecArquivada(etapa.Spec)) ? [] : ["a spec não está em specs/arquivo/"];
            default:
                return ["o passo precisa rodar de novo"];
        }
    }

    static List<string> FaltasDaSpec(string pasta)
    {
        var faltas = new List<string>();
        if (!File.Exists(Path.Combine(pasta, "proposta.md"))) faltas.Add("proposta.md não existe");
        if (ArquivoDeTarefas.Contar(Path.Combine(pasta, "tarefas.md")).total == 0) faltas.Add("tarefas.md sem tarefas");
        return faltas;
    }

    Dictionary<string, string> ValoresDaEtapa(Etapa etapa)
    {
        var fase = _loop.FaseDa(etapa.Numero);
        return new Dictionary<string, string>
        {
            ["LOOP"] = _loop.Nome,
            ["NUMERO"] = etapa.Numero.ToString(),
            ["TOTAL"] = _loop.TotalEtapas.ToString(),
            ["FASE"] = fase?.Nome ?? "",
            ["TITULO"] = etapa.Titulo,
            ["DESCRICAO"] = string.IsNullOrWhiteSpace(etapa.Descricao) ? etapa.Titulo : etapa.Descricao.Replace("\n", "\n> "),
            ["PASTA_SPEC"] = _c.Relativo(_c.Spec(etapa.Spec)),
            ["ESCOPO"] = Prompts.Escopo(_loop.Config),
            ["VERIFICACOES"] = Prompts.TextoVerificacoes(_loop.Config),
        };
    }

    string Sistema() => Prompts.Preencher(Prompts.Modelo("sistema"), new Dictionary<string, string>
    {
        ["LOOP"] = _loop.Nome,
        ["TITULO"] = _loop.Titulo,
        ["PASTA_LOOP"] = _c.PastaRelativa,
        ["ESCOPO"] = Prompts.Escopo(_loop.Config),
        ["REGRAS"] = string.IsNullOrWhiteSpace(_loop.Config.Regras) ? "(nenhuma regra específica)" : _loop.Config.Regras,
        ["FORA_DO_ESCOPO"] = string.IsNullOrWhiteSpace(_loop.Config.ForaDoEscopo) ? "(nada)" : _loop.Config.ForaDoEscopo,
        ["VERIFICACOES"] = Prompts.TextoVerificacoes(_loop.Config),
    });

    async Task<FimDaSessao> SessaoPreenchida(string tarefa, string rotulo, Dictionary<string, string> valores, string specAbsoluta,
        string? esquema, Passo? passo, bool paralela = false)
    {
        var prompt = Prompts.Preencher(Prompts.Modelo(tarefa), valores);
        return await SessaoTexto(tarefa, rotulo, prompt, specAbsoluta, esquema, passo, paralela);
    }

    async Task<FimDaSessao> SessaoTexto(string tarefa, string rotulo, string prompt, string specAbsoluta, string? esquema, Passo? passo, bool paralela)
    {
        var inicio = Formatos.AgoraMs();
        if (!paralela)
            _mon.Alterar(a => a.SessaoAtual = new SessaoAtual { Rotulo = rotulo, Passo = passo?.Id ?? tarefa, Inicio = inicio });
        var fim = await Claude.Executar(new OpcoesSessao
        {
            Rotulo = rotulo,
            Tarefa = passo?.Id ?? tarefa,
            Prompt = $"{prompt}\n\n[devkit] tarefa={tarefa} spec={specAbsoluta}",
            Raiz = _loops.Caminhos.Raiz,
            PastaSessoes = _c.Sessoes,
            Sistema = Sistema(),
            Modelo = _loop.Config.Modelo,
            Esquema = esquema,
            Limite = TimeSpan.FromMinutes(_lim.SessaoMin),
            Ociosa = TimeSpan.FromMinutes(_lim.SessaoOciosaMin),
            AoAtividade = a => _mon.Atividade(a),
            AoLog = t => Log(NivelEvento.Info, t),
            AoEspera = t => _mon.Alterar(a => a.Espera = t),
            AoTurno = n => { if (!paralela) _mon.Alterar(a => { if (a.SessaoAtual is { } s) s.Turnos = n; }); },
            AoTerminarTentativa = s =>
            {
                lock (_trava)
                {
                    if (passo is not null) passo.Custo = Math.Round(passo.Custo + s.Custo, 4);
                    _loop.Totais.Custo = Math.Round(_loop.Totais.Custo + s.Custo, 4);
                    _loop.Totais.Sessoes++;
                    _loop.Totais.Turnos += s.Turnos;
                }
                Salvar();
                _mon.Alterar(a => a.Sessoes.Add(s));
            },
        }, _parar.Token);
        if (!paralela) _mon.Alterar(a => a.SessaoAtual = null);
        if (fim.Cancelada && _paradaPedida) throw new OperationCanceledException();
        return fim;
    }

    static string? Campo(JsonElement? e, string nome) =>
        e is { } o && o.ValueKind == JsonValueKind.Object && o.TryGetProperty(nome, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

    static bool CampoBool(JsonElement? e, string nome) =>
        e is { } o && o.ValueKind == JsonValueKind.Object && o.TryGetProperty(nome, out var v) && v.ValueKind == JsonValueKind.True;

    // 1. propor
    async Task<ResultadoPasso> Propor()
    {
        var etapa = EtapaAtual;
        var pasta = _c.Spec(etapa.Spec);
        var passo = It.Passos[0];
        var tarefa = "propor";
        if (etapa.SpecPronta)
        {
            if (ArquivoDeTarefas.Contar(Path.Combine(pasta, "tarefas.md")).total > 0)
                return new ResultadoPasso(Detalhe: "spec pronta");
            tarefa = "tarefas";
        }
        else if (Directory.Exists(pasta))
        {
            Log(NivelEvento.Info, "a pasta da spec já existe (proposta antecipada ou execução anterior): revisando");
        }
        Directory.CreateDirectory(_c.Specs);
        var fim = await SessaoPreenchida(tarefa, $"{tarefa}-{etapa.Numero:00}", ValoresDaEtapa(etapa), pasta, Prompts.EsquemaSpec, passo);
        if (!fim.Ok) throw new FalhaDoPasso($"a sessão {tarefa} falhou: {fim.Erro}");
        if (Campo(fim.Estruturada, "titulo") is { Length: > 0 } titulo)
        {
            It.Titulo = titulo.Trim().TrimEnd('.');
            Salvar();
        }
        if (Campo(fim.Estruturada, "comparacao") is { Length: > 0 } comp)
            Log(NivelEvento.Claude, Formatos.UmaLinha(comp, 400));
        var faltas = FaltasDaSpec(pasta);
        if (faltas.Count > 0) throw new FalhaDoPasso($"a spec não ficou pronta: {string.Join("; ", faltas)}");
        var (_, total) = ArquivoDeTarefas.Contar(Path.Combine(pasta, "tarefas.md"));
        return new ResultadoPasso(Detalhe: $"{total} tarefas");
    }

    // 2 e 5. verificações
    async Task<List<(Verificacao v, ResultadoProcesso r)>> RodarVerificacoes(bool registrar)
    {
        var falhas = new List<(Verificacao, ResultadoProcesso)>();
        Directory.CreateDirectory(_c.Verificacoes);
        foreach (var v in _loop.Config.Verificacoes)
        {
            var pasta = Path.GetFullPath(Path.Combine(_loops.Caminhos.Raiz, string.IsNullOrWhiteSpace(v.Pasta) ? "." : v.Pasta));
            Log(NivelEvento.Comando, $"$ {v.Comando}{(v.Pasta is "." or "" ? "" : $"  (em {v.Pasta})")}");
            var r = await Processos.RodarShell(v.Comando, pasta, limite: TimeSpan.FromMinutes(_lim.ComandoMin), cancelar: _parar.Token);
            if (r.Cancelado && _paradaPedida) throw new OperationCanceledException();
            lock (_trava) _loop.Totais.Verificacoes++;
            var arquivo = Path.Combine(_c.Verificacoes, $"{DateTime.Now:HHmmss}-{(string.IsNullOrEmpty(v.Id) ? Formatos.Kebab(v.Rotulo) : v.Id)}.log");
            try { File.WriteAllLines(arquivo, r.Saida); } catch { }
            if (r.Ok)
            {
                Log(NivelEvento.Ok, $"{v.Rotulo} passou em {Formatos.Duracao(r.DuracaoMs)}");
            }
            else
            {
                foreach (var l in r.Final(5)) Log(NivelEvento.Saida, l);
                Log(NivelEvento.Erro, $"{v.Rotulo} falhou ({(r.EstourouTempo ? "tempo esgotado" : $"código {r.Codigo}")})");
                falhas.Add((v, r));
            }
        }
        if (registrar) Salvar();
        return falhas;
    }

    async Task<ResultadoPasso> Verificar(string momento)
    {
        if (_loop.Config.Verificacoes.Count == 0) return new ResultadoPasso(Pulado: true, Detalhe: "sem verificações");
        var passo = It.Passos[It.PassoAtual];
        var falhas = await RodarVerificacoes(true);
        if (falhas.Count == 0) return new ResultadoPasso(Detalhe: $"{_loop.Config.Verificacoes.Count} verificações ok");
        Log(NivelEvento.Aviso, "verificação falhou; repetindo uma vez");
        falhas = await RodarVerificacoes(true);
        if (falhas.Count == 0) return new ResultadoPasso(Detalhe: "passou na segunda execução");
        for (var correcao = 1; correcao <= _lim.Correcoes; correcao++)
        {
            var (v, r) = falhas[0];
            lock (_trava) _loop.Totais.Correcoes++;
            Log(NivelEvento.Aviso, $"correção {correcao} de {_lim.Correcoes}: {v.Rotulo}");
            var valores = new Dictionary<string, string>(ValoresDaEtapa(EtapaAtual))
            {
                ["MOMENTO"] = momento,
                ["TENTATIVA"] = correcao.ToString(),
                ["MAX"] = _lim.Correcoes.ToString(),
                ["COMANDO"] = v.Comando,
                ["PASTA"] = v.Pasta,
                ["ERRO"] = string.Join("\n", r.Final(60)),
                ["ORIENTACAO"] = momento.StartsWith("no ponto")
                    ? "A falha existia antes desta etapa: corrija o mínimo para o ponto de partida ficar verde."
                    : "A falha apareceu com a implementação desta etapa: corrija a implementação, não as verificações.",
            };
            var fim = await SessaoPreenchida("corrigir", $"corrigir-{EtapaAtual.Numero:00}-{correcao}", valores, Path.GetFullPath(_c.Spec(EtapaAtual.Spec)), null, passo);
            if (!fim.Ok) Log(NivelEvento.Aviso, $"a sessão de correção falhou: {fim.Erro}");
            falhas = await RodarVerificacoes(true);
            if (falhas.Count == 0) return new ResultadoPasso(Detalhe: $"corrigido em {correcao} correção(ões)");
        }
        var (vf, rf) = falhas[0];
        throw new FalhaDoPasso($"a verificação {vf.Rotulo} falhou ({vf.Comando})", rf.Final(40));
    }

    // 3. commit da proposta
    ResultadoPasso CommitProposta()
    {
        if (!_temGit) return new ResultadoPasso(Pulado: true, Detalhe: "sem git");
        var etapa = EtapaAtual;
        Salvar();
        var hash = _git.Commitar([_c.PastaRelativa], $"docs({_loop.Nome}): proposta da etapa {etapa.Numero} · {It.Titulo}\n\nLoop: {_loop.Nome}");
        if (hash is null) return new ResultadoPasso(Pulado: true, Detalhe: "nada a commitar");
        lock (_trava) _loop.Totais.Commits++;
        Log(NivelEvento.Ok, $"{hash} docs({_loop.Nome}): proposta da etapa {etapa.Numero}");
        return new ResultadoPasso(Detalhe: hash);
    }

    // 4. aplicar
    async Task<ResultadoPasso> Aplicar()
    {
        var etapa = EtapaAtual;
        var pasta = _c.Spec(etapa.Spec);
        var arquivo = Path.Combine(pasta, "tarefas.md");
        var passo = It.Passos[3];
        IniciarAntecipacao(etapa);
        var semMarcar = 0;
        var lote = 0;
        while (true)
        {
            if (_paradaPedida) throw new OperationCanceledException();
            var tarefas = ArquivoDeTarefas.Ler(arquivo);
            if (tarefas.Count == 0) throw new FalhaDoPasso("tarefas.md sem tarefas");
            var abertas = tarefas.Where(t => !t.Feita).ToList();
            var feitas = tarefas.Count - abertas.Count;
            _mon.Alterar(a => a.Tarefas = new ProgressoTarefas { Feitas = feitas, Total = tarefas.Count, Atual = abertas.FirstOrDefault()?.Texto });
            if (abertas.Count == 0) break;
            lote++;
            var doLote = abertas.Take(_lim.TarefasPorSessao).ToList();
            var valores = new Dictionary<string, string>(ValoresDaEtapa(etapa))
            {
                ["LOTE"] = lote.ToString(),
                ["TAREFAS"] = string.Join("\n", doLote.Select(t => $"- [ ] {t.Texto}")),
            };
            Log(NivelEvento.Info, $"lote {lote}: {doLote.Count} tarefa(s), {feitas}/{tarefas.Count} feitas");
            var fim = await SessaoPreenchida("aplicar", $"aplicar-{etapa.Numero:00}-{lote}", valores, pasta, null, passo);
            if (!fim.Ok) throw new FalhaDoPasso($"a sessão aplicar falhou: {fim.Erro}");
            var depois = ArquivoDeTarefas.Ler(arquivo);
            var feitasDepois = depois.Count(t => t.Feita);
            foreach (var t in depois.Where(t => t.Feita && !tarefas.Any(a => a.Feita && a.Texto == t.Texto)))
                Log(NivelEvento.Ok, $"Tarefa {depois.Where(x => x.Feita).ToList().IndexOf(t) + 1}/{depois.Count} · {Formatos.UmaLinha(t.Texto, 160)}");
            if (feitasDepois <= feitas)
            {
                semMarcar++;
                Log(NivelEvento.Aviso, $"a sessão não marcou nenhuma tarefa (continuação {semMarcar} de {_lim.Continuacoes})");
                if (semMarcar > _lim.Continuacoes)
                    throw new FalhaDoPasso($"{semMarcar} sessões seguidas sem marcar tarefas ({depois.Count - feitasDepois} abertas)");
            }
            else semMarcar = 0;
        }
        await EsperarAntecipacao();
        var (f, total) = ArquivoDeTarefas.Contar(arquivo);
        return new ResultadoPasso(Detalhe: $"{f}/{total} tarefas");
    }

    string _ultimoOQueFazer = "";

    void IniciarAntecipacao(Etapa atual)
    {
        if (!_loop.Config.Antecipar || _antecipacao is { IsCompleted: false }) return;
        var proxima = _loop.Etapas.Where(e => e.Numero > atual.Numero && e.Status != StatusEtapa.Entregue).OrderBy(e => e.Numero).FirstOrDefault();
        if (proxima is null || proxima.SpecPronta || proxima.Numero != atual.Numero + 1) return;
        var pasta = _c.Spec(proxima.Spec);
        if (Directory.Exists(pasta) || Directory.Exists(_c.SpecArquivada(proxima.Spec))) return;
        var texto = $"proposta antecipada da etapa {proxima.Numero}";
        _mon.Alterar(a => a.Paralelo = texto);
        Log(NivelEvento.Info, $"em paralelo: {texto} · {proxima.Titulo}");
        _antecipacao = Task.Run(async () =>
        {
            try
            {
                var valores = new Dictionary<string, string>(ValoresDaEtapa(proxima)) { ["ATUAL"] = atual.Numero.ToString() };
                var fim = await SessaoPreenchida("antecipar", $"antecipar-{proxima.Numero:00}", valores, pasta, Prompts.EsquemaSpec, null, paralela: true);
                if (!fim.Ok || FaltasDaSpec(pasta).Count > 0)
                {
                    Log(NivelEvento.Aviso, $"a proposta antecipada da etapa {proxima.Numero} falhou: {fim.Erro ?? "spec incompleta"}; ela será escrita na vez dela");
                    try { if (Directory.Exists(pasta)) Directory.Delete(pasta, true); } catch { }
                }
                else Log(NivelEvento.Ok, $"proposta antecipada da etapa {proxima.Numero} pronta");
            }
            catch (Exception ex)
            {
                Log(NivelEvento.Aviso, $"a proposta antecipada falhou: {ex.Message}");
                try { if (Directory.Exists(pasta)) Directory.Delete(pasta, true); } catch { }
            }
            finally
            {
                _mon.Alterar(a => a.Paralelo = null);
            }
        });
    }

    async Task EsperarAntecipacao()
    {
        if (_antecipacao is null) return;
        if (!_antecipacao.IsCompleted) Log(NivelEvento.Info, "esperando a proposta antecipada terminar");
        try { await _antecipacao; } catch { }
        _antecipacao = null;
    }

    // 6. arquivar
    ResultadoPasso Arquivar()
    {
        var etapa = EtapaAtual;
        var origem = _c.Spec(etapa.Spec);
        var destino = _c.SpecArquivada(etapa.Spec);
        if (!Directory.Exists(origem))
        {
            if (Directory.Exists(destino)) return new ResultadoPasso(Detalhe: "já arquivada");
            throw new FalhaDoPasso($"a pasta da spec não existe: {_c.Relativo(origem)}");
        }
        Directory.CreateDirectory(_c.Arquivo);
        if (Directory.Exists(destino)) Directory.Delete(destino, true);
        Directory.Move(origem, destino);
        return new ResultadoPasso(Detalhe: _c.Relativo(destino));
    }

    // 7. commit da entrega
    ResultadoPasso CommitEntrega()
    {
        var etapa = EtapaAtual;
        var it = It;
        var passo = it.Passos[6];
        var inicio = Formatos.AgoraMs();
        // a etapa já vai marcada como entregue no próprio commit; o hash entra depois
        passo.Situacao = Situacao.Ok;
        etapa.Status = StatusEtapa.Entregue;
        etapa.Commit = "";
        etapa.DuracaoMs = it.Passos.Sum(p => p.DuracaoMs);
        etapa.Custo = Math.Round(it.Passos.Sum(p => p.Custo), 4);
        etapa.EntregueEm = Formatos.Iso();
        etapa.Iteracao = it.Numero;
        etapa.Passos = it.Passos;
        etapa.Sessoes = _mon.CopiarSessoes();
        _loop.Totais.Entregues = _loop.Entregues;
        _loop.Iteracao = null;
        Salvar();
        string? hash = null;
        try
        {
            if (_temGit)
            {
                var caminhos = _loop.Config.Escopo.Count == 0 ? new List<string> { "." } : [.. _loop.Config.Escopo, _c.PastaRelativa];
                var prefixo = string.IsNullOrWhiteSpace(_loop.Config.PrefixoCommit) ? $"feat({_loop.Nome})" : _loop.Config.PrefixoCommit;
                hash = _git.Commitar(caminhos, $"{prefixo}: {it.Titulo}\n\nLoop: {_loop.Nome}");
                if (hash is not null)
                {
                    _loop.Totais.Commits++;
                    Log(NivelEvento.Ok, $"{hash} {prefixo}: {it.Titulo}");
                }
            }
        }
        catch
        {
            // o commit falhou: a etapa volta a ficar em andamento, no passo 7
            etapa.Status = StatusEtapa.Pendente;
            etapa.Commit = null; etapa.DuracaoMs = null; etapa.Custo = null; etapa.EntregueEm = null; etapa.Iteracao = null; etapa.Passos = null; etapa.Sessoes = null;
            _loop.Iteracao = it;
            _loop.Totais.Entregues = _loop.Entregues;
            passo.Situacao = Situacao.Rodando;
            Salvar();
            throw;
        }
        passo.DuracaoMs += Formatos.AgoraMs() - inicio;
        passo.Situacao = hash is null ? Situacao.Pulado : passo.Recuperacoes?.Any(r => r.Resolvida) == true ? Situacao.Aviso : Situacao.Ok;
        passo.Detalhe = hash ?? (_temGit ? "nada a commitar" : "sem git");
        etapa.Commit = hash ?? "";
        etapa.DuracaoMs = it.Passos.Sum(p => p.DuracaoMs);
        Salvar();
        _mon.Alterar(a => { a.Tarefas = null; a.Passo = null; a.PassoDesde = null; });
        Log(NivelEvento.Ok, $"etapa {etapa.Numero} entregue: {etapa.Titulo}{(hash is null ? "" : $" · {hash}")}");
        return new ResultadoPasso(Detalhe: hash);
    }

    // ─── recuperação ────────────────────────────────────────────────────────

    async Task<Recuperacao> Recuperar(string id, Passo passo, string erro, string final)
    {
        var etapa = EtapaAtual;
        var anteriores = passo.Recuperacoes ?? [];
        var numero = It.Passos.Sum(p => p.Recuperacoes?.Count ?? 0) + 1;
        lock (_trava) _loop.Totais.Recuperacoes++;
        Log(NivelEvento.Aviso, $"↻ recuperação {numero} do passo {Passos.Nome(id)}: {Formatos.UmaLinha(erro, 200)}");
        var caminhos = _loop.Config.Escopo.Count == 0 ? new List<string> { "." } : [.. _loop.Config.Escopo, _c.PastaRelativa];
        var status = _temGit ? string.Join("\n", _git.Status(caminhos).Take(60)) : "(sem git)";
        var valores = new Dictionary<string, string>(ValoresDaEtapa(etapa))
        {
            ["PASSO"] = Passos.Nome(id),
            ["SUCESSO"] = Passos.PosCondicao(id),
            ["ERRO"] = string.IsNullOrEmpty(final) ? erro : $"{erro}\n\n{final}",
            ["STATUS"] = string.IsNullOrWhiteSpace(status) ? "(nada alterado)" : status,
            ["ANTERIORES"] = anteriores.Count == 0
                ? "Nenhuma: esta é a primeira recuperação deste passo."
                : string.Join("\n", anteriores.Select(r => $"- Recuperação {r.Numero} ({(r.Resolvida ? "resolveu" : "não resolveu")}): erro \"{r.Erro}\". Causa: {r.Causa}. O que fez: {r.OQueFez}")),
        };
        var custoAntes = passo.Custo;
        var spec = Directory.Exists(_c.Spec(etapa.Spec)) ? _c.Spec(etapa.Spec) : _c.SpecAtualOuArquivada(etapa.Spec);
        FimDaSessao fim;
        try
        {
            fim = await SessaoPreenchida("recuperar", $"recuperar-{etapa.Numero:00}-{numero}", valores, spec, Prompts.EsquemaRecuperar, passo);
        }
        catch (OperationCanceledException) { throw; }
        var resp = fim.Estruturada;
        var rec = new Recuperacao
        {
            Numero = numero,
            Erro = Formatos.UmaLinha(erro, 300),
            Causa = Campo(resp, "causa") ?? (fim.Ok ? "" : $"a sessão de recuperação falhou: {fim.Erro}"),
            OQueFez = Campo(resp, "oQueFez") ?? "",
            PrecisaPessoa = CampoBool(resp, "precisaPessoa"),
            Custo = Math.Round(Math.Max(0, passo.Custo - custoAntes), 4),
            Em = Formatos.Iso(),
        };
        _ultimoOQueFazer = Campo(resp, "oQueFazer") ?? "";
        if (!rec.PrecisaPessoa)
        {
            var faltas = await PosCondicao(id);
            rec.Resolvida = faltas.Count == 0;
            if (rec.Resolvida) lock (_trava) _loop.Totais.RecuperacoesResolvidas++;
        }
        passo.Recuperacoes = [.. anteriores, rec];
        Salvar();
        return rec;
    }

    public void Dispose()
    {
        _controle?.Dispose();
        _parar.Dispose();
    }
}
