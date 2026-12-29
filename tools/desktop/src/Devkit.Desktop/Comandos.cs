using Devkit.Core.Deploy;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;
using Devkit.Core.Motor;

namespace Devkit.Desktop;

/// <summary>
/// Operações sem janela, para scripts e demonstrações (as mesmas da interface):
/// <c>--planejar</c>, <c>--de-specs</c>, <c>--aprovar</c>, <c>--deploy</c>.
/// </summary>
public static class Comandos
{
    static Loops LoopsDe(string raiz) => new(new Caminhos(Caminhos.DescobrirRaiz(raiz)));

    public static int Planejar(string raiz, string nome, string objetivo, string modelo)
    {
        try
        {
            var loop = Criacao.DeObjetivo(LoopsDe(raiz), nome, objetivo, modelo,
                a => Console.WriteLine($"  {(a.Tipo == "texto" ? "claude" : a.Ferramenta)} {a.Texto}"), t => Console.WriteLine(t), CancellationToken.None)
                .GetAwaiter().GetResult();
            Console.WriteLine($"rascunho criado: {loop.Nome} · {loop.Fases.Count} fases · {loop.TotalEtapas} etapas");
            return 0;
        }
        catch (Exception ex) { Console.Error.WriteLine(ex.Message); return 1; }
    }

    public static int DeSpecs(string raiz, string nome, string pasta, string titulo)
    {
        try
        {
            var loop = Criacao.DeSpecs(LoopsDe(raiz), nome, pasta, titulo);
            Console.WriteLine($"loop criado: {loop.Nome} · {loop.Fases.Count} fases · {loop.TotalEtapas} etapas (pendente)");
            return 0;
        }
        catch (Exception ex) { Console.Error.WriteLine(ex.Message); return 1; }
    }

    public static int Aprovar(string raiz, string nome)
    {
        try { LoopsDe(raiz).Aprovar(nome); Console.WriteLine($"{nome}: aprovado"); return 0; }
        catch (Exception ex) { Console.Error.WriteLine(ex.Message); return 1; }
    }

    public static int Deploy(string raiz, string ambiente)
    {
        var c = new Caminhos(Caminhos.DescobrirRaiz(raiz));
        var cfg = Json.Ler<ConfigDevkit>(c.Config)?.Deploy;
        if (cfg is null) { Console.Error.WriteLine("sem deploy em .devkit/config.json"); return 1; }
        try
        {
            var exec = ExecutorDeDeploy.Preparar(c, cfg, ambiente);
            exec.AoLinha += l => Console.WriteLine(l.Formatar());
            var r = exec.Executar().GetAwaiter().GetResult();
            return r.Desfecho is DesfechoDeploy.Sucesso or DesfechoDeploy.Avisos ? 0 : 1;
        }
        catch (Exception ex) { Console.Error.WriteLine(ex.Message); return 1; }
    }
}
