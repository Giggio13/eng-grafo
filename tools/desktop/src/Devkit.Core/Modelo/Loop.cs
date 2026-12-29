using System.Text.Json.Serialization;

namespace Devkit.Core.Modelo;

/// <summary>Valores de <c>loop.status</c> (FORMATO.md).</summary>
public static class StatusLoop
{
    public const string Rascunho = "rascunho";
    public const string Pendente = "pendente";
    public const string Executando = "executando";
    public const string Aguardando = "aguardando";
    public const string Pausado = "pausado";
    public const string Falhou = "falhou";
    public const string Interrompido = "interrompido";
    public const string Concluido = "concluido";

    /// <summary>Ordem da lista de loops: executando primeiro, concluído por último.</summary>
    public static int Ordem(string status) => status switch
    {
        Executando => 0,
        Aguardando => 1,
        Falhou => 2,
        Pausado => 3,
        Interrompido => 4,
        Pendente => 5,
        Rascunho => 6,
        Concluido => 7,
        _ => 8,
    };

    public static string Rotulo(string status) => status switch
    {
        Executando => "executando",
        Aguardando => "aguardando você",
        Pausado => "pausado",
        Falhou => "falhou",
        Interrompido => "interrompido",
        Concluido => "concluído",
        Rascunho => "rascunho",
        Pendente => "pendente",
        _ => status,
    };

    /// <summary>Tom de cor: ok, run, warn, err, wait, mute, text.</summary>
    public static string Tom(string status) => status switch
    {
        Executando => "run",
        Aguardando => "wait",
        Pausado => "warn",
        Falhou => "err",
        Interrompido => "text",
        Concluido => "ok",
        _ => "mute",
    };

    /// <summary>Pode retomar do passo em que parou.</summary>
    public static bool Retomavel(string status) =>
        status is Pausado or Falhou or Interrompido or Aguardando or Pendente;
}

/// <summary>Situação de um passo (iteração) ou de uma etapa de deploy.</summary>
public static class Situacao
{
    public const string Pendente = "pendente";
    public const string Rodando = "rodando";
    public const string Ok = "ok";
    public const string Aviso = "aviso";
    public const string Falhou = "falhou";
    public const string Pulado = "pulado";

    public static string Tom(string? s) => s switch
    {
        Rodando => "run",
        Ok => "ok",
        Aviso => "warn",
        Falhou => "err",
        _ => "mute",
    };

    public static string Simbolo(string? s) => s switch
    {
        Rodando => "▶",
        Ok => "✔",
        Aviso => "!",
        Falhou => "✖",
        Pulado => "–",
        _ => "·",
    };
}

public sealed class Loop
{
    public int Formato { get; set; } = 1;
    public string Nome { get; set; } = "";
    public string Titulo { get; set; } = "";
    public string CriadoEm { get; set; } = "";
    public string Status { get; set; } = StatusLoop.Rascunho;
    public string Origem { get; set; } = "objetivo";
    public string Objetivo { get; set; } = "";
    public ConfigLoop Config { get; set; } = new();
    public List<Fase> Fases { get; set; } = [];

    [JsonIgnore(Condition = JsonIgnoreCondition.Never)]
    public Iteracao? Iteracao { get; set; }

    public Totais Totais { get; set; } = new();
    public UltimaExecucao? UltimaExecucao { get; set; }

    [JsonIgnore]
    public IEnumerable<Etapa> Etapas => Fases.SelectMany(f => f.Etapas);

    [JsonIgnore]
    public int TotalEtapas => Fases.Sum(f => f.Etapas.Count);

    [JsonIgnore]
    public int Entregues => Etapas.Count(e => e.Status == StatusEtapa.Entregue);

    public Etapa? Etapa(int numero) => Etapas.FirstOrDefault(e => e.Numero == numero);

    public Fase? FaseDa(int numero) => Fases.FirstOrDefault(f => f.Etapas.Any(e => e.Numero == numero));

    public Etapa? ProximaEtapa() => Etapas.OrderBy(e => e.Numero).FirstOrDefault(e => e.Status != StatusEtapa.Entregue);
}

public sealed class ConfigLoop
{
    public string Modelo { get; set; } = "";
    public List<string> Escopo { get; set; } = [];
    public string PrefixoCommit { get; set; } = "";
    public List<Verificacao> Verificacoes { get; set; } = [];
    public string Regras { get; set; } = "";
    public string ForaDoEscopo { get; set; } = "";
    public bool Antecipar { get; set; } = true;
    public Limites Limites { get; set; } = new();
}

public sealed class Verificacao
{
    public string Id { get; set; } = "";
    public string Rotulo { get; set; } = "";
    public string Comando { get; set; } = "";
    public string Pasta { get; set; } = ".";
}

/// <summary>Só o que difere do padrão é gravado; os valores efetivos vêm de <see cref="Efetivos"/>.</summary>
public sealed class Limites
{
    public int? TentativasPorPasso { get; set; }
    public int? RecuperacoesPorIteracao { get; set; }
    public int? Correcoes { get; set; }
    public int? Continuacoes { get; set; }
    public int? TarefasPorSessao { get; set; }
    public int? SessaoMin { get; set; }
    public int? SessaoOciosaMin { get; set; }
    public int? ComandoMin { get; set; }
    public int? IteracoesPorExecucao { get; set; }

