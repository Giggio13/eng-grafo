using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;
using Devkit.Core.Motor;

namespace Devkit.Desktop.ViewModels;

/// <summary>Dashboard do loop (Visão geral) e Detalhe da etapa (Etapa e logs).</summary>
public sealed partial class LoopVM : PaginaVM
{
    public string Nome { get; }
    public override string NavId => "loops";
    public LoopVM(PrincipalVM app, string nome) : base(app)
    {
        Nome = nome;
        Console.Maximo = 3000;
    }

    Loop? _loop;
    Agora? _agora;
    string _status = "";
    readonly List<Evento> _eventos = [];
    long _posEventos;

    // ── abas ──
    [ObservableProperty] private string _aba = "visao";
    public bool NaVisao => Aba == "visao";
    public bool NaEtapa => Aba == "etapa";
    public string ClasseVisao => NaVisao ? "ativo" : "";
    public string ClasseEtapa => NaEtapa ? "ativo" : "";
    partial void OnAbaChanged(string value)
    {
        OnPropertyChanged(nameof(NaVisao)); OnPropertyChanged(nameof(NaEtapa));
        OnPropertyChanged(nameof(ClasseVisao)); OnPropertyChanged(nameof(ClasseEtapa));
    }

    // ── cabeçalho ──
    [ObservableProperty] private bool _existe = true;
    [ObservableProperty] private string _titulo = "";
    [ObservableProperty] private string _status2 = "";
    [ObservableProperty] private string _statusRotulo = "";
    [ObservableProperty] private string _tom = "mute";
    [ObservableProperty] private string _icone = "dot";
    [ObservableProperty] private string _progresso = "";
    [ObservableProperty] private string _porcentagem = "";
    [ObservableProperty] private string _tempo = "";
    [ObservableProperty] private string _custo = "";
    [ObservableProperty] private string _iteracao = "";
    [ObservableProperty] private string _agoraTexto = "";
    [ObservableProperty] private string _agoraTom = "text";
    [ObservableProperty] private string _depois = "";
    [ObservableProperty] private bool _podeIniciar;
    [ObservableProperty] private string _textoIniciar = "Iniciar";
    [ObservableProperty] private bool _executando;
    [ObservableProperty] private bool _pausaPedida;
    [ObservableProperty] private bool _paradaPedida;
    [ObservableProperty] private bool _rascunho;
    [ObservableProperty] private string _mensagem = "";
    [ObservableProperty] private string _mensagemTom = "mute";
    public string TextoPausar => PausaPedida ? "Cancelar pausa" : "Pausar";
    public string DicaPausar => PausaPedida ? "O vigia vai pausar ao fim do passo atual" : "Termina o passo atual e pausa";
    partial void OnPausaPedidaChanged(bool value) { OnPropertyChanged(nameof(TextoPausar)); OnPropertyChanged(nameof(DicaPausar)); }
    public ObservableCollection<FaseBarraVM> Fases { get; } = [];

    // ── alerta ──
    [ObservableProperty] private bool _temAlerta;
    [ObservableProperty] private string _alertaTom = "wait";
    [ObservableProperty] private string _alertaIcone = "person";
    [ObservableProperty] private string _alertaTitulo = "";
    [ObservableProperty] private string _alertaTexto = "";
    [ObservableProperty] private string _alertaDetalhe = "";

    // ── grafo ──
    public ObservableCollection<FaseColunaVM> Colunas { get; } = [];
    [ObservableProperty] private string _planoResumo = "";

    // ── etapa atual ──
    [ObservableProperty] private bool _temIteracao;
    [ObservableProperty] private string _etapaCap = "";
    [ObservableProperty] private string _etapaCapTom = "run";
    [ObservableProperty] private string _etapaTitulo = "";
    [ObservableProperty] private string _etapaSpec = "";
    [ObservableProperty] private string _etapaMeta = "";
    [ObservableProperty] private string _paralelo = "";
    [ObservableProperty] private bool _temParalelo;
    [ObservableProperty] private string _espera = "";
    public ObservableCollection<PassoVM> Stepper { get; } = [];

    // ── plano (sem iteração) ──
    [ObservableProperty] private string _objetivo = "";
    [ObservableProperty] private string _escopo = "";
    [ObservableProperty] private string _prefixo = "";
    [ObservableProperty] private string _regras = "";
    public ObservableCollection<Verificacao> Verificacoes { get; } = [];

