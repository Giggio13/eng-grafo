using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Devkit.Core.Deploy;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Desktop.ViewModels;

public sealed partial class CartaoDeployVM : ObservableObject
{
    public required string Ambiente { get; init; }
    [ObservableProperty] private string _nome = "";
    [ObservableProperty] private string _tagTom = "mute";
    [ObservableProperty] private bool _temDeploy;
    [ObservableProperty] private string _commit = "";
    [ObservableProperty] private string _meta = "";
    [ObservableProperty] private string _branch = "";
    [ObservableProperty] private string _mensagem = "";
    [ObservableProperty] private string _mensagemTom = "mute";
    [ObservableProperty] private string _desfecho = "";
    [ObservableProperty] private string _desfechoTom = "mute";
    [ObservableProperty] private string _desfechoIcone = "dot";
    [ObservableProperty] private bool _publicando;
    [ObservableProperty] private bool _indisponivel;
    [ObservableProperty] private string _motivo = "";
}

public sealed class ItemEtiquetaVM
{
    public required string Nome { get; init; }
    public string Etiqueta { get; init; } = "";
    public string Tom { get; init; } = "mute";
    public bool TemEtiqueta => Etiqueta.Length > 0;
}

public sealed partial class InicioVM : PaginaVM
{
    public InicioVM(PrincipalVM app) : base(app) { }
    public override string NavId => "inicio";

    public ObservableCollection<CartaoLoopVM> Aguardando { get; } = [];
    public ObservableCollection<CartaoLoopVM> Ativos { get; } = [];
    public ObservableCollection<CartaoDeployVM> Deploys { get; } = [];
    public ObservableCollection<ItemEtiquetaVM> Migracoes { get; } = [];
    public ObservableCollection<ExecucaoTestesVM> Testes { get; } = [];
    public ObservableCollection<string> TestesPontos { get; } = [];

    [ObservableProperty] private string _projeto = "";
    [ObservableProperty] private string _resumoLoops = "";
    [ObservableProperty] private string _resumoAguardando = "";
    [ObservableProperty] private string _resumoDeploy = "";
    [ObservableProperty] private string _contagemAtivos = "";
    [ObservableProperty] private bool _semLoops;
    [ObservableProperty] private string _semLoopsTexto = "";
    [ObservableProperty] private bool _temDeployConfig;
    [ObservableProperty] private bool _temMigracoes;
    [ObservableProperty] private string _migracoesTitulo = "Migrações de dados";
    [ObservableProperty] private string _migracoesResumo = "";
    [ObservableProperty] private string _migracoesSelo = "";
    [ObservableProperty] private bool _temTestesConfig;
    [ObservableProperty] private string _testesTitulo = "";
    [ObservableProperty] private string _testesMeta = "";
    [ObservableProperty] private string _testesSelo = "";
    [ObservableProperty] private string _testesSeloTom = "mute";
    [ObservableProperty] private string _testesComando = "";

    public IEnumerable<AcaoVM> AcoesRapidas => App.Acoes;

    public override void Atualizar()
    {
        Projeto = Ctx.NomeDoProjeto;
        var loops = App.LoopsComStatus();
        var ativos = loops.Where(l => l.status is not (StatusLoop.Concluido or StatusLoop.Rascunho or StatusLoop.Pendente))
            .OrderBy(l => StatusLoop.Ordem(l.status)).ThenBy(l => l.loop.Nome).ToList();
        if (ativos.Count == 0)
            ativos = loops.Where(l => l.status is StatusLoop.Rascunho or StatusLoop.Pendente).ToList();
        var aguardando = ativos.Where(l => l.status == StatusLoop.Aguardando).ToList();
        var outros = ativos.Where(l => l.status != StatusLoop.Aguardando).ToList();
        Sincronizar(Aguardando, aguardando);
        Sincronizar(Ativos, outros);
        var nAtivos = loops.Count(l => l.status is StatusLoop.Executando or StatusLoop.Aguardando or StatusLoop.Pausado or StatusLoop.Falhou or StatusLoop.Interrompido);
        ContagemAtivos = $"{nAtivos} ativo{(nAtivos == 1 ? "" : "s")}";
        ResumoLoops = $" · {nAtivos} loop{(nAtivos == 1 ? "" : "s")} ativo{(nAtivos == 1 ? "" : "s")}";
        ResumoAguardando = aguardando.Count > 0 ? $" · {aguardando.Count} aguardando você" : "";
        SemLoops = loops.Count == 0 || ativos.Count == 0;
        SemLoopsTexto = loops.Count == 0
            ? "Nenhum loop neste projeto ainda. Crie um a partir de um objetivo ou de specs prontas."
            : $"Nenhum loop ativo agora · {loops.Count(l => l.status == StatusLoop.Concluido)} concluído(s).";

        AtualizarDeploys();
        AtualizarMigracoes();
        AtualizarTestes();
    }

