using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace Devkit.Core.Infra;

/// <summary>Datas, durações, custos e textos curtos no padrão da interface.</summary>
public static partial class Formatos
{
    static readonly CultureInfo PtBr = CultureInfo.GetCultureInfo("pt-BR");

    public static long AgoraMs() => DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

    /// <summary>ISO-8601 em UTC com milissegundos, igual ao <c>Date.toISOString()</c> do JS.</summary>
    public static string Iso(DateTimeOffset? quando = null) =>
        (quando ?? DateTimeOffset.UtcNow).UtcDateTime.ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'", CultureInfo.InvariantCulture);

    public static DateTimeOffset? LerIso(string? texto) =>
        DateTimeOffset.TryParse(texto, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var d) ? d : null;

    public static DateTimeOffset DeMs(long ms) => DateTimeOffset.FromUnixTimeMilliseconds(ms);

    /// <summary>"2h26m", "14m10s", "41s".</summary>
    public static string Duracao(long ms)
    {
        if (ms < 0) ms = 0;
        var t = TimeSpan.FromMilliseconds(ms);
        if (t.TotalHours >= 1) return $"{(int)t.TotalHours}h{t.Minutes:00}m";
        if (t.TotalMinutes >= 1) return $"{t.Minutes}m{t.Seconds:00}s";
        return $"{t.Seconds}s";
    }

    /// <summary>"2h26m03s", "14m52s", "0m04s" (cronômetro).</summary>
    public static string Cronometro(long ms)
    {
        if (ms < 0) ms = 0;
        var t = TimeSpan.FromMilliseconds(ms);
        if (t.TotalHours >= 1) return $"{(int)t.TotalHours}h{t.Minutes:00}m{t.Seconds:00}s";
        return $"{t.Minutes}m{t.Seconds:00}s";
    }

    public static string Custo(double dolares) => "US$ " + dolares.ToString("0.00", PtBr);

    public static string Hora(long ms) => DeMs(ms).ToLocalTime().ToString("HH:mm:ss", CultureInfo.InvariantCulture);

    public static string HoraCurta(DateTimeOffset d) => d.ToLocalTime().ToString("HH:mm", CultureInfo.InvariantCulture);

    /// <summary>"agora", "há 6 min", "há 3 h", "ontem", "há 3 dias".</summary>
    public static string Ha(DateTimeOffset? quando)
    {
        if (quando is null) return "";
        var d = DateTimeOffset.UtcNow - quando.Value;
        if (d.TotalSeconds < 45) return "agora";
        if (d.TotalMinutes < 60) return $"há {Math.Max(1, (int)d.TotalMinutes)} min";
        if (d.TotalHours < 24) return $"há {(int)d.TotalHours} h";
        if (d.TotalDays < 2) return "ontem";
        return $"há {(int)d.TotalDays} dias";
    }

    public static string Porcentagem(int parte, int total) =>
        total <= 0 ? "0%" : $"{(int)Math.Round(100.0 * parte / total)}%";

    /// <summary>Uma linha, sem quebras, com no máximo <paramref name="max"/> caracteres.</summary>
    public static string UmaLinha(string? texto, int max = 200)
    {
        if (string.IsNullOrEmpty(texto)) return "";
        var t = Espacos().Replace(texto, " ").Trim();
        return t.Length <= max ? t : t[..(max - 1)] + "…";
    }

    /// <summary>Sem acentos e em minúsculas (busca e kebab-case).</summary>
    public static string SemAcentos(string texto)
    {
        var normal = texto.Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(normal.Length);
        foreach (var c in normal)
            if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark) sb.Append(c);
        return sb.ToString().Normalize(NormalizationForm.FormC).ToLowerInvariant();
    }

    public static string Kebab(string texto)
    {
        var t = NaoAlfa().Replace(SemAcentos(texto), "-").Trim('-');
        return string.IsNullOrEmpty(t) ? "etapa" : t;
    }

    public static bool NomeValido(string nome) => KebabValido().IsMatch(nome);

    /// <summary>"~/projetos/app" para caminhos dentro da pasta pessoal.</summary>
    public static string ComTil(string caminho)
    {
        var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        if (!string.IsNullOrEmpty(home) && caminho.StartsWith(home, StringComparison.Ordinal))
            return "~" + caminho[home.Length..];
        return caminho;
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex Espacos();

    [GeneratedRegex(@"[^a-z0-9]+")]
    private static partial Regex NaoAlfa();

    [GeneratedRegex(@"^[a-z0-9]+(-[a-z0-9]+)*$")]
    private static partial Regex KebabValido();
}
