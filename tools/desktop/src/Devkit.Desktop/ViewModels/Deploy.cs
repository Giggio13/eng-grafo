using System.Collections.ObjectModel;
using Avalonia.Threading;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Devkit.Core.Deploy;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Desktop.ViewModels;

public sealed partial class AmbienteVM : ObservableObject
{
    public required string Id { get; init; }
    public required AmbienteDeploy Config { get; init; }
    [ObservableProperty] private string _nome = "";
    [ObservableProperty] private string _descricao = "";
    [ObservableProperty] private string _icone = "flask";
    [ObservableProperty] private string _tom = "run";
    [ObservableProperty] private bool _selecionado;
    [ObservableProperty] private bool _disponivel = true;
    [ObservableProperty] private string _motivo = "";
    [ObservableProperty] private string _noAr = "—";
    [ObservableProperty] private string _noArMeta = "";
    [ObservableProperty] private string _estado = "";
    [ObservableProperty] private string _estadoTom = "mute";
    public string Classe => Selecionado ? "sel" : "";
    partial void OnSelecionadoChanged(bool value) => OnPropertyChanged(nameof(Classe));
}

public sealed record CommitVM(string Hash, string Assunto, string Meta);

public sealed record MarcoResumoVM(string Nome, bool Paralelo, string Etapas);

public sealed partial class EtapaPipeVM : ObservableObject
{
    public required string Marco { get; init; }
    public required string Id { get; init; }
    [ObservableProperty] private string _nome = "";
    [ObservableProperty] private string _duracao = "";
    [ObservableProperty] private string _detalhe = "";
    [ObservableProperty] private string _tom = "mute";
    [ObservableProperty] private string _icone = "";
    [ObservableProperty] private bool _comIcone;
    [ObservableProperty] private bool _girando;
    [ObservableProperty] private bool _selecionada;
    [ObservableProperty] private bool _rodando;
    public string Classe => Selecionada ? "sel" : Rodando ? "rodando" : "";
    partial void OnSelecionadaChanged(bool value) => OnPropertyChanged(nameof(Classe));
    partial void OnRodandoChanged(bool value) => OnPropertyChanged(nameof(Classe));
}

public sealed partial class MarcoVM : ObservableObject
{
    public required string Id { get; init; }
    [ObservableProperty] private string _nome = "";
    [ObservableProperty] private string _sub = "";
    [ObservableProperty] private string _tom = "mute";
    [ObservableProperty] private string _icone = "";
    [ObservableProperty] private bool _girando;
    [ObservableProperty] private string _contagem = "";
    [ObservableProperty] private bool _paralelo;
    [ObservableProperty] private bool _ativo;
    [ObservableProperty] private bool _ultimo;
    [ObservableProperty] private string _setaTom = "mute";
    public string Classe => Ativo ? "ativo" : "";
    partial void OnAtivoChanged(bool value) => OnPropertyChanged(nameof(Classe));
    public ObservableCollection<EtapaPipeVM> Etapas { get; } = [];
}

public sealed class HistoricoVM
{
    public required string Id { get; init; }
    public required string Quando { get; init; }
    public required string Ambiente { get; init; }
    public required string AmbienteTom { get; init; }
    public required string Commit { get; init; }
    public required string Branch { get; init; }
    public required string Quem { get; init; }
    public required string Duracao { get; init; }
    public required string Desfecho { get; init; }
    public required string Tom { get; init; }
    public required string Mensagem { get; init; }
    public List<string> Segmentos { get; init; } = [];
}

