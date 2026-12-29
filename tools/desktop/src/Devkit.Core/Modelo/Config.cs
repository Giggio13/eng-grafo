namespace Devkit.Core.Modelo;

/// <summary><c>.devkit/config.json</c> (opcional).</summary>
public sealed class ConfigDevkit
{
    public ConfigTestes? Testes { get; set; }
    public ConfigDeploy? Deploy { get; set; }
    public List<GrupoMenu> Menu { get; set; } = [];

    public ItemMenu? ItemDoMenu(string id) =>
        Menu.SelectMany(g => g.Itens).SelectMany(Achatar).FirstOrDefault(i => string.Equals(i.Id, id, StringComparison.OrdinalIgnoreCase));

    static IEnumerable<ItemMenu> Achatar(ItemMenu i) => new[] { i }.Concat(i.Itens.SelectMany(Achatar));
}

public sealed class ConfigTestes
{
    public string Comando { get; set; } = "";
    public string Pasta { get; set; } = ".";
}

public sealed class ConfigDeploy
{
    public List<AmbienteDeploy> Ambientes { get; set; } = [];
    public List<MarcoConfig> Marcos { get; set; } = [];
}

public sealed class AmbienteDeploy
{
    public string Id { get; set; } = "";
    public string Nome { get; set; } = "";
    public string Confirmacao { get; set; } = "simnao"; // simnao | codigo
    public string? ExigeBranch { get; set; }
    public string? Descricao { get; set; }
}

public sealed class MarcoConfig
{
    public string Id { get; set; } = "";
    public string Nome { get; set; } = "";
    public bool Paralelo { get; set; }
    public List<EtapaConfig> Etapas { get; set; } = [];
}

public sealed class EtapaConfig
{
    public string Id { get; set; } = "";
    public string Nome { get; set; } = "";
    public string Comando { get; set; } = "";
    public bool Opcional { get; set; }
}

public sealed class GrupoMenu
{
    public string Grupo { get; set; } = "";
    public List<ItemMenu> Itens { get; set; } = [];
}

public sealed class ItemMenu
{
    public string Id { get; set; } = "";
    public string Nome { get; set; } = "";
    public string Descricao { get; set; } = "";
    public string Comando { get; set; } = "";
    public string? Pasta { get; set; }
    public List<string> Palavras { get; set; } = [];
    /// <summary>Subitens: o item abre uma subpágina com eles.</summary>
    public List<ItemMenu> Itens { get; set; } = [];
    /// <summary>Etiqueta fixa à direita (ex.: "✔ executado" verde).</summary>
    public EtiquetaMenu? Etiqueta { get; set; }
    /// <summary>Motivo: o item aparece desabilitado com este texto na dica.</summary>
    public string? Indisponivel { get; set; }

    [System.Text.Json.Serialization.JsonIgnore]
    public bool Habilitado => string.IsNullOrWhiteSpace(Indisponivel) && (!string.IsNullOrWhiteSpace(Comando) || Itens.Count > 0);

    [System.Text.Json.Serialization.JsonIgnore]
    public string MotivoDesabilitado => !string.IsNullOrWhiteSpace(Indisponivel) ? Indisponivel!
        : Habilitado ? "" : "sem comando configurado em .devkit/config.json";
}

public sealed class EtiquetaMenu
{
    public string Texto { get; set; } = "";
    /// <summary>green | yellow | red | cyan | magenta | gray.</summary>
    public string? Cor { get; set; }

    [System.Text.Json.Serialization.JsonIgnore]
    public string Tom => Cor switch
    {
        "green" => "ok", "yellow" => "warn", "red" => "err", "cyan" => "run", "magenta" => "wait", _ => "mute",
    };
}

/// <summary><c>.devkit/deploys/&lt;id&gt;.json</c>.</summary>
public sealed class RegistroDeploy
{
    public string Id { get; set; } = "";
    public string Ambiente { get; set; } = "";
    public string NomeAmbiente { get; set; } = "";
    public string Inicio { get; set; } = "";
    public string? Fim { get; set; }
    public string Branch { get; set; } = "";
    public string Commit { get; set; } = "";
    public string Quem { get; set; } = "";
    public string Desfecho { get; set; } = DesfechoDeploy.Executando;
    public string? Mensagem { get; set; }
    public List<string> Avisos { get; set; } = [];
    public string Log { get; set; } = "";
    public List<MarcoDeploy> Marcos { get; set; } = [];

    [System.Text.Json.Serialization.JsonIgnore]
    public IEnumerable<EtapaDeploy> TodasEtapas => Marcos.SelectMany(m => m.Etapas);
}

public static class DesfechoDeploy
{
    public const string Executando = "executando";
    public const string Sucesso = "sucesso";
    public const string Avisos = "avisos";
    public const string Falha = "falha";

    public static string Tom(string d) => d switch
    {
        Executando => "run",
        Sucesso => "ok",
        Avisos => "warn",
        Falha => "err",
        _ => "mute",
    };

    public static string Rotulo(string d) => d switch
    {
        Executando => "Publicando",
        Sucesso => "Sucesso",
        Avisos => "Com avisos",
        Falha => "Falhou",
        _ => d,
    };
}

public sealed class MarcoDeploy
{
    public string Id { get; set; } = "";
    public string Nome { get; set; } = "";
    public bool Paralelo { get; set; }
    public List<EtapaDeploy> Etapas { get; set; } = [];
}

public sealed class EtapaDeploy
{
    public string Id { get; set; } = "";
    public string Nome { get; set; } = "";
    public string Comando { get; set; } = "";
    public bool Opcional { get; set; }
    public string Situacao { get; set; } = Modelo.Situacao.Pendente;
    public long Inicio { get; set; }
    public long Fim { get; set; }
    public long DuracaoMs { get; set; }
    public string Detalhe { get; set; } = "";
    public List<string> Saida { get; set; } = [];
}
