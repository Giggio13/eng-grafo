using Devkit.Core.Infra;
using Devkit.Core.Modelo;
using Devkit.Core.Motor;

namespace Devkit.Desktop.ViewModels;

/// <summary>O projeto aberto: raiz, caminhos, loops, git e config.json (relido quando muda).</summary>
public sealed class Contexto
{
    public string Raiz { get; private set; } = "";
    public Caminhos Caminhos { get; private set; } = null!;
    public Loops Loops { get; private set; } = null!;
    public Git Git { get; private set; } = null!;
    public bool TemGit { get; private set; }
    DateTime _configEm;
    ConfigDevkit _config = new();

    public Contexto(string raiz) => Trocar(raiz);

    public void Trocar(string raiz)
    {
        Raiz = Caminhos.DescobrirRaiz(raiz);
        Caminhos = new Caminhos(Raiz);
        Loops = new Loops(Caminhos);
        Git = new Git(Raiz);
        TemGit = Git.EhRepositorio;
        _configEm = DateTime.MinValue;
        Configuracoes.Atual.UltimoProjeto = Raiz;
        Configuracoes.Salvar();
    }

    public string NomeDoProjeto => Path.GetFileName(Raiz.TrimEnd('/', '\\'));

    public bool TemConfig => File.Exists(Caminhos.Config);

    /// <summary>config.json atual (relido quando o arquivo muda; vazio se não existir).</summary>
    public ConfigDevkit Config
    {
        get
        {
            try
            {
                var em = File.Exists(Caminhos.Config) ? File.GetLastWriteTimeUtc(Caminhos.Config) : DateTime.MinValue;
                if (em != _configEm)
                {
                    _configEm = em;
                    _config = em == DateTime.MinValue ? new ConfigDevkit() : Json.Ler<ConfigDevkit>(Caminhos.Config) ?? new ConfigDevkit();
                }
            }
            catch { }
            return _config;
        }
    }
}
