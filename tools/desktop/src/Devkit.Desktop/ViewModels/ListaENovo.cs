using System.Collections.ObjectModel;
using Avalonia.Platform.Storage;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;
using Devkit.Core.Motor;

namespace Devkit.Desktop.ViewModels;

public sealed partial class ListaDeLoopsVM : PaginaVM
{
    public ListaDeLoopsVM(PrincipalVM app) : base(app) { }
    public override string NavId => "loops";
    public ObservableCollection<CartaoLoopVM> Loops { get; } = [];
    [ObservableProperty] private string _resumo = "";
    [ObservableProperty] private bool _vazia;

    public override void Atualizar()
    {
        var loops = App.LoopsComStatus().OrderBy(l => StatusLoop.Ordem(l.status)).ThenBy(l => l.loop.Nome).ToList();
        ViewModels.Resumo.Sincronizar(Loops, loops, d => d.loop.Nome, v => v.Nome,
            d => { var v = new CartaoLoopVM(d.loop.Nome) { AoAbrir = n => App.Navegar("loop:" + n) }; v.Aplicar(d.loop, Ctx.Loops.Agora(d.loop.Nome), d.status); return v; },
            (v, d) => v.Aplicar(d.loop, Ctx.Loops.Agora(d.loop.Nome), d.status));
        Vazia = loops.Count == 0;
        var porStatus = loops.GroupBy(l => l.status).OrderBy(g => StatusLoop.Ordem(g.Key)).Select(g => $"{g.Count()} {StatusLoop.Rotulo(g.Key)}");
        this.Resumo = loops.Count == 0 ? "nenhum loop" : $"{loops.Count} loop(s) · {string.Join(" · ", porStatus)}";
    }

    [RelayCommand]
    void Abrir(string nome) => App.Navegar("loop:" + nome);
}

public sealed partial class NovoLoopVM : PaginaVM
{
    public NovoLoopVM(PrincipalVM app) : base(app) { }
    public override string NavId => "novo-loop";

    [ObservableProperty] private string _nome = "";
    [ObservableProperty] private string _erroNome = "";
    [ObservableProperty] private bool _deObjetivo = true;
    [ObservableProperty] private string _objetivo = "";
    [ObservableProperty] private string _modelo = "";
    [ObservableProperty] private string _pastaSpecs = "";
    [ObservableProperty] private string _titulo = "";
    [ObservableProperty] private bool _trabalhando;
    [ObservableProperty] private string _erro = "";
    [ObservableProperty] private string _progresso = "";
    [ObservableProperty] private string _previa = "";
    public ObservableCollection<AtividadeVM> Atividades { get; } = [];
    CancellationTokenSource? _cancelar;

    public bool DeSpecs => !DeObjetivo;
    public string TextoBotao => DeObjetivo ? "Planejar com o Claude" : "Criar loop das specs";
    public string ClasseObjetivo => DeObjetivo ? "ativo" : "";
    public string ClasseSpecs => DeObjetivo ? "" : "ativo";
    partial void OnDeObjetivoChanged(bool value)
    {
        OnPropertyChanged(nameof(DeSpecs)); OnPropertyChanged(nameof(TextoBotao));
        OnPropertyChanged(nameof(ClasseObjetivo)); OnPropertyChanged(nameof(ClasseSpecs));
    }
    partial void OnNomeChanged(string value) => ErroNome = value.Length == 0 ? "" : Criacao.ValidarNome(Ctx.Loops, value) ?? "";
    partial void OnPastaSpecsChanged(string value) => AtualizarPrevia();

    void AtualizarPrevia()
    {
        try
        {
            if (!Directory.Exists(PastaSpecs)) { Previa = ""; return; }
            var mds = Directory.GetFiles(PastaSpecs, "*.md", SearchOption.AllDirectories).Length;
            var sub = Directory.GetDirectories(PastaSpecs).Length;
            Previa = $"{mds} arquivo(s) .md · {sub} subpasta(s)";
        }
        catch { Previa = ""; }
    }

    [RelayCommand] void UsarObjetivo() => DeObjetivo = true;
    [RelayCommand] void UsarSpecs() => DeObjetivo = false;

    [RelayCommand]
    async Task Criar()
    {
        Erro = "";
        var erroNome = Criacao.ValidarNome(Ctx.Loops, Nome.Trim());
        if (erroNome is not null) { ErroNome = erroNome; return; }
        Trabalhando = true;
        Atividades.Clear();
        _cancelar = new CancellationTokenSource();
        try
        {
            if (DeObjetivo)
            {
                Progresso = "O Claude está lendo o repositório e montando as fases…";
                var raiz = Ctx.Raiz;
                var loop = await Task.Run(() => Criacao.DeObjetivo(Ctx.Loops, Nome.Trim(), Objetivo, Modelo.Trim(),
                    a => Avalonia.Threading.Dispatcher.UIThread.Post(() =>
                    {
                        Atividades.Add(new AtividadeVM(a));
                        while (Atividades.Count > 12) Atividades.RemoveAt(0);
                    }),
                    t => Avalonia.Threading.Dispatcher.UIThread.Post(() => Progresso = t), _cancelar.Token));
                App.Navegar("loop:" + loop.Nome);
            }
            else
            {
                var loop = Criacao.DeSpecs(Ctx.Loops, Nome.Trim(), PastaSpecs.Trim(), Titulo.Trim());
                App.Navegar("loop:" + loop.Nome);
            }
        }
        catch (OperationCanceledException) { Erro = "planejamento cancelado"; }
        catch (Exception ex) { Erro = ex.Message; }
        finally { Trabalhando = false; Progresso = ""; }
    }

    [RelayCommand]
    void Cancelar() => _cancelar?.Cancel();

    public async Task EscolherPasta(Avalonia.Controls.TopLevel? top)
    {
        if (top is null) return;
        var r = await top.StorageProvider.OpenFolderPickerAsync(new Avalonia.Platform.Storage.FolderPickerOpenOptions
        {
            Title = "Pasta com as specs prontas", AllowMultiple = false,
        });
        if (r.Count > 0 && r[0].TryGetLocalPath() is { } p) PastaSpecs = p;
    }
}

public sealed class AtividadeVM(Atividade a)
{
    public string Hora => Formatos.Hora(a.Em);
    public bool EhTexto => a.Tipo == "texto";
    public bool EhFerramenta => !EhTexto;
    public string Ferramenta => EhTexto ? "Claude" : a.Ferramenta ?? "";
    public string Texto => EhTexto ? $"“{a.Texto}”" : a.Texto;
    public long Em => a.Em;
}
