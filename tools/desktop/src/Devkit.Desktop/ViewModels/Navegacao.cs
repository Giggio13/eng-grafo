using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Desktop.ViewModels;

/// <summary>Uma ação/tela: item da lateral, da busca global e das ações rápidas.</summary>
public sealed partial class AcaoVM : ObservableObject
{
    public required string Id { get; init; }
    public required string Grupo { get; init; }
    [ObservableProperty] private string _nome = "";
    [ObservableProperty] private string _descricao = "";
    [ObservableProperty] private string _icone = "dot";
    [ObservableProperty] private bool _habilitado = true;
    [ObservableProperty] private string? _dica;
    [ObservableProperty] private string _badge = "";
    [ObservableProperty] private string _badgeTom = "mute";
    [ObservableProperty] private string _selo = "";
    [ObservableProperty] private string _seloTom = "mute";
    [ObservableProperty] private bool _ativo;
    [ObservableProperty] private bool _selecionada;
    public List<string> Palavras { get; set; } = [];
    public bool TemBadge => Badge.Length > 0;
    public bool TemSelo => Selo.Length > 0;
    public string Classe => Ativo ? "ativo" : "";
    public string Bloqueado => Habilitado ? "" : "lock";
    partial void OnBadgeChanged(string value) => OnPropertyChanged(nameof(TemBadge));
    partial void OnSeloChanged(string value) => OnPropertyChanged(nameof(TemSelo));
    partial void OnAtivoChanged(bool value) => OnPropertyChanged(nameof(Classe));
    partial void OnHabilitadoChanged(bool value) => OnPropertyChanged(nameof(Bloqueado));

    public Action<AcaoVM>? AoEscolher { get; set; }

    [RelayCommand]
    void Escolher() { if (Habilitado) AoEscolher?.Invoke(this); }

    /// <summary>Texto pesquisável, sem acentos.</summary>
    public string Pesquisavel => Formatos.SemAcentos($"{Nome} {Descricao} {Grupo} {string.Join(' ', Palavras)}");
}

public sealed class GrupoNavVM
{
    public required string Nome { get; init; }
    public ObservableCollection<AcaoVM> Itens { get; } = [];
}

/// <summary>Monta o catálogo de ações a partir do repositório e do config.json.</summary>
public static class Catalogo
{
    /// <summary>Itens fixos que só ficam disponíveis quando o config.json traz um item de menu com o mesmo id.</summary>
    static readonly (string grupo, string id, string nome, string desc, string icone, string[] palavras)[] Reservados =
    [
        ("Dados", "migracoes", "Migrações e ajustes", "Migrações e ajustes de dados por ambiente", "database", ["migration", "banco", "db", "seed", "ajuste"]),
        ("Infraestrutura", "administradores", "Administradores", "Convida, remove e redefine o 2FA de administradores", "shield-check", ["infra", "admin", "acesso", "2fa", "mfa", "permissao"]),
        ("Infraestrutura", "usuarios-de-teste", "Usuários de teste", "Cria e reseta contas para testes manuais", "users", ["infra", "qa", "conta", "usuario"]),
        ("Infraestrutura", "service-account", "Service account", "Gera e rotaciona a chave da service account", "key", ["infra", "gcp", "iam", "credencial", "chave"]),
    ];

