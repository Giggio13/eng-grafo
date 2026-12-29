using System.Collections.ObjectModel;
using System.Text.RegularExpressions;
using Avalonia.Threading;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Desktop.ViewModels;

public sealed partial class SubitemVM : ObservableObject
{
    public required string Id { get; init; }
    public required string Nome { get; init; }
    public string Descricao { get; init; } = "";
    public string Comando { get; init; } = "";
    public string Pasta { get; init; } = ".";
    public string Etiqueta { get; init; } = "";
    public string Tom { get; init; } = "mute";
    public bool Habilitado { get; init; } = true;
    public string Motivo { get; init; } = "";
    public bool TemEtiqueta => Etiqueta.Length > 0;
    public bool TemDescricao => Descricao.Length > 0;
    public string Dica => Habilitado ? Comando : Motivo;
}

/// <summary>Página que roda um comando de shell num console: Testes integrados e itens do menu do config.json.</summary>
public sealed partial class ComandoVM : PaginaVM
{
    readonly string _id;
    readonly bool _historico;
    CancellationTokenSource? _cancelar;

    public ComandoVM(PrincipalVM app, string id, string titulo, string descricao, string comando, string pasta,
        IReadOnlyList<ItemMenu> subitens, bool historico) : base(app)
    {
        _id = id;
        _historico = historico;
        Titulo = titulo;
        Descricao = descricao;
        Comando = comando;
        Pasta = pasta;
        foreach (var s in subitens)
            Subitens.Add(new SubitemVM
            {
                Id = s.Id, Nome = s.Nome, Descricao = s.Descricao, Comando = s.Comando, Pasta = s.Pasta ?? pasta,
                Etiqueta = s.Etiqueta?.Texto ?? "", Tom = s.Etiqueta?.Tom ?? "mute",
                Habilitado = s.Habilitado && s.Itens.Count == 0, Motivo = s.Itens.Count > 0 ? "submenus aninhados não são suportados aqui" : s.MotivoDesabilitado,
            });
        Console.Maximo = 6000;
    }

    public override string NavId => _id;
    public string Titulo { get; }
    public string Descricao { get; }
    public string Comando { get; }
    public string Pasta { get; }
    public bool TemComando => Comando.Length > 0;
    public string PastaTexto => Pasta is "." or "" ? "na raiz do projeto" : $"em {Pasta}";
    public bool TemSubitens => Subitens.Count > 0;
    public bool TemHistorico => _historico;
    public ObservableCollection<SubitemVM> Subitens { get; } = [];
    public ObservableCollection<ExecucaoTestesVM> Execucoes { get; } = [];
    public ConsoleVM Console { get; } = new();

    [ObservableProperty] private bool _rodando;
    [ObservableProperty] private string _executando = "";
    [ObservableProperty] private string _resultado = "";
    [ObservableProperty] private string _resultadoTom = "mute";
    [ObservableProperty] private string _tempo = "";
    long _inicio;

    public override void Atualizar()
    {
        if (Rodando) Tempo = Formatos.Cronometro(Formatos.AgoraMs() - _inicio);
        if (!_historico) return;
        var hist = Configuracoes.Atual.Testes.GetValueOrDefault(Ctx.Raiz) ?? [];
        if (Execucoes.Count != Math.Min(8, hist.Count))
        {
            Execucoes.Clear();
            foreach (var h in hist.TakeLast(8).Reverse()) Execucoes.Add(new ExecucaoTestesVM(h));
        }
    }

    [RelayCommand]
    Task Rodar() => Executar(Comando, Pasta, Titulo);

    [RelayCommand]
    Task RodarSubitem(SubitemVM s) => s.Habilitado ? Executar(s.Comando, s.Pasta, s.Nome) : Task.CompletedTask;

    [RelayCommand]
    void Parar() => _cancelar?.Cancel();

