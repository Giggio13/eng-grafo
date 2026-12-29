using Devkit.Core.Infra;
using Devkit.Core.Motor;

namespace Devkit.Core.Tests;

/// <summary>Repositório git temporário + Claude falso (<c>tools/cli/scripts/claude-falso.mjs</c>).</summary>
public sealed class RepoTemporario : IDisposable
{
    public string Raiz { get; }
    public Caminhos Caminhos { get; }
    public Loops Loops { get; }
    public Git Git { get; }

    static readonly object TravaEnv = new();

    public RepoTemporario(bool git = true)
    {
        Raiz = Path.Combine(Path.GetTempPath(), "devkit-teste-" + Guid.NewGuid().ToString("N")[..8]);
        Directory.CreateDirectory(Raiz);
        Raiz = Path.GetFullPath(new DirectoryInfo(Raiz).FullName);
        // /var → /private/var no macOS: usa o caminho real para comparar com o toplevel do git
        Raiz = ResolverLink(Raiz);
        Caminhos = new Caminhos(Raiz);
        Loops = new Loops(Caminhos);
        Git = new Git(Raiz);
        File.WriteAllText(Path.Combine(Raiz, "README.md"), "# Projeto de teste\n");
        if (git)
        {
            Git.Rodar("init", "-q", "-b", "main");
            Git.Rodar("config", "user.name", "Teste");
            Git.Rodar("config", "user.email", "teste@example.com");
            Git.Rodar("config", "commit.gpgsign", "false");
            Git.Rodar("add", "-A");
            Git.Rodar("commit", "-q", "-m", "inicial");
        }
        PrepararClaudeFalso();
    }

    static string ResolverLink(string p)
    {
        var (c, s, _) = Processos.Capturar("/bin/sh", ["-c", $"cd '{p}' && pwd -P"], "/");
        return c == 0 ? s.Trim() : p;
    }

    public static string ClaudeFalso
    {
        get
        {
            for (var d = new DirectoryInfo(AppContext.BaseDirectory); d is not null; d = d.Parent)
            {
                var c = Path.Combine(d.FullName, "cli", "scripts", "claude-falso.mjs");
                if (File.Exists(c)) return c;
            }
            throw new FileNotFoundException("claude-falso.mjs não encontrado acima de " + AppContext.BaseDirectory);
        }
    }

    public static void PrepararClaudeFalso()
    {
        lock (TravaEnv)
        {
            Environment.SetEnvironmentVariable("DEVKIT_CLAUDE", ClaudeFalso);
            Environment.SetEnvironmentVariable("DEVKIT_FALSO_ATRASO", "5");
            Claude.EsperasDeNovaTentativa = [TimeSpan.FromMilliseconds(50), TimeSpan.FromMilliseconds(50)];
            Claude.EsperaDeLimite = TimeSpan.FromMilliseconds(50);
        }
    }

    public void Dispose()
    {
        try { Directory.Delete(Raiz, true); } catch { }
    }
}

[CollectionDefinition("claude-falso", DisableParallelization = true)]
public sealed class ColecaoClaudeFalso;