    // ── feed ──
    public ObservableCollection<AtividadeVM> Atividades { get; } = [];
    [ObservableProperty] private string _sessaoRotulo = "";
    [ObservableProperty] private string _feedRodape = "";
    [ObservableProperty] private bool _aoVivo;
    [ObservableProperty] private bool _semAtividade;

    public ObservableCollection<MetricaVM> Metricas { get; } = [];

    // ── etapa e logs ──
    [ObservableProperty] private int _etapaSelecionada;
    [ObservableProperty] private string _detCap = "";
    [ObservableProperty] private string _detStatus = "";
    [ObservableProperty] private string _detTom = "mute";
    [ObservableProperty] private string _detTitulo = "";
    [ObservableProperty] private string _detSpec = "";
    [ObservableProperty] private string _detDescricao = "";
    [ObservableProperty] private string _detLinhaResumo = "";
    [ObservableProperty] private string _detSessoesResumo = "";
    [ObservableProperty] private string _detLogTitulo = "";
    [ObservableProperty] private bool _detTemSessoes;
    public ObservableCollection<CelulaVM> DetCelulas { get; } = [];
    public ObservableCollection<LinhaPassoVM> DetPassos { get; } = [];
    public ObservableCollection<SessaoVM> DetSessoes { get; } = [];
    public ConsoleVM Console { get; } = new();

    public void AbrirEtapa(int numero)
    {
        EtapaSelecionada = numero;
        Aba = "etapa";
    }

    partial void OnEtapaSelecionadaChanged(int value)
    {
        Console.Limpar();
        Console.Adicionar(_eventos.Where(e => e.Etapa == value).Select(Linha));
        _assinaturaDetalhe = "";
    }

    static LinhaConsoleVM Linha(Evento e) => new() { Em = e.Em, Nivel = e.Nivel, Texto = e.Texto };

    // ─── atualização ────────────────────────────────────────────────────────

    public override void Atualizar()
    {
        _loop = Ctx.Loops.Ler(Nome);
        Existe = _loop is not null;
        if (_loop is null) { Titulo = "este loop não existe mais"; return; }
        _agora = Ctx.Loops.Agora(Nome);
        _status = Ctx.Loops.StatusExibido(_loop);
        LerEventos();
        if (EtapaSelecionada == 0)
            EtapaSelecionada = _loop.Iteracao?.Etapa ?? _loop.Etapas.LastOrDefault(e => e.Status == StatusEtapa.Entregue)?.Numero ?? 1;
        Cabecalho();
        Grafo();
        EtapaAtual();
        Feed();
        MetricasAtualizar();
        if (NaEtapa) Detalhe();
    }

    void LerEventos()
    {
        var (novos, pos) = Ctx.Loops.LerEventos(Nome, _posEventos);
        if (pos < _posEventos) { _eventos.Clear(); Console.Limpar(); }
        _posEventos = pos;
        if (novos.Count == 0) return;
        _eventos.AddRange(novos);
        if (_eventos.Count > 20000) _eventos.RemoveRange(0, _eventos.Count - 20000);
        Console.Adicionar(novos.Where(e => e.Etapa == EtapaSelecionada).Select(Linha));
    }

