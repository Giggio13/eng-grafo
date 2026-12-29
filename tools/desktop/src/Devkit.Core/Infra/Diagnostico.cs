using Devkit.Core.Modelo;
using Devkit.Core.Motor;

namespace Devkit.Core.Infra;

public sealed record ItemDeDiagnostico(string Nome, bool Ok, string Detalhe, bool Obrigatorio = true);

/// <summary>A tela Status: ferramentas no PATH, repositório git e configuração do devkit.</summary>
public static class Diagnostico
{
    public static List<ItemDeDiagnostico> Verificar(string raiz)
    {
        var itens = new List<ItemDeDiagnostico>();
        var (exe, prefixo) = Claude.Executavel();
        var claudeCustom = Environment.GetEnvironmentVariable("DEVKIT_CLAUDE");
        itens.Add(Ferramenta("claude", exe, prefixo.Count > 0 ? [.. prefixo, "--version"] : ["--version"],
            string.IsNullOrWhiteSpace(claudeCustom) ? null : $"DEVKIT_CLAUDE={claudeCustom}"));
        itens.Add(Ferramenta("git", Processos.Encontrar("git") ?? "git", ["--version"]));
        itens.Add(Ferramenta("node", Processos.Encontrar("node") ?? "node", ["--version"]));
        itens.Add(Ferramenta("dotnet", Processos.Encontrar("dotnet") ?? "dotnet", ["--version"], obrigatorio: false));

        var git = new Git(raiz);
        itens.Add(git.EhRepositorio
            ? new ItemDeDiagnostico("repositório git", true, $"{Formatos.ComTil(raiz)} · branch {git.Branch} · {git.HeadCurto}")
            : new ItemDeDiagnostico("repositório git", false, $"{Formatos.ComTil(raiz)} não é um repositório git: commits e deploy ficam desligados"));

        var c = new Caminhos(raiz);
        if (!File.Exists(c.Config))
            itens.Add(new ItemDeDiagnostico(".devkit/config.json", false, "não existe: testes, deploy e itens extras do menu ficam desligados", false));
        else
        {
            var cfg = Json.Ler<ConfigDevkit>(c.Config);
            itens.Add(cfg is null
                ? new ItemDeDiagnostico(".devkit/config.json", false, "JSON inválido")
                : new ItemDeDiagnostico(".devkit/config.json", true,
                    $"testes {(cfg.Testes is null ? "—" : "ok")} · {cfg.Deploy?.Ambientes.Count ?? 0} ambiente(s) · {cfg.Deploy?.Marcos.Count ?? 0} marco(s) · {cfg.Menu.Sum(g => g.Itens.Count)} item(ns) de menu", false));
        }
        var loops = new Loops(c).Nomes().Count();
        itens.Add(new ItemDeDiagnostico(".devkit/loops", true, $"{loops} loop(s)", false));
        return itens;
    }

    static ItemDeDiagnostico Ferramenta(string nome, string exe, string[] args, string? extra = null, bool obrigatorio = true)
    {
        var (codigo, saida, erro) = Processos.Capturar(exe, args, Environment.CurrentDirectory, 15_000);
        var versao = Formatos.UmaLinha((saida.Length > 0 ? saida : erro).Split('\n').FirstOrDefault() ?? "", 80);
        return codigo == 0
            ? new ItemDeDiagnostico(nome, true, $"{versao} · {Formatos.ComTil(exe)}{(extra is null ? "" : $" · {extra}")}", obrigatorio)
            : new ItemDeDiagnostico(nome, false, $"não encontrado no PATH{(extra is null ? "" : $" ({extra})")}", obrigatorio);
    }
}
