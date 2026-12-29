namespace Devkit.Core.Infra;

public sealed record CommitResumo(string Hash, string Assunto, string Autor, DateTimeOffset Quando);

/// <summary>Operações de git usadas pelo motor, pelo deploy e pela interface.</summary>
public sealed class Git(string raiz)
{
    public string Raiz { get; } = raiz;

    public (int codigo, string saida, string erro) Rodar(params string[] args) =>
        Processos.Capturar("git", args, Raiz);

    string? Saida(params string[] args)
    {
        var (c, s, _) = Rodar(args);
        return c == 0 ? s.Trim() : null;
    }

    public bool EhRepositorio => Saida("rev-parse", "--is-inside-work-tree") == "true";

    public string? Toplevel => Saida("rev-parse", "--show-toplevel");

    public string Branch => Saida("rev-parse", "--abbrev-ref", "HEAD") ?? "";

    public string Head => Saida("rev-parse", "HEAD") ?? "";

    public string HeadCurto => Saida("rev-parse", "--short", "HEAD") ?? "";

    public string Usuario => Saida("config", "user.name") is { Length: > 0 } u ? u : Environment.UserName;

    /// <summary>Commits à frente do upstream (↑N do rodapé), ou null sem upstream.</summary>
    public int? AFrente => int.TryParse(Saida("rev-list", "--count", "@{u}..HEAD"), out var n) ? n : null;

    /// <summary>Linhas do <c>git status --porcelain</c> restritas aos caminhos.</summary>
    public List<string> Status(IEnumerable<string> caminhos)
    {
        var args = new List<string> { "status", "--porcelain", "--untracked-files=all", "--" };
        args.AddRange(caminhos);
        var (c, s, _) = Rodar([.. args]);
        if (c != 0) return [];
        return s.Split('\n', StringSplitOptions.RemoveEmptyEntries).Select(l => l.TrimEnd()).ToList();
    }

    /// <summary>
    /// <c>git add -A -- caminhos</c> + <c>git commit -m msg -- caminhos</c>. Devolve o hash curto,
    /// ou null quando não havia nada para commitar.
    /// </summary>
    public string? Commitar(IReadOnlyList<string> caminhos, string mensagem)
    {
        if (Status(caminhos).Count == 0) return null;
        var add = new List<string> { "add", "-A", "--" };
        add.AddRange(caminhos);
        var (ca, _, ea) = Rodar([.. add]);
        if (ca != 0) throw new InvalidOperationException($"git add falhou: {Formatos.UmaLinha(ea, 300)}");
        if (Status(caminhos).Count == 0) return null;
        var commit = new List<string> { "commit", "-m", mensagem, "--" };
        commit.AddRange(caminhos);
        var (cc, so, ec) = Rodar([.. commit]);
        if (cc != 0)
        {
            var texto = $"{so}\n{ec}";
            if (texto.Contains("nothing to commit", StringComparison.OrdinalIgnoreCase) ||
                texto.Contains("nada a submeter", StringComparison.OrdinalIgnoreCase))
                return null;
            throw new InvalidOperationException($"git commit falhou: {Formatos.UmaLinha(texto, 400)}");
        }
        return HeadCurto;
    }

    /// <summary>Commits em HEAD que não estão em <paramref name="desde"/> (ou os últimos N sem base).</summary>
    public List<CommitResumo> Log(string? desde, int maximo = 30)
    {
        var args = new List<string> { "log", $"--max-count={maximo}", "--pretty=format:%h%x1f%s%x1f%an%x1f%cI" };
        if (!string.IsNullOrEmpty(desde)) args.Add($"{desde}..HEAD");
        var (c, s, _) = Rodar([.. args]);
        if (c != 0) return [];
        var lista = new List<CommitResumo>();
        foreach (var linha in s.Split('\n', StringSplitOptions.RemoveEmptyEntries))
        {
            var p = linha.Split('\x1f');
            if (p.Length < 4) continue;
            lista.Add(new CommitResumo(p[0], p[1], p[2], DateTimeOffset.TryParse(p[3], out var d) ? d : DateTimeOffset.MinValue));
        }
        return lista;
    }

    public bool ExisteCommit(string hash) => !string.IsNullOrEmpty(hash) && Rodar("cat-file", "-e", hash + "^{commit}").codigo == 0;
}