    void Cabecalho()
    {
        var loop = _loop!;
        Titulo = loop.Titulo;
        Status2 = _status;
        StatusRotulo = StatusLoop.Rotulo(_status).ToUpperInvariant();
        Tom = StatusLoop.Tom(_status);
        Icone = Resumo.IconeDoStatus(_status);
        Progresso = $"{loop.Entregues} de {loop.TotalEtapas} etapas";
        Porcentagem = Formatos.Porcentagem(loop.Entregues, loop.TotalEtapas);
        Resumo.SincronizarFases(Fases, loop, _status);
        Tempo = Formatos.Cronometro(Resumo.Tempo(loop, _status));
        Custo = Formatos.Custo(loop.Totais.Custo);
        var it = loop.Iteracao;
        Iteracao = it is null ? $"{loop.Totais.Iteracoes} de {loop.TotalEtapas}" : $"{it.Numero} de {loop.TotalEtapas}";
        if (it is not null && it.PassoAtual < Passos_.Length)
        {
            var desde = _agora?.PassoDesde is { } d && _status == StatusLoop.Executando ? " · há " + Formatos.Duracao(Formatos.AgoraMs() - d) : "";
            var tarefas = Resumo.TarefasTexto(_agora, loop);
            AgoraTexto = $"{Passos.Nome(Passos_[it.PassoAtual])}{desde}{(tarefas.Length > 0 ? " · " + tarefas : "")}";
            AgoraTom = _status == StatusLoop.Executando ? "run" : StatusLoop.Tom(_status);
        }
        else
        {
            AgoraTexto = _status == StatusLoop.Concluido ? "todas as etapas entregues" : _status == StatusLoop.Rascunho ? "plano aguardando aprovação" : "entre etapas";
            AgoraTom = _status == StatusLoop.Concluido ? "ok" : "mute";
        }
        var proxima = it is null ? loop.ProximaEtapa() : loop.Etapas.FirstOrDefault(e => e.Numero > it.Etapa && e.Status != StatusEtapa.Entregue);
        Depois = proxima is null ? "—" : $"{proxima.Numero} · {proxima.Titulo}";

        Executando = _status == StatusLoop.Executando;
        Rascunho = _status == StatusLoop.Rascunho;
        PodeIniciar = !Executando && !Rascunho && _status != StatusLoop.Concluido;
        TextoIniciar = _status == StatusLoop.Pendente && loop.Totais.Execucoes == 0 ? "Iniciar" : "Continuar";
        var ctl = Ctx.Loops.LerControle(Nome);
        PausaPedida = Executando && ctl?.Pausar == true;
        ParadaPedida = Executando && ctl?.Parar == true;

        var ue = loop.UltimaExecucao;
        TemAlerta = _status is StatusLoop.Aguardando or StatusLoop.Falhou or StatusLoop.Interrompido or StatusLoop.Pausado || PausaPedida;
        AlertaTom = _status switch { StatusLoop.Aguardando => "wait", StatusLoop.Falhou => "err", StatusLoop.Pausado => "warn", _ => PausaPedida ? "warn" : "text" };
        AlertaIcone = _status switch { StatusLoop.Aguardando => "person", StatusLoop.Falhou => "x", StatusLoop.Pausado => "pause", _ => PausaPedida ? "pause" : "stop" };
        var ha = Formatos.Ha(Formatos.LerIso(ue?.Fim));
        (AlertaTitulo, AlertaTexto, AlertaDetalhe) = _status switch
        {
            StatusLoop.Aguardando => ($"Aguardando você · {ha}", ue?.OQueFazer ?? "veja o motivo e continue", ue?.Motivo ?? ""),
            StatusLoop.Falhou => ($"O loop falhou · {ha}", ue?.Motivo ?? "", "Corrija a causa e continue: o loop retoma do passo em que parou."),
            StatusLoop.Pausado => ($"Pausado · {ha}", ue?.Motivo ?? "pausado", "Continuar retoma do passo em que parou."),
            StatusLoop.Interrompido when loop.Status == StatusLoop.Executando => ("Interrompido", "o processo do vigia não está mais rodando", "Continuar retoma do passo em que parou."),
            StatusLoop.Interrompido => ($"Interrompido · {ha}", ue?.Motivo ?? "", "Continuar retoma do passo em que parou."),
            _ when PausaPedida => ("Pausa pedida", "o vigia termina o passo atual e pausa", ""),
            _ => ("", "", ""),
        };
    }

    static readonly string[] Passos_ = Devkit.Core.Modelo.Passos.Ordem;