    async Task Executar(string comando, string pasta, string nome)
    {
        if (Rodando || string.IsNullOrWhiteSpace(comando)) return;
        Rodando = true;
        Executando = nome;
        Resultado = "executando";
        ResultadoTom = "run";
        _inicio = Formatos.AgoraMs();
        _cancelar = new CancellationTokenSource();
        Console.Adicionar([new LinhaConsoleVM { Em = _inicio, Nivel = NivelEvento.Passo, Texto = $"▸ {nome}" },
            new LinhaConsoleVM { Em = _inicio, Nivel = NivelEvento.Comando, Texto = $"$ {comando}" }]);
        var dir = Path.GetFullPath(Path.Combine(Ctx.Raiz, pasta));
        var pendentes = new List<LinhaConsoleVM>();
        var descarga = new DispatcherTimer(TimeSpan.FromMilliseconds(150), DispatcherPriority.Background, (_, _) => Descarregar());
        descarga.Start();
        void Descarregar()
        {
            List<LinhaConsoleVM> lote;
            lock (pendentes) { lote = [.. pendentes]; pendentes.Clear(); }
            if (lote.Count > 0) Console.Adicionar(lote);
        }
        var r = await Processos.RodarShell(comando, dir, (linha, erro) =>
        {
            var nivel = Erro().IsMatch(linha) ? NivelEvento.Erro : AvisoRe().IsMatch(linha) ? NivelEvento.Aviso : NivelEvento.Saida;
            lock (pendentes) pendentes.Add(new LinhaConsoleVM { Em = Formatos.AgoraMs(), Nivel = nivel, Texto = linha });
        }, cancelar: _cancelar.Token, guardar: 50);
        descarga.Stop();
        Descarregar();
        var dur = Formatos.AgoraMs() - _inicio;
        Tempo = Formatos.Cronometro(dur);
        Resultado = r.Cancelado ? "cancelado" : r.Ok ? "passou" : $"falhou (código {r.Codigo})";
        ResultadoTom = r.Cancelado ? "warn" : r.Ok ? "ok" : "err";
        Console.Adicionar([new LinhaConsoleVM
        {
            Em = Formatos.AgoraMs(), Nivel = r.Ok ? NivelEvento.Ok : NivelEvento.Erro,
            Texto = $"{nome}: {Resultado} em {Formatos.Duracao(dur)}",
        }]);
        if (_historico && !r.Cancelado)
        {
            var hist = Configuracoes.Atual.Testes.TryGetValue(Ctx.Raiz, out var h) ? h : Configuracoes.Atual.Testes[Ctx.Raiz] = [];
            hist.Add(new ExecucaoDeTestes
            {
                Numero = (hist.LastOrDefault()?.Numero ?? 0) + 1, Inicio = _inicio, DuracaoMs = dur, Ok = r.Ok, Codigo = r.Codigo,
                Branch = Ctx.TemGit ? Ctx.Git.Branch : "",
                Resumo = Formatos.UmaLinha(r.Saida.LastOrDefault(l => ResumoRe().IsMatch(l)) ?? "", 60),
            });
            if (hist.Count > 50) hist.RemoveRange(0, hist.Count - 50);
            Configuracoes.Salvar();
            Execucoes.Clear();
            Atualizar();
        }
        Rodando = false;
    }

    [GeneratedRegex(@"\b(error|erro|failed|falhou|fail)\b", RegexOptions.IgnoreCase)]
    private static partial Regex Erro();

    [GeneratedRegex(@"\b(warn|warning|aviso)\b", RegexOptions.IgnoreCase)]
    private static partial Regex AvisoRe();

    [GeneratedRegex(@"\d+\s+(passed|passou|tests?|testes?|failed)", RegexOptions.IgnoreCase)]
    private static partial Regex ResumoRe();
}

public sealed partial class StatusVM : PaginaVM
{
    public StatusVM(PrincipalVM app) : base(app) => _ = Conferir();
    public override string NavId => "status";
    public ObservableCollection<ItemStatusVM> Itens { get; } = [];
    [ObservableProperty] private bool _conferindo;
    [ObservableProperty] private string _resumo = "";
    public string Raiz => Formatos.ComTil(Ctx.Raiz);
    public string Claude => Environment.GetEnvironmentVariable("DEVKIT_CLAUDE") is { Length: > 0 } c ? c : "claude (padrão)";
    public string Preferencias => Formatos.ComTil(Configuracoes.Pasta);

    [RelayCommand]
    async Task Conferir()
    {
        Conferindo = true;
        var raiz = Ctx.Raiz;
        var itens = await Task.Run(() => Diagnostico.Verificar(raiz));
        Itens.Clear();
        foreach (var i in itens) Itens.Add(new ItemStatusVM(i));
        var faltando = itens.Count(i => !i.Ok && i.Obrigatorio);
        Resumo = faltando == 0 ? "Tudo pronto para rodar loops e deploys." : $"{faltando} item(ns) obrigatório(s) faltando.";
        Conferindo = false;
        await App.ConferirServicos();
    }
}

public sealed class ItemStatusVM(ItemDeDiagnostico i)
{
    public string Nome => i.Nome;
    public string Detalhe => i.Detalhe;
    public string Tom => i.Ok ? "ok" : i.Obrigatorio ? "err" : "warn";
    public string Icone => i.Ok ? "check" : i.Obrigatorio ? "x" : "alert";
    public string Rotulo => i.Ok ? "ok" : i.Obrigatorio ? "faltando" : "opcional";
}
