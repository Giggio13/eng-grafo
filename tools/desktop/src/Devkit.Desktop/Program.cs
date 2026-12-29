using System.Runtime.InteropServices;
using Avalonia;
using Avalonia.Media;
using Devkit.Core.Infra;
using Devkit.Core.Motor;

namespace Devkit.Desktop;

public static class Program
{
    /// <summary>
    /// <c>Devkit.Desktop [--raiz &lt;pasta&gt;]</c> abre a janela;
    /// <c>--vigia &lt;nome&gt; --raiz &lt;pasta&gt;</c> executa um loop sem janela (o processo destacado);
    /// <c>--captura &lt;pasta&gt; --raiz &lt;pasta&gt;</c> renderiza as telas em PNG (Avalonia.Headless).
    /// </summary>
    [STAThread]
    public static int Main(string[] args)
    {
        string? Valor(string nome)
        {
            var i = Array.IndexOf(args, nome);
            return i >= 0 && i + 1 < args.Length ? args[i + 1] : null;
        }
        var raiz = Valor("--raiz");
        if (Valor("--vigia") is { } loop)
            return RodarVigia(loop, raiz ?? Directory.GetCurrentDirectory());
        if (Valor("--planejar") is { } novo)
            return Comandos.Planejar(raiz ?? ".", novo, Valor("--objetivo") ?? "", Valor("--modelo") ?? "");
        if (Valor("--de-specs") is { } deSpecs)
            return Comandos.DeSpecs(raiz ?? ".", deSpecs, Valor("--pasta") ?? "", Valor("--titulo") ?? "");
        if (Valor("--aprovar") is { } aprovar)
            return Comandos.Aprovar(raiz ?? ".", aprovar);
        if (Valor("--deploy") is { } ambiente)
            return Comandos.Deploy(raiz ?? ".", ambiente);
        App.RaizInicial = EscolherRaiz(raiz);
        if (Valor("--captura") is { } pasta)
            return Captura.Executar(pasta, App.RaizInicial, Valor("--loop"), args.Contains("--claro"));
        try
        {
            BuildAvaloniaApp().StartWithClassicDesktopLifetime(args);
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("RenderTimer"))
        {
            // macOS sem tela ativa (sessão bloqueada, monitores dormindo): o CVDisplayLink não inicia
            Console.Error.WriteLine("devkit: não há tela ativa para abrir a janela (sessão bloqueada ou monitores desligados). " +
                "Desbloqueie a sessão e abra de novo. Os loops em andamento continuam no vigia.");
            return 1;
        }
        return 0;
    }

    /// <summary>--raiz; senão a pasta atual se estiver num repositório git; senão o último projeto aberto.</summary>
    static string EscolherRaiz(string? raiz)
    {
        if (raiz is not null) return Caminhos.DescobrirRaiz(raiz);
        var atual = Caminhos.DescobrirRaiz(Directory.GetCurrentDirectory());
        if (Directory.Exists(Path.Combine(atual, ".git")) || File.Exists(Path.Combine(atual, ".git")) || Directory.Exists(Path.Combine(atual, ".devkit")))
            return atual;
        return Configuracoes.Atual.UltimoProjetoValido() is { } ultimo ? Caminhos.DescobrirRaiz(ultimo) : atual;
    }

    public static AppBuilder BuildAvaloniaApp() =>
        AppBuilder.Configure<App>()
            .UsePlatformDetect()
            .WithInterFont()
            .With(new FontManagerOptions { DefaultFamilyName = "fonts:Inter#Inter" })
            .LogToTrace();

    /// <summary>O vigia: sem Avalonia, executa o loop e sai com o código do desfecho.</summary>
    static int RodarVigia(string nome, string raiz)
    {
        raiz = Caminhos.DescobrirRaiz(raiz);
        Directory.SetCurrentDirectory(raiz);
        using var vigia = new Vigia(raiz, nome);
        vigia.AoEvento = e => Console.WriteLine($"{Formatos.Hora(e.Em)} {e.Nivel.ToUpperInvariant(),-7} {e.Texto}");
        using var termo = PosixSignalRegistration.Create(PosixSignal.SIGTERM, c => { c.Cancel = true; vigia.Parar("o processo do vigia recebeu SIGTERM"); });
        using var interrupcao = PosixSignalRegistration.Create(PosixSignal.SIGINT, c => { c.Cancel = true; vigia.Parar("o processo do vigia recebeu SIGINT"); });
        using var hup = OperatingSystem.IsWindows() ? null : PosixSignalRegistration.Create(PosixSignal.SIGHUP, c => c.Cancel = true);
        return vigia.Executar().GetAwaiter().GetResult();
    }
}