    void Grafo()
    {
        var loop = _loop!;
        var it = loop.Iteracao;
        var faseAtual = Resumo.FaseAtual(loop);
        var proximaComSpec = _agora?.Paralelo is { Length: > 0 } && _status == StatusLoop.Executando && it is not null
            ? loop.Etapas.FirstOrDefault(e => e.Numero == it.Etapa + 1) : null;
        PlanoResumo = $" · {loop.Fases.Count} fases · {loop.Entregues} de {loop.TotalEtapas} etapas entregues";
        while (Colunas.Count > loop.Fases.Count) Colunas.RemoveAt(Colunas.Count - 1);
        for (var i = 0; i < loop.Fases.Count; i++)
        {
            if (i >= Colunas.Count) Colunas.Add(new FaseColunaVM { Indice = i });
            var f = loop.Fases[i];
            var col = Colunas[i];
            var entregues = f.Etapas.Count(e => e.Status == StatusEtapa.Entregue);
            col.Cap = $"FASE {i + 1}";
            col.Nome = f.Nome;
            col.Rotulo = $"{entregues}/{f.Etapas.Count}";
            col.Fracao = f.Etapas.Count == 0 ? 0 : (double)entregues / f.Etapas.Count;
            col.Atual = i == faseAtual && it is not null;
            var tomAtual = StatusLoop.Tom(_status) is "mute" or "text" ? "run" : StatusLoop.Tom(_status);
            col.Tom = entregues == f.Etapas.Count && f.Etapas.Count > 0 ? "ok" : col.Atual ? tomAtual : "mute";
            col.Ultima = i == loop.Fases.Count - 1;
            Resumo.Sincronizar(col.Nos, f.Etapas, e => e.Numero.ToString(), n => n.Numero.ToString(), e => new NoVM { Numero = e.Numero }, (n, e) =>
            {
                n.Titulo = e.Titulo;
                n.Ultimo = e == f.Etapas[^1];
                n.Atual = false;
                n.Recuperou = false;
                n.Cheio = false;
                if (e.Status == StatusEtapa.Entregue)
                {
                    n.Tom = "ok"; n.Icone = "check"; n.ComIcone = true;
                    n.Sub = $"entregue · {Formatos.Cronometro(e.DuracaoMs ?? 0)}"; n.SubTom = "mute";
                    n.Recuperou = e.Passos?.Any(p => p.Recuperacoes?.Count > 0) == true;
                    n.ConectorTom = "ok";
                }
                else if (it is not null && it.Etapa == e.Numero)
                {
                    var t = StatusLoop.Tom(_status);
                    n.Tom = t is "mute" ? "run" : t;
                    n.Icone = Resumo.IconeDoStatus(_status) is "dot" ? "play" : Resumo.IconeDoStatus(_status);
                    n.ComIcone = true;
                    n.Cheio = true;
                    n.Atual = true;
                    var passo = it.PassoAtual < Passos_.Length ? Passos.Nome(Passos_[it.PassoAtual]) : "";
                    var tarefas = it.PassoAtual == 3 && _agora?.Tarefas is { Total: > 0 } tt ? $" · {tt.Feitas}/{tt.Total}" : "";
                    n.Sub = _status == StatusLoop.Executando ? $"agora · {passo}{tarefas}" : $"{StatusLoop.Rotulo(_status)} · {passo}";
                    n.SubTom = n.Tom;
                    n.Recuperou = it.Passos.Any(p => p.Recuperacoes?.Count > 0);
                    n.ConectorTom = "mute";
                }
                else
                {
                    n.Tom = "mute"; n.Icone = ""; n.ComIcone = false;
                    var temSpec = Directory.Exists(Ctx.Loops.Caminhos.Loop(Nome).Spec(e.Spec));
                    if (proximaComSpec == e) { n.Sub = "proposta em paralelo"; n.SubTom = "run"; }
                    else if (temSpec && !e.SpecPronta) { n.Sub = "proposta pronta"; n.SubTom = "run"; }
                    else { n.Sub = e.SpecPronta ? "pendente · spec pronta" : "pendente"; n.SubTom = "mute"; }
                    n.ConectorTom = "mute";
                }
            });
        }
    }

