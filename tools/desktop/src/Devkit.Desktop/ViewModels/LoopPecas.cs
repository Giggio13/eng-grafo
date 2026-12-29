using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Desktop.ViewModels;

/// <summary>Uma coluna do grafo: a fase e as etapas dela.</summary>
public sealed partial class FaseColunaVM : ObservableObject
{
    public required int Indice { get; init; }
    [ObservableProperty] private string _cap = "";
    [ObservableProperty] private string _nome = "";
    [ObservableProperty] private string _rotulo = "";
    [ObservableProperty] private double _fracao;
    [ObservableProperty] private string _tom = "mute";
    [ObservableProperty] private bool _atual;
    [ObservableProperty] private bool _ultima;
    public string BordaTom => Atual ? Tom : "";
    partial void OnAtualChanged(bool value) => OnPropertyChanged(nameof(BordaTom));
    partial void OnTomChanged(string value) => OnPropertyChanged(nameof(BordaTom));
    public ObservableCollection<NoVM> Nos { get; } = [];
}

/// <summary>Um nó do grafo (uma etapa).</summary>
public sealed partial class NoVM : ObservableObject
{
    public required int Numero { get; init; }
    [ObservableProperty] private string _titulo = "";
    [ObservableProperty] private string _sub = "";
    [ObservableProperty] private string _subTom = "mute";
    [ObservableProperty] private string _tom = "mute";
    [ObservableProperty] private string _icone = "";
    [ObservableProperty] private bool _comIcone;
    [ObservableProperty] private bool _atual;
    [ObservableProperty] private bool _recuperou;
    [ObservableProperty] private bool _ultimo;
    [ObservableProperty] private string _conectorTom = "mute";
    [ObservableProperty] private bool _cheio;
    public string NumeroTexto => Numero.ToString();
    public string FundoTom => Atual ? Tom : "";
    partial void OnAtualChanged(bool value) => OnPropertyChanged(nameof(FundoTom));
    partial void OnTomChanged(string value) => OnPropertyChanged(nameof(FundoTom));
}

/// <summary>Um passo do stepper da etapa atual.</summary>
public sealed partial class PassoVM : ObservableObject
{
    public required int Indice { get; init; }
    public string Numero => (Indice + 1).ToString();
    [ObservableProperty] private string _nome = "";
    [ObservableProperty] private string _tom = "mute";
    [ObservableProperty] private string _icone = "";
    [ObservableProperty] private bool _comIcone;
    [ObservableProperty] private bool _girando;
    [ObservableProperty] private bool _ativo;
    [ObservableProperty] private bool _pendente;
    [ObservableProperty] private string _duracao = "";
    [ObservableProperty] private string _custo = "";
    [ObservableProperty] private string _tentativas = "";
    [ObservableProperty] private bool _recuperado;
    [ObservableProperty] private string _recuperadoTexto = "";
    [ObservableProperty] private bool _temTarefas;
    [ObservableProperty] private double _tarefasFracao;
    [ObservableProperty] private string _tarefasTexto = "";
    [ObservableProperty] private string _tarefaAtual = "";
    [ObservableProperty] private string _detalhe = "";
    [ObservableProperty] private bool _ultimo;
    [ObservableProperty] private string _conectorTom = "mute";
    [ObservableProperty] private string _fundoTom = "";
    [ObservableProperty] private string _nomeTom = "text";

    public static string IconeDe(string situacao) => situacao switch
    {
        Situacao.Ok => "check",
        Situacao.Aviso => "check",
        Situacao.Falhou => "x",
        Situacao.Pulado => "minus",
        Situacao.Rodando => "spinner",
        _ => "",
    };
}

public sealed record MetricaVM(string Rotulo, string Valor, string Sub, string Tom = "text");

public sealed class RecuperacaoVM(Recuperacao r)
{
    public string Titulo => $"Recuperação {r.Numero}";
    public string Erro => r.Erro;
    public string Causa => string.IsNullOrWhiteSpace(r.Causa) ? "—" : r.Causa;
    public string OQueFez => string.IsNullOrWhiteSpace(r.OQueFez) ? "—" : r.OQueFez;
    public string Meta => $"{Formatos.Custo(r.Custo)}{(Formatos.LerIso(r.Em) is { } em ? " · " + Formatos.HoraCurta(em) : "")}";
    public string Resultado => r.PrecisaPessoa ? "◉ Precisa de uma pessoa" : r.Resolvida ? "✔ Resolvida, o passo seguiu" : "✖ Não resolveu";
    public string ResultadoTom => r.PrecisaPessoa ? "wait" : r.Resolvida ? "ok" : "err";
    public string Tom => r.Resolvida ? "warn" : r.PrecisaPessoa ? "wait" : "err";
}

/// <summary>Um passo na linha do tempo da etapa (detalhe).</summary>
public sealed class LinhaPassoVM
{
    public required string Nome { get; init; }
    public required string Tom { get; init; }
    public string Icone { get; init; } = "";
    public bool ComIcone => Icone.Length > 0;
    public bool Girando { get; init; }
    public string Numero { get; init; } = "";
    public string Meta { get; init; } = "";
    public string MetaTom { get; init; } = "warn";
    public bool TemMeta => Meta.Length > 0;
    public string Detalhe { get; init; } = "";
    public bool TemDetalhe => Detalhe.Length > 0;
    public string Duracao { get; init; } = "";
    public string Custo { get; init; } = "";
    public bool Pendente { get; init; }
    public bool Ativo { get; init; }
    public bool Ultimo { get; init; }
    public string ConectorTom { get; init; } = "mute";
    public List<RecuperacaoVM> Recuperacoes { get; init; } = [];
    public bool TemRecuperacoes => Recuperacoes.Count > 0;
    public string NomeTom => Pendente ? "mute" : Ativo ? "run" : "text";
}

public sealed class SessaoVM
{
    public required string Nome { get; init; }
    public required string Rotulo { get; init; }
    public required string Custo { get; init; }
    public required string Meta { get; init; }
    public required string Tom { get; init; }
    public string Erro { get; init; } = "";
    public bool TemErro => Erro.Length > 0;

    /// <summary>"aplicar-08-2" → "Aplicar a spec · lote 2".</summary>
    public static string NomeDe(string rotulo)
    {
        var p = rotulo.Split('-');
        var n = p.Length > 2 ? p[2] : "";
        return p[0] switch
        {
            "propor" => "Propor a spec",
            "tarefas" => "Tarefas da spec pronta",
            "aplicar" => $"Aplicar a spec · lote {n}",
            "corrigir" => $"Correção {n}",
            "recuperar" => $"Recuperação {n}",
            "antecipar" => $"Proposta da etapa {(p.Length > 1 ? int.TryParse(p[1], out var e) ? e.ToString() : p[1] : "")} · em paralelo",
            "planejar" => "Planejamento",
            _ => rotulo,
        };
    }

    public static SessaoVM De(SessaoResumo s) => new()
    {
        Nome = NomeDe(s.Rotulo) + (s.Tentativa > 1 ? $" · tentativa {s.Tentativa}" : ""),
        Rotulo = s.Rotulo,
        Custo = Formatos.Custo(s.Custo),
        Meta = $"{Formatos.Cronometro(s.DuracaoMs)} · {s.Turnos} turnos",
        Tom = s.Ok ? "ok" : "err",
        Erro = s.Ok ? "" : s.Erro ?? "",
    };
}

public sealed record CelulaVM(string Rotulo, string Valor, string Tom = "text", bool Mono = true);