    void Sincronizar(ObservableCollection<CartaoLoopVM> destino, List<(Loop loop, string status)> dados) =>
        Resumo.Sincronizar(destino, dados, d => d.loop.Nome, v => v.Nome,
            d => { var v = new CartaoLoopVM(d.loop.Nome) { AoAbrir = n => App.Navegar("loop:" + n) }; v.Aplicar(d.loop, Ctx.Loops.Agora(d.loop.Nome), d.status); return v; },
            (v, d) => v.Aplicar(d.loop, Ctx.Loops.Agora(d.loop.Nome), d.status));

    void AtualizarDeploys()
    {
        var cfg = Ctx.Config.Deploy;
        TemDeployConfig = cfg is { Ambientes.Count: > 0 };
        if (!TemDeployConfig) { Deploys.Clear(); ResumoDeploy = ""; return; }
        var hist = ExecutorDeDeploy.Historico(Ctx.Caminhos);
        var branch = Ctx.TemGit ? Ctx.Git.Branch : "";
        var lista = cfg!.Ambientes.ToList();
        Resumo.Sincronizar(Deploys, lista, a => a.Id, v => v.Ambiente, a => new CartaoDeployVM { Ambiente = a.Id }, (v, a) =>
        {
            v.Nome = (string.IsNullOrEmpty(a.Nome) ? a.Id : a.Nome).ToUpperInvariant();
            v.TagTom = a.Confirmacao == "codigo" ? "warn" : "mute";
            v.Indisponivel = !string.IsNullOrEmpty(a.ExigeBranch) && a.ExigeBranch != branch;
            v.Motivo = v.Indisponivel ? $"exige a branch {a.ExigeBranch}" : "";
            var ultimo = hist.FirstOrDefault(h => h.Ambiente == a.Id);
            v.TemDeploy = ultimo is not null;
            if (ultimo is null)
            {
                v.Commit = "—";
                v.Meta = "nenhum deploy registrado";
                v.Branch = "";
                v.Mensagem = "";
                v.Desfecho = "";
                return;
            }
            var executando = ultimo.Desfecho == DesfechoDeploy.Executando;
            v.Publicando = executando;
            v.Commit = string.IsNullOrEmpty(ultimo.Commit) ? ultimo.Id : ultimo.Commit;
            v.Meta = $"{Formatos.Ha(Formatos.LerIso(ultimo.Inicio))} · por {ultimo.Quem} · {Formatos.Duracao(ExecutorDeDeploy.DuracaoMs(ultimo))}";
            v.Branch = ultimo.Branch;
            v.Desfecho = DesfechoDeploy.Rotulo(ultimo.Desfecho);
            v.DesfechoTom = DesfechoDeploy.Tom(ultimo.Desfecho);
            v.DesfechoIcone = ultimo.Desfecho switch { DesfechoDeploy.Sucesso => "check", DesfechoDeploy.Avisos => "alert", DesfechoDeploy.Falha => "x", _ => "play" };
            if (executando)
            {
                var agora = ultimo.TodasEtapas.Where(e => e.Situacao == Situacao.Rodando).Select(e => e.Nome).ToList();
                v.Mensagem = $"Em andamento{(agora.Count > 0 ? ": " + string.Join(" · ", agora) : "")}";
                v.MensagemTom = "run";
            }
            else
            {
                v.Mensagem = ultimo.Desfecho == DesfechoDeploy.Falha ? $"Falhou em {ultimo.Mensagem}" : ultimo.Mensagem ?? "";
                v.MensagemTom = ultimo.Desfecho == DesfechoDeploy.Falha ? "err" : ultimo.Desfecho == DesfechoDeploy.Avisos ? "warn" : "mute";
            }
        });
        var publicando = hist.FirstOrDefault(h => h.Desfecho == DesfechoDeploy.Executando);
        ResumoDeploy = publicando is null ? "" : $" · publicando {publicando.Commit} em {publicando.NomeAmbiente}";
    }