    void EtapaAtual()
    {
        var loop = _loop!;
        var it = loop.Iteracao;
        TemIteracao = it is not null;
        Objetivo = loop.Objetivo;
        Escopo = loop.Config.Escopo.Count == 0 ? "repositório inteiro" : string.Join(", ", loop.Config.Escopo);
        Prefixo = loop.Config.PrefixoCommit;
        Regras = loop.Config.Regras.Trim();
        if (Verificacoes.Count != loop.Config.Verificacoes.Count)
        {
            Verificacoes.Clear();
            foreach (var v in loop.Config.Verificacoes) Verificacoes.Add(v);
        }
        if (it is null) { Stepper.Clear(); TemParalelo = false; return; }
        var etapa = loop.Etapa(it.Etapa);
        var em = _status == StatusLoop.Executando ? "EM ANDAMENTO" : StatusLoop.Rotulo(_status).ToUpperInvariant();
        EtapaCap = $"ETAPA {it.Etapa} DE {loop.TotalEtapas} · {em}";
        EtapaCapTom = _status == StatusLoop.Executando ? "run" : StatusLoop.Tom(_status);
        EtapaTitulo = etapa?.Titulo ?? it.Titulo;
        EtapaSpec = etapa is null ? "" : Ctx.Loops.Caminhos.Loop(Nome).Relativo(Ctx.Loops.Caminhos.Loop(Nome).Spec(etapa.Spec)) + "/";
        var inicio = Formatos.LerIso(it.Inicio);
        var dur = it.Passos.Sum(p => p.DuracaoMs) + RodandoMs(it);
        EtapaMeta = $"iniciada {(inicio is null ? "" : Formatos.HoraCurta(inicio.Value))} · {Formatos.Cronometro(dur)} · {Formatos.Custo(it.Passos.Sum(p => p.Custo))}";
        Paralelo = _agora?.Paralelo ?? "";
        TemParalelo = _status == StatusLoop.Executando && Paralelo.Length > 0;
        Espera = _status == StatusLoop.Executando ? _agora?.Espera ?? "" : "";
        while (Stepper.Count < 7) Stepper.Add(new PassoVM { Indice = Stepper.Count });
        for (var i = 0; i < 7; i++)
        {
            var p = it.Passos.ElementAtOrDefault(i) ?? new Passo { Id = Passos_[i] };
            var vm = Stepper[i];
            var rodando = p.Situacao == Situacao.Rodando && _status == StatusLoop.Executando;
            var situacao = p.Situacao == Situacao.Rodando && !rodando ? Situacao.Pendente : p.Situacao;
            vm.Nome = Passos.Nome(Passos_[i]);
            vm.Tom = Situacao.Tom(situacao);
            vm.Icone = PassoVM.IconeDe(situacao);
            vm.ComIcone = vm.Icone.Length > 0;
            vm.Girando = rodando;
            vm.Ativo = rodando || (i == it.PassoAtual && _status != StatusLoop.Executando && situacao != Situacao.Ok);
            vm.FundoTom = rodando ? "run" : vm.Ativo ? (situacao == Situacao.Pendente ? StatusLoop.Tom(_status) : Situacao.Tom(situacao)) : "";
            vm.NomeTom = vm.Ativo ? vm.FundoTom : "text";
            vm.Pendente = situacao == Situacao.Pendente && !vm.Ativo;
            var ms = p.DuracaoMs + (rodando ? RodandoMs(it) : 0);
            vm.Duracao = ms > 0 || p.Tentativas > 0 ? Formatos.Cronometro(ms) : "";
            vm.Custo = p.Custo > 0 ? Formatos.Custo(p.Custo) : p.Tentativas > 0 ? "–" : "";
            vm.Tentativas = p.Tentativas > 1 ? $"{p.Tentativas} tentativas" : "";
            var recs = p.Recuperacoes?.Count ?? 0;
            vm.Recuperado = recs > 0;
            vm.RecuperadoTexto = p.Recuperacoes?.Any(r => r.Resolvida) == true ? "recuperado" : recs > 0 ? $"{recs} recuperação(ões)" : "";
            vm.TemTarefas = i == 3 && (rodando || vm.Ativo) && _agora?.Tarefas is { Total: > 0 };
            if (vm.TemTarefas && _agora?.Tarefas is { } t)
            {
                vm.TarefasFracao = (double)t.Feitas / t.Total;
                vm.TarefasTexto = $"{t.Feitas}/{t.Total} tarefas";
                vm.TarefaAtual = string.IsNullOrEmpty(t.Atual) ? "" : $"Tarefa {Math.Min(t.Feitas + 1, t.Total)} · {t.Atual}";
            }
            vm.Detalhe = situacao == Situacao.Falhou ? p.Detalhe ?? "" : "";
            vm.Ultimo = i == 6;
            vm.ConectorTom = situacao is Situacao.Ok or Situacao.Aviso or Situacao.Pulado ? "ok" : "mute";
        }
    }

    long RodandoMs(Iteracao it) =>
        _status == StatusLoop.Executando && it.Passos.Any(p => p.Situacao == Situacao.Rodando) && _agora?.PassoDesde is { } d
            ? Math.Max(0, Formatos.AgoraMs() - d) : 0;

    void Feed()
    {
        var lista = _agora?.Atividades ?? [];
        var ultimas = lista.TakeLast(9).ToList();
        if (Atividades.Count != ultimas.Count || Atividades.Zip(ultimas).Any(p => p.First.Em != p.Second.Em || p.First.Texto.Trim('“', '”') != p.Second.Texto))
        {
            Atividades.Clear();
            foreach (var a in ultimas) Atividades.Add(new AtividadeVM(a));
        }
        SemAtividade = Atividades.Count == 0;
        AoVivo = _status == StatusLoop.Executando;
        var s = _agora?.SessaoAtual;
        SessaoRotulo = s is not null && AoVivo ? $"{s.Rotulo} · {s.Turnos} turnos" : _agora?.Sessoes.LastOrDefault() is { } u ? $"{u.Rotulo} · {u.Turnos} turnos" : "";
        var sessoes = _agora?.Sessoes ?? [];
        FeedRodape = _loop!.Iteracao is null ? $"{_loop.Totais.Sessoes} sessões no loop · {Formatos.Custo(_loop.Totais.Custo)}"
            : $"{sessoes.Count} sessões nesta etapa · {Formatos.Custo(sessoes.Sum(x => x.Custo))}";
    }

