using Devkit.Core.Infra;

namespace Devkit.Desktop;

/// <summary>Preferências da pessoa (tema, último projeto, histórico de testes), fora do repositório.</summary>
public sealed class Configuracoes
{
    public string Tema { get; set; } = "escuro";
    public string? UltimoProjeto { get; set; }
    public Dictionary<string, List<ExecucaoDeTestes>> Testes { get; set; } = [];

    public string? UltimoProjetoValido() =>
        !string.IsNullOrEmpty(UltimoProjeto) && Directory.Exists(UltimoProjeto) && Environment.GetEnvironmentVariable("DEVKIT_IGNORAR_ULTIMO") is null
            ? UltimoProjeto : null;

    public static string Pasta
    {
        get
        {
            var env = Environment.GetEnvironmentVariable("DEVKIT_DESKTOP_CONFIG");
            if (!string.IsNullOrWhiteSpace(env)) return env;
            return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "devkit-desktop");
        }
    }

    static string Arquivo => Path.Combine(Pasta, "preferencias.json");

    static Configuracoes? _atual;
    public static Configuracoes Atual => _atual ??= Json.Ler<Configuracoes>(Arquivo) ?? new Configuracoes();

    /// <summary>Em modo captura nada é gravado (não mexe nas preferências reais).</summary>
    public static bool SomenteLeitura { get; set; }

    public static void Salvar()
    {
        if (SomenteLeitura) return;
        try { Json.Gravar(Arquivo, Atual); } catch { }
    }
}

public sealed class ExecucaoDeTestes
{
    public int Numero { get; set; }
    public long Inicio { get; set; }
    public long DuracaoMs { get; set; }
    public bool Ok { get; set; }
    public int Codigo { get; set; }
    public string Branch { get; set; } = "";
    public string Resumo { get; set; } = "";
}
