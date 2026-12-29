using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Devkit.Core.Infra;

/// <summary>
/// Leitura e gravação dos JSON do <c>.devkit/</c> no formato compartilhado com o CLI:
/// camelCase em português, campos desconhecidos ignorados, indentado com 2 espaços,
/// gravação atômica (arquivo temporário + rename).
/// </summary>
public static class Json
{
    public static readonly JsonSerializerOptions Opcoes = Criar(indentado: true);
    public static readonly JsonSerializerOptions Linha = Criar(indentado: false);

    static JsonSerializerOptions Criar(bool indentado) => new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        WriteIndented = indentado,
        IndentSize = 2,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        NumberHandling = JsonNumberHandling.AllowReadingFromString,
        ReadCommentHandling = JsonCommentHandling.Skip,
        AllowTrailingCommas = true,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Skip,
    };

    public static string Serializar<T>(T valor, bool indentado = true) =>
        JsonSerializer.Serialize(valor, indentado ? Opcoes : Linha);

    public static T? Desserializar<T>(string texto) where T : class
    {
        try { return JsonSerializer.Deserialize<T>(texto, Opcoes); }
        catch (JsonException) { return null; }
    }

    /// <summary>Lê um arquivo JSON; devolve null se não existir ou estiver inválido.</summary>
    public static T? Ler<T>(string caminho) where T : class
    {
        for (var tentativa = 0; tentativa < 3; tentativa++)
        {
            try
            {
                if (!File.Exists(caminho)) return null;
                var texto = File.ReadAllText(caminho, Encoding.UTF8);
                if (string.IsNullOrWhiteSpace(texto)) return null;
                return JsonSerializer.Deserialize<T>(texto, Opcoes);
            }
            catch (IOException) { Thread.Sleep(30); }
            catch (UnauthorizedAccessException) { Thread.Sleep(30); }
            catch (JsonException) { return null; }
        }
        return null;
    }

    /// <summary>Grava de forma atômica: <c>arquivo.tmp-&lt;pid&gt;</c> e depois rename.</summary>
    public static void Gravar<T>(string caminho, T valor)
    {
        var texto = Serializar(valor) + "\n";
        GravarTextoAtomico(caminho, texto);
    }

    public static void GravarTextoAtomico(string caminho, string texto)
    {
        var pasta = Path.GetDirectoryName(caminho);
        if (!string.IsNullOrEmpty(pasta)) Directory.CreateDirectory(pasta);
        var temp = $"{caminho}.tmp-{Environment.ProcessId}-{Environment.CurrentManagedThreadId}";
        File.WriteAllText(temp, texto, new UTF8Encoding(false));
        for (var tentativa = 0; ; tentativa++)
        {
            try { File.Move(temp, caminho, overwrite: true); return; }
            catch (IOException) when (tentativa < 5) { Thread.Sleep(20); }
            catch (UnauthorizedAccessException) when (tentativa < 5) { Thread.Sleep(20); }
        }
    }
}