    public LimitesEfetivos Efetivos() => new(
        TentativasPorPasso ?? 3,
        RecuperacoesPorIteracao ?? 4,
        Correcoes ?? 3,
        Continuacoes ?? 2,
        TarefasPorSessao ?? 8,
        SessaoMin ?? 60,
        SessaoOciosaMin ?? 10,
        ComandoMin ?? 15,
        IteracoesPorExecucao ?? 0);
}

public sealed record LimitesEfetivos(
    int TentativasPorPasso,
    int RecuperacoesPorIteracao,
    int Correcoes,
    int Continuacoes,
    int TarefasPorSessao,
    int SessaoMin,
    int SessaoOciosaMin,
    int ComandoMin,
    int IteracoesPorExecucao);

public sealed class Fase
{
    public string Nome { get; set; } = "";
    public List<Etapa> Etapas { get; set; } = [];
}

public static class StatusEtapa
{
    public const string Pendente = "pendente";
    public const string Entregue = "entregue";
}

public sealed class Etapa
{
    public int Numero { get; set; }
    public string Titulo { get; set; } = "";
    public string Assunto { get; set; } = "";
    public string Descricao { get; set; } = "";
    public string Spec { get; set; } = "";
    public bool SpecPronta { get; set; }
    public string Status { get; set; } = StatusEtapa.Pendente;
    public string? Commit { get; set; }
    public long? DuracaoMs { get; set; }
    public double? Custo { get; set; }
    public string? EntregueEm { get; set; }
    public int? Iteracao { get; set; }
    public List<Passo>? Passos { get; set; }
    /// <summary>Sessões do Claude da iteração que entregou a etapa (mesmo formato de agora.json).</summary>
    public List<SessaoResumo>? Sessoes { get; set; }
}

public sealed class Iteracao
{
    public int Numero { get; set; }
    public int Etapa { get; set; }
    public string Inicio { get; set; } = "";
    public string CommitInicial { get; set; } = "";
    public int PassoAtual { get; set; }
    public string Titulo { get; set; } = "";
    public List<Passo> Passos { get; set; } = [];
}

public sealed class Passo
{
    public string Id { get; set; } = "";
    public string Situacao { get; set; } = Modelo.Situacao.Pendente;
    public long DuracaoMs { get; set; }
    public double Custo { get; set; }
    public int Tentativas { get; set; }
    public string? Detalhe { get; set; }
    public List<Recuperacao>? Recuperacoes { get; set; }
}

public sealed class Recuperacao
{
    public int Numero { get; set; }
    public string Erro { get; set; } = "";
    public string Causa { get; set; } = "";
    public string OQueFez { get; set; } = "";
    public bool Resolvida { get; set; }
    public bool PrecisaPessoa { get; set; }
    public double Custo { get; set; }
    public string Em { get; set; } = "";
}

public sealed class Totais
{
    public long DuracaoMs { get; set; }
    public double Custo { get; set; }
    public int Execucoes { get; set; }
    public int Iteracoes { get; set; }
    public int Entregues { get; set; }
    public int Sessoes { get; set; }
    public int Turnos { get; set; }
    public int Verificacoes { get; set; }
    public int Correcoes { get; set; }
    public int Recuperacoes { get; set; }
    public int RecuperacoesResolvidas { get; set; }
    public int Falhas { get; set; }
    public int Commits { get; set; }
}

public sealed class UltimaExecucao
{
    public string? Inicio { get; set; }
    public string? Fim { get; set; }
    public string? Desfecho { get; set; }
    public string? Motivo { get; set; }
    public string? OQueFazer { get; set; }
}

/// <summary>Os 7 passos fixos de uma iteração, na ordem.</summary>
public static class Passos
{
    public const string Propor = "propor";
    public const string Partida = "partida";
    public const string CommitProposta = "commitProposta";
    public const string Aplicar = "aplicar";
    public const string Verificar = "verificar";
    public const string Arquivar = "arquivar";
    public const string CommitEntrega = "commitEntrega";

    public static readonly string[] Ordem = [Propor, Partida, CommitProposta, Aplicar, Verificar, Arquivar, CommitEntrega];

    public static string Nome(string id) => id switch
    {
        Propor => "Propor a spec",
        Partida => "Verificar ponto de partida",
        CommitProposta => "Commit da proposta",
        Aplicar => "Aplicar a spec",
        Verificar => "Verificar a mudança",
        Arquivar => "Arquivar a spec",
        CommitEntrega => "Commit da entrega",
        _ => id,
    };

    public static string PosCondicao(string id) => id switch
    {
        Propor => "proposta.md existe e tarefas.md tem pelo menos 1 tarefa",
        Partida or Verificar => "todas as verificações passam",
        Aplicar => "todas as tarefas do tarefas.md marcadas [x]",
        Arquivar => "a pasta da spec existe em specs/arquivo/",
        _ => "o passo termina sem erro",
    };
}
