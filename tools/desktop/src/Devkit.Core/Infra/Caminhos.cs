namespace Devkit.Core.Infra;

/// <summary>Todos os caminhos de <c>&lt;raiz&gt;/.devkit/</c>.</summary>
public sealed class Caminhos(string raiz)
{
    public string Raiz { get; } = Path.GetFullPath(raiz);
    public string Devkit => Path.Combine(Raiz, ".devkit");
    public string Config => Path.Combine(Devkit, "config.json");
    public string Loops => Path.Combine(Devkit, "loops");
    public string Deploys => Path.Combine(Devkit, "deploys");
    public string GitIgnore => Path.Combine(Devkit, ".gitignore");

    public CaminhosDoLoop Loop(string nome) => new(this, nome);

    /// <summary>Cria <c>.devkit/</c> e o <c>.gitignore</c> que tira a execução e os deploys do git.</summary>
    public void Garantir()
    {
        Directory.CreateDirectory(Devkit);
        if (!File.Exists(GitIgnore))
            File.WriteAllText(GitIgnore, "loops/*/.execucao/\ndeploys/\n");
    }

    /// <summary>
    /// A raiz de trabalho: o toplevel do git a partir da pasta dada; sem git, a pasta mais próxima
    /// (ela mesma ou acima) que já tem <c>.devkit/</c>; senão, a própria pasta.
    /// </summary>
    public static string DescobrirRaiz(string? pasta = null)
    {
        var inicio = Path.GetFullPath(pasta ?? Directory.GetCurrentDirectory());
        for (var atual = new DirectoryInfo(inicio); atual is not null; atual = atual.Parent)
        {
            if (Directory.Exists(Path.Combine(atual.FullName, ".git")) || File.Exists(Path.Combine(atual.FullName, ".git")))
                return atual.FullName;
        }
        for (var atual = new DirectoryInfo(inicio); atual is not null; atual = atual.Parent)
        {
            if (Directory.Exists(Path.Combine(atual.FullName, ".devkit")))
                return atual.FullName;
        }
        return inicio;
    }
}

public sealed class CaminhosDoLoop(Caminhos caminhos, string nome)
{
    public Caminhos Base { get; } = caminhos;
    public string Nome { get; } = nome;
    public string Pasta => Path.Combine(Base.Loops, Nome);
    public string PastaRelativa => Path.GetRelativePath(Base.Raiz, Pasta).Replace('\\', '/');
    public string LoopJson => Path.Combine(Pasta, "loop.json");
    public string PlanoMd => Path.Combine(Pasta, "plano.md");
    public string Specs => Path.Combine(Pasta, "specs");
    public string Arquivo => Path.Combine(Specs, "arquivo");
    public string Execucao => Path.Combine(Pasta, ".execucao");
    public string VigiaPid => Path.Combine(Execucao, "vigia.pid");
    public string VigiaLog => Path.Combine(Execucao, "vigia.log");
    public string AgoraJson => Path.Combine(Execucao, "agora.json");
    public string EventosJsonl => Path.Combine(Execucao, "eventos.jsonl");
    public string ControleJson => Path.Combine(Execucao, "controle.json");
    public string Sessoes => Path.Combine(Execucao, "sessoes");
    public string Verificacoes => Path.Combine(Execucao, "verificacoes");

    public string Spec(string spec) => Path.Combine(Specs, spec);
    public string SpecArquivada(string spec) => Path.Combine(Arquivo, spec);

    /// <summary>Pasta atual da spec: ativa se existir, senão a arquivada.</summary>
    public string SpecAtualOuArquivada(string spec) =>
        Directory.Exists(Spec(spec)) ? Spec(spec) : SpecArquivada(spec);

    public string Relativo(string caminho) => Path.GetRelativePath(Base.Raiz, caminho).Replace('\\', '/');
}