    public static List<GrupoNavVM> Montar(Contexto ctx, IReadOnlyList<(Loop loop, string status)> loops)
    {
        var cfg = ctx.Config;
        var grupos = new List<GrupoNavVM>();
        GrupoNavVM G(string nome)
        {
            var g = grupos.FirstOrDefault(x => Formatos.SemAcentos(x.Nome) == Formatos.SemAcentos(nome));
            if (g is null) { g = new GrupoNavVM { Nome = nome }; grupos.Add(g); }
            return g;
        }
        var aguardando = loops.Count(l => l.status == StatusLoop.Aguardando);
        var executando = loops.Count(l => l.status == StatusLoop.Executando);
        var dev = G("Desenvolvimento");
        dev.Itens.Add(new AcaoVM
        {
            Id = "loops", Grupo = dev.Nome, Nome = "Loops", Descricao = "Acompanha, retoma e inspeciona loops", Icone = "loop",
            Palavras = ["ia", "agente", "grafo", "plano", "execucao", "claude"],
            Badge = aguardando > 0 ? aguardando.ToString() : executando > 0 ? executando.ToString() : "",
            BadgeTom = aguardando > 0 ? "wait" : "run",
            Selo = aguardando > 0 ? $"{aguardando} aguardando" : executando > 0 ? $"{executando} executando" : "",
            SeloTom = aguardando > 0 ? "wait" : "run",
        });
        dev.Itens.Add(new AcaoVM
        {
            Id = "novo-loop", Grupo = dev.Nome, Nome = "Novo loop", Descricao = "Cria um loop a partir de um objetivo ou de specs prontas", Icone = "plus",
            Palavras = ["ia", "criar", "plano", "grafo", "objetivo", "specs"],
        });
        var testes = cfg.Testes is { Comando.Length: > 0 };
        dev.Itens.Add(new AcaoVM
        {
            Id = "testes", Grupo = dev.Nome, Nome = "Testes integrados", Icone = "flask",
            Descricao = "Roda a suíte de testes integrados do projeto",
            Palavras = ["test", "teste", "integracao", "e2e", "suite"],
            Habilitado = testes, Dica = testes ? cfg.Testes!.Comando : "Configure \"testes.comando\" em .devkit/config.json",
        });

        G("Dados");
        G("Infraestrutura");
        // itens reservados (casam com itens do config pelo id ou pelo nome)
        var doConfig = cfg.Menu.SelectMany(g => g.Itens.Select(i => (g.Grupo, i))).ToList();
        var usados = new HashSet<ItemMenu>();
        foreach (var r in Reservados)
        {
            var achado = doConfig.FirstOrDefault(x => Formatos.Kebab(x.i.Id) == r.id || Formatos.Kebab(x.i.Nome) == r.id || Formatos.Kebab(x.i.Id).StartsWith(r.id[..6]) && Formatos.SemAcentos(x.Grupo) == Formatos.SemAcentos(r.grupo));
            var g = G(r.grupo);
            if (achado.i is not null)
            {
                usados.Add(achado.i);
                g.Itens.Add(ItemDoConfig(achado.i, achado.Grupo is { Length: > 0 } gg ? gg : r.grupo, r.icone, r.nome, r.desc, r.palavras));
            }
            else
            {
                g.Itens.Add(new AcaoVM
                {
                    Id = "menu:" + r.id, Grupo = r.grupo, Nome = r.nome, Descricao = r.desc, Icone = r.icone, Palavras = [.. r.palavras],
                    Habilitado = false, Dica = $"Não configurado: adicione um item \"{r.id}\" ao menu em .devkit/config.json",
                });
            }
            if (r.id == "migracoes")
            {
                var infra = G("Infraestrutura");
                var deploy = cfg.Deploy is { Ambientes.Count: > 0, Marcos.Count: > 0 };
                infra.Itens.Insert(0, new AcaoVM
                {
                    Id = "deploy", Grupo = infra.Nome, Nome = "Deploy", Icone = "deploy",
                    Descricao = deploy ? $"Publica em {string.Join(" ou ", cfg.Deploy!.Ambientes.Select(a => a.Nome))}" : "Publica em homologação ou produção",
                    Palavras = ["infra", "publicar", "release", "producao", "homologacao", "pipeline"],
                    Habilitado = deploy, Dica = deploy ? null : "Configure \"deploy.ambientes\" e \"deploy.marcos\" em .devkit/config.json",
                });
            }
        }
        // demais itens do config.json, no grupo deles
        foreach (var (grupo, item) in doConfig.Where(x => !usados.Contains(x.i)))
        {
            var g = G(string.IsNullOrWhiteSpace(grupo) ? "Ferramentas" : grupo);
            g.Itens.Add(ItemDoConfig(item, g.Nome, item.Itens.Count > 0 ? "list" : "terminal", item.Nome, item.Descricao, []));
        }
        var cfgG = G("Configuração");
        cfgG.Itens.Add(new AcaoVM
        {
            Id = "status", Grupo = cfgG.Nome, Nome = "Status", Descricao = "Confere ferramentas, repositório e configuração", Icone = "activity",
            Palavras = ["config", "doctor", "saude", "check", "diagnostico"],
        });
        // Configuração sempre por último
        grupos.Remove(cfgG);
        grupos.Add(cfgG);
        return grupos.Where(g => g.Itens.Count > 0).ToList();
    }

    static AcaoVM ItemDoConfig(ItemMenu i, string grupo, string icone, string nomePadrao, string descPadrao, string[] palavras)
    {
        var nome = string.IsNullOrWhiteSpace(i.Nome) ? nomePadrao : char.ToUpper(i.Nome[0]) + i.Nome[1..];
        var pendentes = i.Itens.Count(s => s.Etiqueta is { Cor: "yellow" or "red" });
        return new AcaoVM
        {
            Id = "menu:" + i.Id, Grupo = grupo, Nome = nome,
            Descricao = string.IsNullOrWhiteSpace(i.Descricao) ? descPadrao : i.Descricao,
            Icone = icone, Palavras = [.. palavras, .. i.Palavras],
            Habilitado = i.Habilitado, Dica = i.Habilitado ? (i.Comando.Length > 0 ? i.Comando : null) : i.MotivoDesabilitado,
            Badge = pendentes > 0 ? pendentes.ToString() : "", BadgeTom = "warn",
            Selo = pendentes > 0 ? pendentes.ToString() : "", SeloTom = "warn",
        };
    }
}
