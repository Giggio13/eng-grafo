using System.Collections.ObjectModel;
using Avalonia;
using Avalonia.Styling;
using Avalonia.Threading;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Desktop.ViewModels;

public abstract partial class PaginaVM : ObservableObject
{
    protected PaginaVM(PrincipalVM app) => App = app;
    public PrincipalVM App { get; }
    protected Contexto Ctx => App.Ctx;
    /// <summary>Id do item da lateral que fica ativo nesta página.</summary>
    public abstract string NavId { get; }
    /// <summary>Chamado a cada ~1 s enquanto a página está visível.</summary>
    public virtual void Atualizar() { }
}

/// <summary>A janela: lateral, busca, página atual e o relógio de atualização.</summary>
public sealed partial class PrincipalVM : ObservableObject
{
    public Contexto Ctx { get; }
    public BuscaVM Busca { get; }
    public ObservableCollection<GrupoNavVM> Grupos { get; } = [];
    public AcaoVM Inicio { get; }
    readonly Dictionary<string, PaginaVM> _paginas = [];
    readonly DispatcherTimer? _relogio;

    [ObservableProperty] private PaginaVM? _pagina;
    [ObservableProperty] private string _pasta = "";
    [ObservableProperty] private string _branch = "";
    [ObservableProperty] private string _aFrente = "";
    [ObservableProperty] private bool _temaEscuro = true;
    [ObservableProperty] private string _servicos = "Conferindo…";
    [ObservableProperty] private string _servicosTom = "mute";
    [ObservableProperty] private string _servicosDica = "";
    [ObservableProperty] private string _aviso = "";

    public string Versao => $"v{typeof(PrincipalVM).Assembly.GetName().Version?.ToString(3) ?? "1.0.0"} · desktop";
    public string IconeTema => TemaEscuro ? "sun" : "moon";
    public string DicaTema => TemaEscuro ? "Usar tema claro" : "Usar tema escuro";
    partial void OnTemaEscuroChanged(bool value) { OnPropertyChanged(nameof(IconeTema)); OnPropertyChanged(nameof(DicaTema)); }

    public PrincipalVM(string raiz, bool relogio = true)
    {
        Ctx = new Contexto(raiz);
        Busca = new BuscaVM(this);
        Inicio = new AcaoVM { Id = "inicio", Grupo = "", Nome = "Início", Icone = "home", Descricao = "Painel de entrada", AoEscolher = a => Navegar(a.Id) };
        TemaEscuro = Configuracoes.Atual.Tema != "claro";
        AplicarTema();
        AtualizarLateral();
        Navegar("inicio");
        _ = ConferirServicos();
        if (relogio)
        {
            _relogio = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
            _relogio.Tick += (_, _) => Tique();
            _relogio.Start();
        }
    }

    public void Tique()
    {
        try
        {
            AtualizarLateral();
            Pagina?.Atualizar();
        }
        catch (Exception ex) { Aviso = ex.Message; }
    }

    /// <summary>Loops do projeto com o status exibido (executando com vigia morto = interrompido).</summary>
    public List<(Loop loop, string status)> LoopsComStatus() =>
        Ctx.Loops.Todos().Select(l => (l, Ctx.Loops.StatusExibido(l))).ToList();

    public void AtualizarLateral()
    {
        var loops = LoopsComStatus();
        var novos = Catalogo.Montar(Ctx, loops);
        // mantém as instâncias quando a estrutura não muda (evita piscar)
        var mesmaEstrutura = Grupos.Count == novos.Count && Grupos.Zip(novos).All(p =>
            p.First.Nome == p.Second.Nome && p.First.Itens.Select(i => i.Id).SequenceEqual(p.Second.Itens.Select(i => i.Id)));
        if (mesmaEstrutura)
        {
            foreach (var (velho, novo) in Grupos.Zip(novos))
                foreach (var (v, n) in velho.Itens.Zip(novo.Itens))
                {
                    v.Nome = n.Nome; v.Descricao = n.Descricao; v.Icone = n.Icone; v.Habilitado = n.Habilitado; v.Dica = n.Dica;
                    v.Badge = n.Badge; v.BadgeTom = n.BadgeTom; v.Selo = n.Selo; v.SeloTom = n.SeloTom; v.Palavras = n.Palavras;
                }
        }
        else
        {
            Grupos.Clear();
            foreach (var g in novos)
            {
                foreach (var i in g.Itens) i.AoEscolher = a => Navegar(a.Id);
                Grupos.Add(g);
            }
        }
        MarcarAtivo();
        Pasta = Formatos.ComTil(Ctx.Raiz);
        Branch = Ctx.TemGit ? Ctx.Git.Branch : "sem git";
        AFrente = Ctx.TemGit && Ctx.Git.AFrente is > 0 and var qtd ? $"↑{qtd}" : "";
    }

