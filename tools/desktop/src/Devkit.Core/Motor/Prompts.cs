using System.Reflection;
using System.Text.RegularExpressions;
using Devkit.Core.Modelo;

namespace Devkit.Core.Motor;

/// <summary>Os modelos de prompt (cópia embutida de <c>cli/src/loops/prompts/*.md</c>).</summary>
public static partial class Prompts
{
    public static readonly string[] Tarefas = ["planejar", "propor", "tarefas", "antecipar", "aplicar", "corrigir", "recuperar"];

    public static string Modelo(string nome)
    {
        var asm = typeof(Prompts).Assembly;
        using var s = asm.GetManifestResourceStream($"Devkit.Core.Prompts.{nome}.md")
            ?? throw new InvalidOperationException($"prompt {nome} não encontrado");
        using var r = new StreamReader(s);
        return r.ReadToEnd();
    }

    /// <summary>Troca os marcadores <c>{{NOME}}</c>; os que não tiverem valor ficam vazios.</summary>
    public static string Preencher(string modelo, IReadOnlyDictionary<string, string> valores) =>
        Marcador().Replace(modelo, m => valores.TryGetValue(m.Groups[1].Value, out var v) ? v : "").TrimEnd();

    /// <summary>Prompt preenchido + a linha <c>[devkit] tarefa=&lt;tipo&gt; spec=&lt;pasta&gt;</c>.</summary>
    public static string Montar(string tarefa, IReadOnlyDictionary<string, string> valores, string specAbsoluta) =>
        $"{Preencher(Modelo(tarefa), valores)}\n\n[devkit] tarefa={tarefa} spec={specAbsoluta}";

    public static string Escopo(ConfigLoop c) =>
        c.Escopo.Count == 0 ? "o repositório inteiro" : string.Join(", ", c.Escopo.Select(p => $"`{p}`"));

    public static string TextoVerificacoes(ConfigLoop c) =>
        c.Verificacoes.Count == 0
            ? "(nenhuma verificação configurada)"
            : string.Join("\n", c.Verificacoes.Select(v => $"- {v.Rotulo}: `{v.Comando}` (na pasta `{v.Pasta}`)"));

    [GeneratedRegex(@"\{\{([A-Z_]+)\}\}")]
    private static partial Regex Marcador();

    // ─── esquemas das respostas estruturadas ────────────────────────────────

    public const string EsquemaPlanejar = """
    {"type":"object","required":["titulo","fases","verificacoes","escopo","prefixoCommit","regras","foraDoEscopo"],"properties":{"titulo":{"type":"string"},"regras":{"type":"string"},"foraDoEscopo":{"type":"string"},"escopo":{"type":"array","items":{"type":"string"}},"prefixoCommit":{"type":"string"},"verificacoes":{"type":"array","items":{"type":"object","required":["rotulo","comando","pasta"],"properties":{"rotulo":{"type":"string"},"comando":{"type":"string"},"pasta":{"type":"string"}}}},"fases":{"type":"array","items":{"type":"object","required":["nome","etapas"],"properties":{"nome":{"type":"string"},"etapas":{"type":"array","items":{"type":"object","required":["titulo","assunto","descricao"],"properties":{"titulo":{"type":"string"},"assunto":{"type":"string"},"descricao":{"type":"string"}}}}}}}}}
    """;

    public const string EsquemaSpec = """
    {"type":"object","required":["titulo","comparacao"],"properties":{"titulo":{"type":"string"},"comparacao":{"type":"string"}}}
    """;

    public const string EsquemaRecuperar = """
    {"type":"object","required":["resolvido","causa","oQueFez","precisaPessoa","oQueFazer"],"properties":{"resolvido":{"type":"boolean"},"causa":{"type":"string"},"oQueFez":{"type":"string"},"precisaPessoa":{"type":"boolean"},"oQueFazer":{"type":"string"}}}
    """;
}

public sealed record Tarefa(int Linha, bool Feita, string Texto);

/// <summary>Leitura das tarefas do <c>tarefas.md</c>: linhas <c>^\s*[-*] \[( |x|X)\] (.+)$</c>.</summary>
public static partial class ArquivoDeTarefas
{
    public static List<Tarefa> Ler(string arquivo)
    {
        if (!File.Exists(arquivo)) return [];
        var linhas = File.ReadAllLines(arquivo);
        var lista = new List<Tarefa>();
        for (var i = 0; i < linhas.Length; i++)
        {
            var m = Linha().Match(linhas[i]);
            if (m.Success) lista.Add(new Tarefa(i, m.Groups[1].Value is "x" or "X", m.Groups[2].Value.Trim()));
        }
        return lista;
    }

    public static (int feitas, int total) Contar(string arquivo)
    {
        var t = Ler(arquivo);
        return (t.Count(x => x.Feita), t.Count);
    }

    [GeneratedRegex(@"^\s*[-*] \[( |x|X)\] (.+)$")]
    private static partial Regex Linha();
}