    void MetricasAtualizar()
    {
        var t = _loop!.Totais;
        var media = t.Sessoes > 0 ? t.Custo / t.Sessoes : 0;
        var propostas = Math.Max(0, t.Commits - t.Entregues);
        var lista = new List<MetricaVM>
        {
            new("Iterações", t.Iteracoes.ToString(), $"{t.Entregues} entregues{(_loop.Iteracao is null ? "" : " · 1 em andamento")}"),
            new("Sessões do agente", t.Sessoes.ToString(), $"média de {Formatos.Custo(media)} por sessão"),
            new("Verificações", t.Verificacoes.ToString(), $"{t.Execucoes} execução(ões) do vigia"),
            new("Correções", t.Correcoes.ToString(), "ajustes feitos nas verificações"),
            new("Recuperações", $"{t.RecuperacoesResolvidas}/{t.Recuperacoes}",
                t.Recuperacoes == 0 ? "nenhuma falha até agora" : t.RecuperacoesResolvidas == t.Recuperacoes ? "todas resolvidas sozinho" : $"{t.Recuperacoes - t.RecuperacoesResolvidas} sem solução",
                t.Recuperacoes == 0 ? "text" : t.RecuperacoesResolvidas == t.Recuperacoes ? "ok" : "warn"),
            new("Commits", t.Commits.ToString(), $"{t.Entregues} entregas · {propostas} propostas"),
        };
        if (Metricas.Count != lista.Count || !Metricas.SequenceEqual(lista))
        {
            Metricas.Clear();
            foreach (var m in lista) Metricas.Add(m);
        }
    }

    // ─── detalhe da etapa ───────────────────────────────────────────────────

    string _assinaturaDetalhe = "";