/// <summary>Deploy: preparar, em andamento (pipeline + console + painel), desfecho e histórico.</summary>
public sealed partial class DeployVM : PaginaVM
{
    public DeployVM(PrincipalVM app) : base(app)
    {
        _rapido = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(300) };
        _rapido.Tick += (_, _) => { if (_execucao is not null) AtualizarAndamento(); };
    }
    public override string NavId => "deploy";

    readonly DispatcherTimer _rapido;
    ExecutorDeDeploy? _execucao;
    Task? _tarefa;
    CancellationTokenSource? _cancelar;
    string? _vendoId;
    int _linhasLidas;
    string _logDe = "";

    [ObservableProperty] private string _aba = "preparar";
    public bool NaPreparacao => Aba == "preparar";
    public bool NoAndamento => Aba == "andamento";
    public bool NoHistorico => Aba == "historico";
    public string ClassePreparar => NaPreparacao ? "ativo" : "";
    public string ClasseAndamento => NoAndamento ? "ativo" : "";
    public string ClasseHistorico => NoHistorico ? "ativo" : "";
    partial void OnAbaChanged(string value)
    {
        foreach (var n in new[] { nameof(NaPreparacao), nameof(NoAndamento), nameof(NoHistorico), nameof(ClassePreparar), nameof(ClasseAndamento), nameof(ClasseHistorico) })
            OnPropertyChanged(n);
        Atualizar();
    }

    [ObservableProperty] private string _projeto = "";
    [ObservableProperty] private bool _configurado;
    [ObservableProperty] private string _ultimoTom = "mute";

    // ── preparar ──
    public ObservableCollection<AmbienteVM> Ambientes { get; } = [];
    public ObservableCollection<CommitVM> Commits { get; } = [];
    public ObservableCollection<MarcoResumoVM> MarcosPrevia { get; } = [];
    [ObservableProperty] private string _branch = "";
    [ObservableProperty] private string _commitAtual = "";
    [ObservableProperty] private string _destinoBranch = "";
    [ObservableProperty] private string _commitsTitulo = "";
    [ObservableProperty] private string _codigo = "";
    [ObservableProperty] private string _codigoDigitado = "";
    [ObservableProperty] private bool _exigeCodigo;
    [ObservableProperty] private string _confirmacaoTexto = "";
    [ObservableProperty] private string _textoPublicar = "";
    [ObservableProperty] private bool _podePublicar;
    [ObservableProperty] private string _erro = "";
    [ObservableProperty] private string _etapasResumo = "";
    partial void OnCodigoDigitadoChanged(string value) => AtualizarConfirmacao();

    AmbienteVM? Selecionado => Ambientes.FirstOrDefault(a => a.Selecionado);

    // ── andamento ──
    [ObservableProperty] private bool _temRegistro;
    [ObservableProperty] private string _regAmbiente = "";
    [ObservableProperty] private string _regAmbienteTom = "mute";
    [ObservableProperty] private string _regCommit = "";
    [ObservableProperty] private string _regBranch = "";
    [ObservableProperty] private string _regQuem = "";
    [ObservableProperty] private string _regDesfecho = "";
    [ObservableProperty] private string _regTom = "run";
    [ObservableProperty] private string _regTempo = "";
    [ObservableProperty] private double _regFracao;
    [ObservableProperty] private string _regContagem = "";
    [ObservableProperty] private string _regPorcentagem = "";
    [ObservableProperty] private string _regAgora = "";
    [ObservableProperty] private string _regAgoraTom = "run";
    [ObservableProperty] private string _regDireita = "";
    [ObservableProperty] private bool _executandoAqui;
    public ObservableCollection<MarcoVM> Marcos { get; } = [];
    public ConsoleVM Console { get; } = new();

    // ── painel da etapa ──
    [ObservableProperty] private bool _painelAberto;
    [ObservableProperty] private string _painelCap = "";
    [ObservableProperty] private string _painelNome = "";
    [ObservableProperty] private string _painelSituacao = "";
    [ObservableProperty] private string _painelTom = "mute";
    [ObservableProperty] private string _painelDuracao = "";
    [ObservableProperty] private string _painelInicio = "";
    [ObservableProperty] private string _painelDetalhe = "";
    [ObservableProperty] private string _painelComando = "";
    [ObservableProperty] private bool _painelAoVivo;
    public ObservableCollection<string> PainelSaida { get; } = [];
    (string marco, string etapa)? _selecionada;

    // ── desfecho ──
    [ObservableProperty] private bool _temBanner;
    [ObservableProperty] private string _bannerTom = "ok";
    [ObservableProperty] private string _bannerIcone = "check";
    [ObservableProperty] private string _bannerTitulo = "";
    [ObservableProperty] private string _bannerTexto = "";
    [ObservableProperty] private string _bannerPuladas = "";
    [ObservableProperty] private string _bannerLog = "";
    public ObservableCollection<string> BannerAvisos { get; } = [];
    public string ArquivoDoLog { get; private set; } = "";

    // ── histórico ──
    public ObservableCollection<HistoricoVM> Historico { get; } = [];
    [ObservableProperty] private bool _historicoVazio;

    public override void Atualizar()
    {
        Projeto = Ctx.NomeDoProjeto;
        var cfg = Ctx.Config.Deploy;
        Configurado = cfg is { Ambientes.Count: > 0, Marcos.Count: > 0 };
        var hist = ExecutorDeDeploy.Historico(Ctx.Caminhos);
        UltimoTom = hist.FirstOrDefault() is { } u ? DesfechoDeploy.Tom(u.Desfecho) : "mute";
        if (!Configurado) return;
        if (NaPreparacao) AtualizarPreparacao(cfg!, hist);
        if (NoAndamento) AtualizarAndamento();
        if (NoHistorico) AtualizarHistorico(hist);
    }

    // ─── preparar ───────────────────────────────────────────────────────────

    void AtualizarPreparacao(ConfigDeploy cfg, List<RegistroDeploy> hist)
    {
        Branch = Ctx.TemGit ? Ctx.Git.Branch : "sem git";
        CommitAtual = Ctx.TemGit ? Ctx.Git.HeadCurto : "";
        Resumo.Sincronizar(Ambientes, cfg.Ambientes, a => a.Id, v => v.Id, a => new AmbienteVM { Id = a.Id, Config = a }, (v, a) =>
        {
            v.Nome = Maiuscula(string.IsNullOrEmpty(a.Nome) ? a.Id : a.Nome);
            var codigo = a.Confirmacao == "codigo";
            v.Descricao = a.Descricao ?? (codigo ? "Usuários reais · exige código de confirmação" : "Para validar com a equipe antes de liberar");
            v.Icone = codigo ? "shield" : "flask";
            v.Tom = codigo ? "warn" : "run";
            v.Disponivel = string.IsNullOrEmpty(a.ExigeBranch) || a.ExigeBranch == Branch;
            v.Motivo = v.Disponivel ? "" : $"Só aceita deploy da branch {a.ExigeBranch} (você está em {Branch})";
            var ultimos = hist.Where(h => h.Ambiente == a.Id).ToList();
            var noAr = ultimos.FirstOrDefault(h => h.Desfecho is DesfechoDeploy.Sucesso or DesfechoDeploy.Avisos);
            v.NoAr = noAr is null ? "—" : noAr.Commit;
            v.NoArMeta = noAr is null ? "nenhum deploy registrado" : $"{Formatos.Ha(Formatos.LerIso(noAr.Inicio))} · {noAr.Quem}";
            var ultimo = ultimos.FirstOrDefault();
            if (ultimo is null) { v.Estado = "Primeiro deploy neste ambiente"; v.EstadoTom = "mute"; }
            else if (ultimo.Desfecho == DesfechoDeploy.Falha) { v.Estado = $"Último deploy ({ultimo.Commit}) falhou {Formatos.Ha(Formatos.LerIso(ultimo.Inicio))}"; v.EstadoTom = "err"; }
            else if (ultimo.Desfecho == DesfechoDeploy.Executando) { v.Estado = "Há um deploy em andamento"; v.EstadoTom = "run"; }
            else { v.Estado = ultimo.Desfecho == DesfechoDeploy.Avisos ? "Último deploy terminou com avisos" : "Estável desde o último deploy"; v.EstadoTom = ultimo.Desfecho == DesfechoDeploy.Avisos ? "warn" : "ok"; }
        });
        if (Selecionado is null && Ambientes.FirstOrDefault(a => a.Disponivel) is { } primeiro) Escolher(primeiro);
        if (Selecionado is { Disponivel: false } s) { s.Selecionado = false; }
        var sel = Selecionado;
        DestinoBranch = sel?.Config.ExigeBranch ?? "";
        var base_ = sel is null ? null : hist.FirstOrDefault(h => h.Ambiente == sel.Id && h.Desfecho is DesfechoDeploy.Sucesso or DesfechoDeploy.Avisos)?.Commit;
        var commits = Ctx.TemGit ? Ctx.Git.Log(base_ is not null && Ctx.Git.ExisteCommit(base_) ? base_ : null, base_ is null ? 8 : 30) : [];
        if (Commits.Count != commits.Count || Commits.FirstOrDefault()?.Hash != commits.FirstOrDefault()?.Hash)
        {
            Commits.Clear();
            foreach (var c in commits) Commits.Add(new CommitVM(c.Hash, c.Assunto, $"{c.Autor} · {Formatos.Ha(c.Quando)}"));
        }
        CommitsTitulo = sel is null ? "" : base_ is null
            ? $"Últimos {commits.Count} commits (nenhum deploy anterior em {sel.Nome.ToLowerInvariant()})"
            : commits.Count == 0 ? $"Nada novo desde o último deploy em {sel.Nome.ToLowerInvariant()} ({base_})"
            : $"{commits.Count} commit{(commits.Count == 1 ? "" : "s")} desde o último deploy em {sel.Nome.ToLowerInvariant()} ({base_})";
        if (MarcosPrevia.Count != cfg.Marcos.Count)
        {
            MarcosPrevia.Clear();
            foreach (var m in cfg.Marcos)
                MarcosPrevia.Add(new MarcoResumoVM(m.Nome, m.Paralelo, string.Join("  ·  ", m.Etapas.Select(e => e.Opcional ? e.Nome + " (opcional)" : e.Nome))));
        }
        EtapasResumo = $"{cfg.Marcos.Count} marcos · {cfg.Marcos.Sum(m => m.Etapas.Count)} etapas";
        AtualizarConfirmacao();
    }

    /// <summary>O executor escreve de outra thread: uma leitura que colide é refeita no próximo tique.</summary>
    static T Seguro<T>(Func<T> ler, T padrao)
    {
        for (var i = 0; i < 3; i++)
        {
            try { return ler(); } catch (InvalidOperationException) { } catch (ArgumentException) { }
        }
        return padrao;
    }

    static string Maiuscula(string s) => s.Length == 0 ? s : char.ToUpper(s[0]) + s[1..];

    [RelayCommand]
    void Escolher(AmbienteVM a)
    {
        if (!a.Disponivel) return;
        foreach (var x in Ambientes) x.Selecionado = x == a;
        Codigo = ExecutorDeDeploy.CodigoDeConfirmacao();
        CodigoDigitado = "";
        Erro = "";
        if (Ctx.Config.Deploy is { } cfg) AtualizarPreparacao(cfg, ExecutorDeDeploy.Historico(Ctx.Caminhos));
    }

    void AtualizarConfirmacao()
    {
        var sel = Selecionado;
        ExigeCodigo = sel?.Config.Confirmacao == "codigo";
        var emAndamento = _tarefa is { IsCompleted: false };
        if (sel is null) { PodePublicar = false; TextoPublicar = "Escolha um ambiente"; ConfirmacaoTexto = ""; return; }
        ConfirmacaoTexto = ExigeCodigo
            ? $"Isto publica {CommitAtual} em {sel.Nome.ToLowerInvariant()} para usuários reais. Digite o código abaixo para liberar."
            : $"Publica {CommitAtual} ({Branch}) em {sel.Nome.ToLowerInvariant()}. Confirma?";
        var codigoOk = !ExigeCodigo || string.Equals(CodigoDigitado.Trim(), Codigo, StringComparison.OrdinalIgnoreCase);
        PodePublicar = codigoOk && !emAndamento && sel.Disponivel;
        TextoPublicar = emAndamento ? "Há um deploy em andamento" : !codigoOk ? "Digite o código para liberar" : $"Sim, publicar em {sel.Nome.ToLowerInvariant()}";
    }

    [RelayCommand]
    void Publicar()
    {
        var sel = Selecionado;
        var cfg = Ctx.Config.Deploy;
        if (sel is null || cfg is null || !PodePublicar) return;
        try
        {
            var exec = ExecutorDeDeploy.Preparar(Ctx.Caminhos, cfg, sel.Id);
            _execucao = exec;
            _cancelar = new CancellationTokenSource();
            _vendoId = exec.Registro.Id;
            _tarefa = Task.Run(() => exec.Executar(_cancelar.Token));
            _rapido.Start();
            _selecionada = null;
            PainelAberto = false;
            Aba = "andamento";
        }
        catch (Exception ex) { Erro = ex.Message; }
    }

    [RelayCommand]
    void Cancelar() => _cancelar?.Cancel();

    [RelayCommand] void VerPreparar() => Aba = "preparar";
    [RelayCommand] void VerAndamento() { _vendoId = _execucao?.Registro.Id; Aba = "andamento"; }
    [RelayCommand] void VerHistorico() => Aba = "historico";

    [RelayCommand]
    void AbrirDoHistorico(string id)
    {
        _vendoId = id;
        _selecionada = null;
        PainelAberto = false;
        Aba = "andamento";
        Atualizar();
    }

    [RelayCommand]
    void TentarDeNovo()
    {
        Aba = "preparar";
        CodigoDigitado = "";
        Codigo = ExecutorDeDeploy.CodigoDeConfirmacao();
    }

    // ─── andamento ──────────────────────────────────────────────────────────

    RegistroDeploy? RegistroVisto()
    {
        if (_execucao is not null && (_vendoId is null || _vendoId == _execucao.Registro.Id)) return _execucao.Registro;
        var hist = ExecutorDeDeploy.Historico(Ctx.Caminhos);
        return _vendoId is null ? hist.FirstOrDefault() : hist.FirstOrDefault(h => h.Id == _vendoId);
    }

    void AtualizarAndamento()
    {
        if (_tarefa is { IsCompleted: true } && _execucao is not null)
        {
            _rapido.Stop();
            _execucao = null;
            _tarefa = null;
        }
        ExecutandoAqui = _tarefa is { IsCompleted: false };
        var r = RegistroVisto();
        TemRegistro = r is not null;
        if (r is null) return;
        RegAmbiente = r.NomeAmbiente.ToUpperInvariant();
        RegAmbienteTom = Ctx.Config.Deploy?.Ambientes.FirstOrDefault(a => a.Id == r.Ambiente)?.Confirmacao == "codigo" ? "warn" : "run";
        RegCommit = r.Commit;
        RegBranch = r.Branch;
        RegQuem = r.Quem;
        RegDesfecho = DesfechoDeploy.Rotulo(r.Desfecho).ToUpperInvariant();
        RegTom = DesfechoDeploy.Tom(r.Desfecho);
        RegTempo = Formatos.Cronometro(ExecutorDeDeploy.DuracaoMs(r));
        List<EtapaDeploy> etapas;
        etapas = Seguro(() => r.TodasEtapas.ToList(), []);
        var feitas = etapas.Count(e => e.Situacao is Situacao.Ok or Situacao.Aviso);
        RegFracao = etapas.Count == 0 ? 0 : (double)feitas / etapas.Count;
        RegContagem = $"{feitas} de {etapas.Count} etapas";
        RegPorcentagem = Formatos.Porcentagem(feitas, etapas.Count);
        var rodando = r.Marcos.SelectMany(m => m.Etapas.Where(e => e.Situacao == Situacao.Rodando).Select(e => $"{m.Nome} · {e.Nome}")).ToList();
        if (r.Desfecho == DesfechoDeploy.Executando)
        {
            RegAgora = rodando.Count > 0 ? "Agora: " + string.Join(" + ", rodando) : "preparando…";
            RegAgoraTom = "run";
            RegDireita = "";
        }
        else
        {
            var falha = r.Marcos.SelectMany(m => m.Etapas.Where(e => e.Situacao == Situacao.Falhou && !e.Opcional).Select(e => $"{m.Nome} › {e.Nome}")).FirstOrDefault();
            RegAgora = falha is not null ? $"Parou em {falha}" : r.Mensagem ?? "";
            RegAgoraTom = falha is not null ? "err" : DesfechoDeploy.Tom(r.Desfecho);
            var puladas = r.Marcos.Where(m => m.Etapas.Count > 0 && m.Etapas.All(e => e.Situacao == Situacao.Pulado)).Select(m => m.Nome).ToList();
            RegDireita = puladas.Count > 0 ? $"{string.Join(", ", puladas)} pulado{(puladas.Count == 1 ? "" : "s")}" : $"por {r.Quem}";
        }
        Pipeline(r);
        Painel(r);
        Banner(r);
        LerConsole(r);
    }

    void Pipeline(RegistroDeploy r)
    {
        Resumo.Sincronizar(Marcos, r.Marcos, m => m.Id, v => v.Id, m => new MarcoVM { Id = m.Id }, (v, m) =>
        {
            var ok = m.Etapas.Count(e => e.Situacao is Situacao.Ok or Situacao.Aviso);
            var algumRodando = m.Etapas.Any(e => e.Situacao == Situacao.Rodando);
            var falhou = m.Etapas.Any(e => e.Situacao == Situacao.Falhou && !e.Opcional);
            var aviso = m.Etapas.Any(e => e.Situacao == Situacao.Aviso);
            var pulado = m.Etapas.Count > 0 && m.Etapas.All(e => e.Situacao == Situacao.Pulado);
            var concluido = m.Etapas.All(e => e.Situacao is Situacao.Ok or Situacao.Aviso or Situacao.Pulado) && !pulado;
            v.Nome = m.Nome;
            v.Paralelo = m.Paralelo;
            v.Contagem = $"{ok}/{m.Etapas.Count}";
            (v.Sub, v.Tom, v.Icone) = falhou ? ("falhou", "err", "x")
                : algumRodando ? ("executando", "run", "play")
                : pulado ? ("pulado", "mute", "minus")
                : concluido && aviso ? ("concluído com aviso", "warn", "alert")
                : concluido ? ("concluído", "ok", "check")
                : ("pendente", "mute", "dot");
            v.Girando = false;
            v.Ativo = algumRodando || falhou;
            v.Ultimo = m == r.Marcos[^1];
            v.SetaTom = concluido ? "ok" : falhou ? "err" : "mute";
            Resumo.Sincronizar(v.Etapas, m.Etapas, e => e.Id, x => x.Id, e => new EtapaPipeVM { Marco = m.Id, Id = e.Id }, (x, e) =>
            {
                x.Nome = e.Nome;
                x.Tom = Situacao.Tom(e.Situacao);
                x.Icone = e.Situacao switch { Situacao.Ok => "check", Situacao.Aviso => "alert", Situacao.Falhou => "x", Situacao.Pulado => "minus", Situacao.Rodando => "spinner", _ => "" };
                x.ComIcone = x.Icone.Length > 0;
                x.Girando = e.Situacao == Situacao.Rodando;
                x.Rodando = e.Situacao == Situacao.Rodando;
                x.Duracao = e.Situacao == Situacao.Rodando ? Formatos.Cronometro(Formatos.AgoraMs() - e.Inicio) : e.DuracaoMs > 0 ? Formatos.Duracao(e.DuracaoMs) : "";
                x.Detalhe = e.Situacao switch
                {
                    Situacao.Pulado => string.IsNullOrEmpty(e.Detalhe) ? "pulada" : e.Detalhe,
                    Situacao.Pendente => e.Opcional ? "opcional" : "pendente",
                    Situacao.Rodando => UltimaSaida(e) is { Length: > 0 } s ? s : "executando…",
                    Situacao.Falhou => e.Detalhe,
                    _ => e.Detalhe,
                };
                x.Selecionada = _selecionada is { } s2 && s2.marco == m.Id && s2.etapa == e.Id;
            });
        });
    }

    static string UltimaSaida(EtapaDeploy e)
    {
        return Seguro(() => Formatos.UmaLinha(e.Saida.LastOrDefault(l => !string.IsNullOrWhiteSpace(l)), 60), "");
    }

    [RelayCommand]
    void SelecionarEtapa(EtapaPipeVM e)
    {
        _selecionada = (e.Marco, e.Id);
        PainelAberto = true;
        AtualizarAndamento();
    }

    [RelayCommand]
    void FecharPainel()
    {
        _selecionada = null;
        PainelAberto = false;
        AtualizarAndamento();
    }

    void Painel(RegistroDeploy r)
    {
        if (_selecionada is not { } s) { PainelAberto = false; return; }
        var m = r.Marcos.FirstOrDefault(x => x.Id == s.marco);
        var e = m?.Etapas.FirstOrDefault(x => x.Id == s.etapa);
        if (m is null || e is null) { PainelAberto = false; return; }
        PainelCap = $"{m.Nome}{(m.Paralelo ? " · em paralelo" : "")}";
        PainelNome = e.Nome;
        PainelSituacao = e.Situacao switch { Situacao.Rodando => "Executando", Situacao.Ok => "Concluída", Situacao.Aviso => "Com aviso", Situacao.Falhou => "Falhou", Situacao.Pulado => "Pulada", _ => "Pendente" };
        PainelTom = Situacao.Tom(e.Situacao);
        PainelAoVivo = e.Situacao == Situacao.Rodando;
        PainelDuracao = e.Situacao == Situacao.Rodando ? Formatos.Cronometro(Formatos.AgoraMs() - e.Inicio) : e.DuracaoMs > 0 ? Formatos.Cronometro(e.DuracaoMs) : "—";
        PainelInicio = e.Inicio > 0 ? Formatos.Hora(e.Inicio) : "—";
        PainelDetalhe = string.IsNullOrEmpty(e.Detalhe) ? "—" : e.Detalhe;
        PainelComando = e.Comando;
        List<string> saida;
        saida = Seguro(() => e.Saida.TakeLast(40).ToList(), []);
        if (!PainelSaida.SequenceEqual(saida))
        {
            PainelSaida.Clear();
            foreach (var l in saida) PainelSaida.Add(l);
        }
    }

    void Banner(RegistroDeploy r)
    {
        TemBanner = r.Desfecho != DesfechoDeploy.Executando;
        ArquivoDoLog = Path.Combine(Ctx.Caminhos.Deploys, r.Id + ".log");
        BannerLog = r.Log;
        if (!TemBanner) return;
        var puladas = r.Marcos.SelectMany(m => m.Etapas.Where(e => e.Situacao == Situacao.Pulado).Select(e => e.Nome)).ToList();
        switch (r.Desfecho)
        {
            case DesfechoDeploy.Sucesso:
                BannerTom = "ok"; BannerIcone = "check";
                BannerTitulo = $"Publicado em {r.NomeAmbiente}";
                BannerTexto = $"{r.Commit} ({r.Branch}) · {Formatos.Duracao(ExecutorDeDeploy.DuracaoMs(r))} · todas as etapas concluídas.";
                break;
            case DesfechoDeploy.Avisos:
                BannerTom = "warn"; BannerIcone = "alert";
                BannerTitulo = $"Publicado em {r.NomeAmbiente} com {r.Avisos.Count} aviso{(r.Avisos.Count == 1 ? "" : "s")}";
                BannerTexto = $"{r.Commit} ({r.Branch}) · {Formatos.Duracao(ExecutorDeDeploy.DuracaoMs(r))}. Nada impediu a publicação, mas vale revisar:";
                break;
            default:
                var falha = r.Marcos.SelectMany(m => m.Etapas.Where(e => e.Situacao == Situacao.Falhou && !e.Opcional).Select(e => (m, e))).FirstOrDefault();
                BannerTom = "err"; BannerIcone = "x";
                BannerTitulo = falha.e is null ? "O deploy falhou" : $"O deploy falhou em {falha.m.Nome} › {falha.e.Nome}";
                var final = falha.e is null ? "" : string.Join(" ", falha.e.Saida.TakeLast(2));
                BannerTexto = $"{r.Mensagem}.{(final.Length > 0 ? " " + Formatos.UmaLinha(final, 200) : "")}";
                break;
        }
        BannerPuladas = puladas.Count > 0 ? $"Puladas: {string.Join(", ", puladas)}" : "";
        var avisos = r.Desfecho == DesfechoDeploy.Falha ? [] : r.Avisos.Take(6).ToList();
        if (!BannerAvisos.SequenceEqual(avisos))
        {
            BannerAvisos.Clear();
            foreach (var a in avisos) BannerAvisos.Add(a);
        }
    }

    void LerConsole(RegistroDeploy r)
    {
        if (_logDe != r.Id) { _logDe = r.Id; _linhasLidas = 0; Console.Limpar(); }
        var linhas = ExecutorDeDeploy.LerLog(Ctx.Caminhos, r);
        if (linhas.Count < _linhasLidas) { _linhasLidas = 0; Console.Limpar(); }
        if (linhas.Count == _linhasLidas) return;
        Console.Adicionar(linhas.Skip(_linhasLidas).Select(l => new LinhaConsoleVM { Em = l.Em, Nivel = l.Nivel, Texto = l.Texto }));
        _linhasLidas = linhas.Count;
    }

    // ─── histórico ──────────────────────────────────────────────────────────

    void AtualizarHistorico(List<RegistroDeploy> hist)
    {
        HistoricoVazio = hist.Count == 0;
        var amb = Ctx.Config.Deploy?.Ambientes ?? [];
        var itens = hist.Select(h => new HistoricoVM
        {
            Id = h.Id,
            Quando = Formatos.LerIso(h.Inicio) is { } d ? $"{d.ToLocalTime():dd/MM HH:mm} · {Formatos.Ha(d)}" : h.Id,
            Ambiente = h.NomeAmbiente.ToUpperInvariant(),
            AmbienteTom = amb.FirstOrDefault(a => a.Id == h.Ambiente)?.Confirmacao == "codigo" ? "warn" : "run",
            Commit = h.Commit,
            Branch = h.Branch,
            Quem = h.Quem,
            Duracao = Formatos.Duracao(ExecutorDeDeploy.DuracaoMs(h)),
            Desfecho = DesfechoDeploy.Rotulo(h.Desfecho),
            Tom = DesfechoDeploy.Tom(h.Desfecho),
            Mensagem = h.Mensagem ?? "",
            Segmentos = h.TodasEtapas.Select(e => Situacao.Tom(e.Situacao)).ToList(),
        }).ToList();
        if (Historico.Count != itens.Count || Historico.Zip(itens).Any(p => p.First.Id != p.Second.Id || p.First.Desfecho != p.Second.Desfecho))
        {
            Historico.Clear();
            foreach (var i in itens) Historico.Add(i);
        }
    }
}