    void AtualizarMigracoes()
    {
        var item = Ctx.Config.Menu.SelectMany(g => g.Itens).FirstOrDefault(i => Formatos.Kebab(i.Id).StartsWith("migrac") || Formatos.Kebab(i.Nome).StartsWith("migrac"));
        TemMigracoes = item is not null;
        Migracoes.Clear();
        if (item is null) return;
        MigracoesTitulo = char.ToUpper(item.Nome[0]) + item.Nome[1..];
        foreach (var s in item.Itens.Take(6))
            Migracoes.Add(new ItemEtiquetaVM { Nome = s.Nome, Etiqueta = s.Etiqueta?.Texto ?? "", Tom = s.Etiqueta?.Tom ?? "mute" });
        var verdes = item.Itens.Count(s => s.Etiqueta?.Cor == "green");
        var pendentes = item.Itens.Count(s => s.Etiqueta?.Cor is "yellow" or "red");
        MigracoesResumo = item.Itens.Count == 0 ? item.Descricao : $"{verdes} de {item.Itens.Count}";
        MigracoesSelo = pendentes > 0 ? $"{pendentes} pendente{(pendentes == 1 ? "" : "s")}" : "";
    }

    void AtualizarTestes()
    {
        var t = Ctx.Config.Testes;
        TemTestesConfig = t is { Comando.Length: > 0 };
        TestesComando = t?.Comando ?? "";
        var hist = Configuracoes.Atual.Testes.GetValueOrDefault(Ctx.Raiz) ?? [];
        Testes.Clear();
        foreach (var h in hist.TakeLast(3).Reverse()) Testes.Add(new ExecucaoTestesVM(h));
        TestesPontos.Clear();
        foreach (var h in hist.TakeLast(12)) TestesPontos.Add(h.Ok ? "ok" : "err");
        var ultimo = hist.LastOrDefault();
        TestesTitulo = ultimo is null ? "Nenhuma execução" : ultimo.Ok ? "Passou" : "Falhou";
        TestesMeta = ultimo is null ? "rode a suíte para ver o resultado aqui" : $"{Formatos.Duracao(ultimo.DuracaoMs)} · {Formatos.Ha(Formatos.DeMs(ultimo.Inicio))}{(ultimo.Branch.Length > 0 ? " · " + ultimo.Branch : "")}";
        TestesSelo = ultimo is null ? "" : ultimo.Ok ? "Passou" : "Falhou";
        TestesSeloTom = ultimo is null ? "mute" : ultimo.Ok ? "ok" : "err";
    }

    [RelayCommand]
    void AbrirLoop(string nome) => App.Navegar("loop:" + nome);
}

public sealed class ExecucaoTestesVM(ExecucaoDeTestes e)
{
    public string Numero => $"#{e.Numero}";
    public string Rotulo => e.Ok ? "Passou" : "Falhou";
    public string Tom => e.Ok ? "ok" : "err";
    public string Icone => e.Ok ? "check" : "x";
    public string Meta => $"{(string.IsNullOrEmpty(e.Resumo) ? "" : e.Resumo + " · ")}{Formatos.Duracao(e.DuracaoMs)} · {Formatos.Ha(Formatos.DeMs(e.Inicio))}";
}