    void Detalhe()
    {
        var loop = _loop!;
        var etapa = loop.Etapa(EtapaSelecionada);
        if (etapa is null) return;
        var c = Ctx.Loops.Caminhos.Loop(Nome);
        var fase = loop.FaseDa(etapa.Numero);
        var faseNum = loop.Fases.IndexOf(fase!) + 1;
        var it = loop.Iteracao is { } i && i.Etapa == etapa.Numero ? i : null;
        var entregue = etapa.Status == StatusEtapa.Entregue;
        DetCap = $"ETAPA {etapa.Numero} DE {loop.TotalEtapas} · FASE {faseNum}";
        (DetStatus, DetTom) = entregue ? ("ENTREGUE", "ok")
            : it is not null ? (_status == StatusLoop.Executando ? "EM ANDAMENTO" : StatusLoop.Rotulo(_status).ToUpperInvariant(), _status == StatusLoop.Executando ? "run" : StatusLoop.Tom(_status))
            : ("PENDENTE", "mute");
        DetTitulo = etapa.Titulo;
        DetSpec = c.Relativo(c.SpecAtualOuArquivada(etapa.Spec)) + "/";
        DetDescricao = etapa.Descricao;
        DetLogTitulo = $"Log da etapa {etapa.Numero}{(it is not null && _status == StatusLoop.Executando ? " · ao vivo" : "")}";

        var passos = it?.Passos ?? etapa.Passos ?? [];
        var celulas = new List<CelulaVM>();
        var recs = passos.SelectMany(p => p.Recuperacoes ?? []).ToList();
        var recTexto = recs.Count == 0 ? "nenhuma" : $"{recs.Count(r => r.Resolvida)}/{recs.Count} resolvida{(recs.Count == 1 ? "" : "s")}";
        var recTom = recs.Count == 0 ? "text" : recs.All(r => r.Resolvida) ? "ok" : "warn";
        if (entregue)
        {
            celulas.Add(new("Commit", string.IsNullOrEmpty(etapa.Commit) ? "—" : etapa.Commit!, "text"));
            celulas.Add(new("Entregue", Formatos.LerIso(etapa.EntregueEm) is { } d ? $"{d.ToLocalTime():dd/MM HH:mm}" : "—"));
            celulas.Add(new("Duração", Formatos.Cronometro(etapa.DuracaoMs ?? 0)));
            celulas.Add(new("Custo", Formatos.Custo(etapa.Custo ?? 0)));
            celulas.Add(new("Iteração", etapa.Iteracao?.ToString() ?? "—"));
            celulas.Add(new("Recuperações", recTexto, recTom, false));
        }
        else if (it is not null)
        {
            var passoAtual = it.PassoAtual < 7 ? Passos.Nome(Passos_[it.PassoAtual]) : "—";
            var tarefas = it.PassoAtual == 3 && _agora?.Tarefas is { Total: > 0 } t ? $" · {t.Feitas}/{t.Total}" : "";
            celulas.Add(new("Passo atual", passoAtual + tarefas, _status == StatusLoop.Executando ? "run" : StatusLoop.Tom(_status), false));
            celulas.Add(new("Iniciada", Formatos.LerIso(it.Inicio) is { } d ? $"{d.ToLocalTime():HH:mm:ss}" : "—"));
            celulas.Add(new("Duração até agora", Formatos.Cronometro(it.Passos.Sum(p => p.DuracaoMs) + RodandoMs(it))));
            celulas.Add(new("Custo até agora", Formatos.Custo(it.Passos.Sum(p => p.Custo))));
            celulas.Add(new("Recuperações", recTexto, recTom, false));
        }
        else
        {
            celulas.Add(new("Spec", etapa.SpecPronta ? "pronta (escrita por uma pessoa)" : "será proposta pelo agente", "text", false));
            celulas.Add(new("Fase", fase?.Nome ?? "", "text", false));
        }
        var concluidos = passos.Count(p => p.Situacao is Situacao.Ok or Situacao.Aviso or Situacao.Pulado);
        DetLinhaResumo = passos.Count == 0 ? " · ainda não começou" : $" · {concluidos} de 7 passos concluídos{(recs.Count > 0 ? $" · {recs.Count} recuperação(ões)" : "")}";

        // sessões
        List<SessaoResumo> sessoes = it is not null ? _agora?.Sessoes ?? [] : etapa.Sessoes ?? SessoesDosArquivos(etapa.Numero);
        var assinatura = $"{etapa.Numero}|{_status}|{string.Join(",", passos.Select(p => $"{p.Situacao}{p.Tentativas}{p.DuracaoMs / 1000}{p.Recuperacoes?.Count}"))}|{sessoes.Count}|{celulas.Count}|{string.Join(",", celulas.Select(x => x.Valor))}";
        if (assinatura == _assinaturaDetalhe) return;
        _assinaturaDetalhe = assinatura;

        DetCelulas.Clear();
        foreach (var x in celulas) DetCelulas.Add(x);

        DetPassos.Clear();
        for (var k = 0; k < 7; k++)
        {
            var p = passos.ElementAtOrDefault(k) ?? new Passo { Id = Passos_[k] };
            var rodando = p.Situacao == Situacao.Rodando && _status == StatusLoop.Executando && it is not null;
            var sit = p.Situacao == Situacao.Rodando && !rodando ? Situacao.Pendente : p.Situacao;
            var nRec = p.Recuperacoes?.Count ?? 0;
            var meta = new List<string>();
            if (p.Tentativas > 1) meta.Add($"{p.Tentativas} tentativas");
            if (nRec > 0) meta.Add($"{nRec} recuperação{(nRec == 1 ? "" : "ões")}");
            var icone = PassoVM.IconeDe(sit);
            DetPassos.Add(new LinhaPassoVM
            {
                Nome = Passos.Nome(Passos_[k]),
                Tom = Situacao.Tom(sit),
                Icone = rodando ? "play" : icone,
                Numero = (k + 1).ToString(),
                Meta = string.Join(" · ", meta),
                MetaTom = sit == Situacao.Falhou ? "err" : "warn",
                Detalhe = p.Detalhe ?? "",
                Duracao = p.Tentativas > 0 ? Formatos.Cronometro(p.DuracaoMs + (rodando ? RodandoMs(it!) : 0)) : "",
                Custo = p.Custo > 0 ? Formatos.Custo(p.Custo) : p.Tentativas > 0 ? "–" : "",
                Pendente = sit == Situacao.Pendente && !rodando,
                Ativo = rodando,
                Ultimo = k == 6,
                ConectorTom = sit is Situacao.Ok or Situacao.Aviso or Situacao.Pulado ? "ok" : "mute",
                Recuperacoes = (p.Recuperacoes ?? []).Select(r => new RecuperacaoVM(r)).ToList(),
            });
        }

        DetSessoes.Clear();
        foreach (var s in sessoes) DetSessoes.Add(SessaoVM.De(s));
        if (it is not null && _status == StatusLoop.Executando && _agora?.SessaoAtual is { } atual)
            DetSessoes.Add(new SessaoVM
            {
                Nome = SessaoVM.NomeDe(atual.Rotulo) + " · ativa", Rotulo = atual.Rotulo, Custo = "…",
                Meta = $"{Formatos.Cronometro(Formatos.AgoraMs() - atual.Inicio)} · {atual.Turnos} turnos", Tom = "run",
            });
        DetTemSessoes = DetSessoes.Count > 0;
        DetSessoesResumo = $" · {DetSessoes.Count} sessões · {Formatos.Custo(sessoes.Sum(s => s.Custo))} · {sessoes.Sum(s => s.Turnos)} turnos";
    }