    public IEnumerable<AcaoVM> Acoes => Grupos.SelectMany(g => g.Itens);

    void MarcarAtivo()
    {
        var id = Pagina?.NavId ?? "";
        Inicio.Ativo = id == "inicio";
        foreach (var a in Acoes) a.Ativo = a.Id == id;
    }

    public void Navegar(string id)
    {
        Busca.Aberta = false;
        PaginaVM? p;
        if (_paginas.TryGetValue(id, out var existente)) p = existente;
        else
        {
            p = Criar(id);
            if (p is null) return;
            if (id is "deploy" or "testes" || id.StartsWith("menu:")) _paginas[id] = p; // execuções em processo continuam
        }
        Pagina = p;
        MarcarAtivo();
        try { p.Atualizar(); } catch (Exception ex) { Aviso = ex.Message; }
    }

    PaginaVM? Criar(string id)
    {
        if (id == "inicio") return new InicioVM(this);
        if (id == "loops") return new ListaDeLoopsVM(this);
        if (id == "novo-loop") return new NovoLoopVM(this);
        if (id == "deploy") return new DeployVM(this);
        if (id == "status") return new StatusVM(this);
        if (id == "testes")
        {
            var t = Ctx.Config.Testes;
            return new ComandoVM(this, "testes", "Testes integrados", "Roda a suíte de testes integrados do projeto",
                t?.Comando ?? "", t?.Pasta ?? ".", [], historico: true);
        }
        if (id.StartsWith("loop:"))
        {
            var partes = id.Split(':');
            var vm = new LoopVM(this, partes[1]);
            if (partes.Length >= 4 && partes[2] == "etapa" && int.TryParse(partes[3], out var n)) vm.AbrirEtapa(n);
            return vm;
        }
        if (id.StartsWith("menu:"))
        {
            var item = Ctx.Config.ItemDoMenu(id[5..]);
            if (item is null) return null;
            return new ComandoVM(this, id, char.ToUpper(item.Nome[0]) + item.Nome[1..], item.Descricao, item.Comando, item.Pasta ?? ".", item.Itens, historico: false);
        }
        return null;
    }

    [RelayCommand]
    void Ir(string id) => Navegar(id);

    [RelayCommand]
    void AlternarTema()
    {
        TemaEscuro = !TemaEscuro;
        Configuracoes.Atual.Tema = TemaEscuro ? "escuro" : "claro";
        Configuracoes.Salvar();
        AplicarTema();
    }

    public void AplicarTema()
    {
        if (Application.Current is { } app)
            app.RequestedThemeVariant = TemaEscuro ? ThemeVariant.Dark : ThemeVariant.Light;
    }

    [RelayCommand]
    void AbrirBusca() => Busca.Abrir();

    /// <summary>Troca o projeto (pasta escolhida na lateral).</summary>
    public void TrocarProjeto(string pasta)
    {
        Ctx.Trocar(pasta);
        _paginas.Clear();
        Grupos.Clear();
        AtualizarLateral();
        Navegar("inicio");
        _ = ConferirServicos();
    }

    public async Task ConferirServicos()
    {
        var raiz = Ctx.Raiz;
        var itens = await Task.Run(() => Diagnostico.Verificar(raiz));
        var faltando = itens.Where(i => !i.Ok && i.Obrigatorio).ToList();
        Servicos = faltando.Count == 0 ? "Serviços ok" : $"{faltando.Count} pendência(s)";
        ServicosTom = faltando.Count == 0 ? "ok" : "warn";
        ServicosDica = string.Join("\n", itens.Select(i => $"{(i.Ok ? "✔" : "✖")} {i.Nome}: {i.Detalhe}"));
    }
}
