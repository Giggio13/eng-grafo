namespace Devkit.Core.Modelo;

/// <summary><c>.execucao/agora.json</c>: retrato ao vivo do vigia.</summary>
public sealed class Agora
{
    public int Pid { get; set; }
    public long AtualizadoEm { get; set; }
    public int? Iteracao { get; set; }
    public int? Etapa { get; set; }
    public int? Passo { get; set; }
    public long? PassoDesde { get; set; }
    public ProgressoTarefas? Tarefas { get; set; }
    public List<Atividade> Atividades { get; set; } = [];
    public List<SessaoResumo> Sessoes { get; set; } = [];
    public SessaoAtual? SessaoAtual { get; set; }
    public string? Paralelo { get; set; }
    public string? Aviso { get; set; }
    public string? Espera { get; set; }
}

public sealed class ProgressoTarefas
{
    public int Feitas { get; set; }
    public int Total { get; set; }
    public string? Atual { get; set; }
}

public sealed class Atividade
{
    public long Em { get; set; }
    public string Tipo { get; set; } = "texto"; // ferramenta | texto
    public string? Ferramenta { get; set; }
    public string Texto { get; set; } = "";
}

public sealed class SessaoResumo
{
    public string Rotulo { get; set; } = "";
    public string Passo { get; set; } = "";
    public int Tentativa { get; set; } = 1;
    public bool Ok { get; set; }
    public double Custo { get; set; }
    public int Turnos { get; set; }
    public long DuracaoMs { get; set; }
    public long Inicio { get; set; }
    public long Fim { get; set; }
    public string? Erro { get; set; }
}

public sealed class SessaoAtual
{
    public string Rotulo { get; set; } = "";
    public string Passo { get; set; } = "";
    public long Inicio { get; set; }
    public int Turnos { get; set; }
}

/// <summary>Uma linha de <c>eventos.jsonl</c>.</summary>
public sealed class Evento
{
    public long Em { get; set; }
    public string Nivel { get; set; } = NivelEvento.Info;
    public string Texto { get; set; } = "";
    public int? Etapa { get; set; }
    public string? Passo { get; set; }
}

public static class NivelEvento
{
    public const string Info = "info";
    public const string Ok = "ok";
    public const string Aviso = "aviso";
    public const string Erro = "erro";
    public const string Passo = "passo";
    public const string Claude = "claude";
    public const string Comando = "comando";
    public const string Saida = "saida";

    public static readonly string[] Todos = [Info, Ok, Aviso, Erro, Passo, Claude, Comando, Saida];

    public static string Rotulo(string nivel) => nivel switch
    {
        Saida => "SAÍDA",
        _ => nivel.ToUpperInvariant(),
    };
}

/// <summary><c>.execucao/controle.json</c>: pedidos da interface para o vigia.</summary>
public sealed class Controle
{
    public bool Pausar { get; set; }
    public bool Parar { get; set; }
    public long Em { get; set; }
}