    /// <summary>Etapas entregues por versões antigas (sem <c>sessoes</c>): lê o fim de cada stream.</summary>
    List<SessaoResumo> SessoesDosArquivos(int numero)
    {
        var pasta = Ctx.Loops.Caminhos.Loop(Nome).Sessoes;
        var lista = new List<SessaoResumo>();
        if (!Directory.Exists(pasta)) return lista;
        var sufixo = $"-{numero:00}";
        foreach (var f in Directory.GetFiles(pasta, "*.jsonl").Order())
        {
            var nome = Path.GetFileNameWithoutExtension(f);
            var rotulo = nome.Length > 7 ? nome[7..] : nome;
            var partes = rotulo.Split('-');
            if (partes.Length < 2 || $"-{partes[1]}" != sufixo || partes[0] == "antecipar") continue;
            try
            {
                var ultima = File.ReadLines(f).LastOrDefault(l => l.Contains("\"type\":\"result\""));
                if (ultima is null) continue;
                var r = Claude.LerLinha(ultima, Ctx.Raiz).Resultado;
                if (r is not { } res) continue;
                lista.Add(new SessaoResumo
                {
                    Rotulo = rotulo, Ok = !(res.TryGetProperty("is_error", out var ie) && ie.ValueKind == System.Text.Json.JsonValueKind.True),
                    Custo = res.TryGetProperty("total_cost_usd", out var c) ? c.GetDouble() : 0,
                    Turnos = res.TryGetProperty("num_turns", out var t) ? t.GetInt32() : 0,
                    DuracaoMs = res.TryGetProperty("duration_ms", out var d) ? d.GetInt64() : 0,
                });
            }
            catch { }
        }
        return lista;
    }

    // ─── ações ──────────────────────────────────────────────────────────────

    [RelayCommand] void VerVisao() => Aba = "visao";
    [RelayCommand] void VerEtapa() { Aba = "etapa"; _assinaturaDetalhe = ""; Atualizar(); }
    [RelayCommand] void TodosOsLoops() => App.Navegar("loops");

    [RelayCommand]
    void AbrirLogs()
    {
        EtapaSelecionada = _loop?.Iteracao?.Etapa ?? EtapaSelecionada;
        VerEtapa();
    }

    [RelayCommand]
    void AbrirEtapaDoGrafo(int numero)
    {
        EtapaSelecionada = numero;
        VerEtapa();
    }

    [RelayCommand]
    void EtapaAnterior()
    {
        if (EtapaSelecionada > 1) { EtapaSelecionada--; Atualizar(); }
    }

    [RelayCommand]
    void EtapaSeguinte()
    {
        if (_loop is not null && EtapaSelecionada < _loop.TotalEtapas) { EtapaSelecionada++; Atualizar(); }
    }

    void Avisar(string texto, string tom = "mute") { Mensagem = texto; MensagemTom = tom; }

    [RelayCommand]
    void Iniciar()
    {
        try
        {
            Ctx.Loops.IniciarVigia(Nome);
            Avisar("vigia iniciado: o loop continua mesmo se você fechar o devkit", "run");
        }
        catch (Exception ex) { Avisar(ex.Message, "err"); }
        Atualizar();
    }

    [RelayCommand]
    void Pausar()
    {
        Ctx.Loops.PedirPausa(Nome, !PausaPedida);
        Atualizar();
    }

    [RelayCommand]
    void Parar()
    {
        Ctx.Loops.PedirParada(Nome);
        Avisar("parada pedida: o vigia encerra a sessão em andamento", "warn");
        Atualizar();
    }

    [RelayCommand]
    void Aprovar()
    {
        Ctx.Loops.Aprovar(Nome);
        Avisar("plano aprovado: o loop está pronto para iniciar", "ok");
        Atualizar();
    }

    [RelayCommand]
    void Descartar()
    {
        try
        {
            Ctx.Loops.Descartar(Nome);
            App.Navegar("loops");
        }
        catch (Exception ex) { Avisar(ex.Message, "err"); }
    }
}
