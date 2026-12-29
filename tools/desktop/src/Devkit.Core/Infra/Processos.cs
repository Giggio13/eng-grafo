using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

namespace Devkit.Core.Infra;

public sealed record ResultadoProcesso(int Codigo, bool Cancelado, bool EstourouTempo, long DuracaoMs, IReadOnlyList<string> Saida)
{
    public bool Ok => Codigo == 0 && !Cancelado && !EstourouTempo;
    public IEnumerable<string> Final(int linhas) => Saida.Skip(Math.Max(0, Saida.Count - linhas));
}

/// <summary>Execução de processos filhos: linha a linha, com tempo limite, cancelamento e kill da árvore.</summary>
public static class Processos
{
    public static bool Windows => RuntimeInformation.IsOSPlatform(OSPlatform.Windows);

    /// <summary>
    /// PATH com as pastas comuns de ferramentas: apps abertos pelo Finder herdam um PATH mínimo
    /// e não achariam node, claude ou git instalados pelo Homebrew/npm.
    /// </summary>
    public static string PathEstendido()
    {
        var atual = Environment.GetEnvironmentVariable("PATH") ?? "";
        if (Windows) return atual;
        var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        string[] extras =
        [
            "/usr/local/bin", "/opt/homebrew/bin", "/usr/bin", "/bin", "/usr/sbin", "/sbin",
            Path.Combine(home, ".local/bin"), Path.Combine(home, ".npm-global/bin"),
            Path.Combine(home, ".claude/local"), Path.Combine(home, ".dotnet"), "/usr/local/share/dotnet",
        ];
        var partes = atual.Split(':', StringSplitOptions.RemoveEmptyEntries).ToList();
        foreach (var e in extras)
            if (!partes.Contains(e)) partes.Add(e);
        return string.Join(':', partes);
    }

    /// <summary>Caminho completo de um executável no PATH (estendido), ou null.</summary>
    public static string? Encontrar(string nome)
    {
        if (Path.IsPathRooted(nome)) return File.Exists(nome) ? nome : null;
        var sep = Windows ? ';' : ':';
        string[] exts = Windows ? [".exe", ".cmd", ".bat", ""] : [""];
        foreach (var pasta in PathEstendido().Split(sep, StringSplitOptions.RemoveEmptyEntries))
            foreach (var ext in exts)
            {
                var c = Path.Combine(pasta, nome + ext);
                if (File.Exists(c)) return c;
            }
        return null;
    }

    /// <summary>Comando de shell: <c>/bin/sh -c</c> no Unix, <c>cmd /c</c> no Windows.</summary>
    public static (string arquivo, string[] args) Shell(string comando) =>
        Windows ? ("cmd.exe", ["/c", comando]) : ("/bin/sh", ["-c", comando]);

    public static ProcessStartInfo Info(string arquivo, IEnumerable<string> args, string pasta, IDictionary<string, string>? env = null)
    {
        var info = new ProcessStartInfo(arquivo)
        {
            WorkingDirectory = pasta,
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            RedirectStandardInput = true,
            CreateNoWindow = true,
            StandardOutputEncoding = Encoding.UTF8,
            StandardErrorEncoding = Encoding.UTF8,
        };
        foreach (var a in args) info.ArgumentList.Add(a);
        info.Environment["PATH"] = PathEstendido();
        if (env is not null)
            foreach (var (k, v) in env) info.Environment[k] = v;
        return info;
    }

    /// <summary>
    /// Roda um processo e entrega cada linha (stdout e stderr) a <paramref name="aoLer"/>.
    /// Guarda as últimas <paramref name="guardar"/> linhas no resultado.
    /// </summary>
    public static async Task<ResultadoProcesso> Rodar(
        string arquivo,
        IEnumerable<string> args,
        string pasta,
        Action<string, bool>? aoLer = null,
        TimeSpan? limite = null,
        CancellationToken cancelar = default,
        IDictionary<string, string>? env = null,
        int guardar = 400,
        Action<Process>? aoIniciar = null)
    {
        var inicio = Stopwatch.StartNew();
        var saida = new List<string>();
        var trava = new object();
        using var p = new Process { StartInfo = Info(arquivo, args, pasta, env), EnableRaisingEvents = true };
        void Linha(string? l, bool erro)
        {
            if (l is null) return;
            lock (trava)
            {
                saida.Add(l);
                if (saida.Count > guardar) saida.RemoveRange(0, saida.Count - guardar);
            }
            try { aoLer?.Invoke(l, erro); } catch { /* quem lê não derruba o processo */ }
        }
        p.OutputDataReceived += (_, e) => Linha(e.Data, false);
        p.ErrorDataReceived += (_, e) => Linha(e.Data, true);
        try
        {
            p.Start();
        }
        catch (Exception ex)
        {
            Linha($"não consegui iniciar {arquivo}: {ex.Message}", true);
            return new ResultadoProcesso(127, false, false, inicio.ElapsedMilliseconds, saida);
        }
        try { p.StandardInput.Close(); } catch { }
        aoIniciar?.Invoke(p);
        p.BeginOutputReadLine();
        p.BeginErrorReadLine();

        using var tempo = limite is { } l && l > TimeSpan.Zero ? new CancellationTokenSource(l) : new CancellationTokenSource();
        using var ambos = CancellationTokenSource.CreateLinkedTokenSource(cancelar, tempo.Token);
        var cancelado = false;
        var estourou = false;
        try
        {
            await p.WaitForExitAsync(ambos.Token).ConfigureAwait(false);
        }
        catch (OperationCanceledException)
        {
            cancelado = cancelar.IsCancellationRequested;
            estourou = !cancelado;
            Matar(p);
            try { await p.WaitForExitAsync(CancellationToken.None).WaitAsync(TimeSpan.FromSeconds(10)).ConfigureAwait(false); } catch { }
        }
        // garante que as últimas linhas chegaram
        try { p.WaitForExit(2000); } catch { }
        int codigo;
        try { codigo = p.HasExited ? p.ExitCode : -1; } catch { codigo = -1; }
        List<string> copia;
        lock (trava) copia = [.. saida];
        return new ResultadoProcesso(codigo, cancelado, estourou, inicio.ElapsedMilliseconds, copia);
    }

    public static Task<ResultadoProcesso> RodarShell(
        string comando, string pasta, Action<string, bool>? aoLer = null, TimeSpan? limite = null,
        CancellationToken cancelar = default, IDictionary<string, string>? env = null, int guardar = 400)
    {
        var (arq, args) = Shell(comando);
        return Rodar(arq, args, pasta, aoLer, limite, cancelar, env, guardar);
    }

    /// <summary>Roda e devolve o stdout inteiro (para comandos curtos como git).</summary>
    public static (int codigo, string saida, string erro) Capturar(string arquivo, IEnumerable<string> args, string pasta, int timeoutMs = 30_000)
    {
        try
        {
            using var p = new Process { StartInfo = Info(arquivo, args, pasta) };
            p.Start();
            try { p.StandardInput.Close(); } catch { }
            var so = p.StandardOutput.ReadToEndAsync();
            var se = p.StandardError.ReadToEndAsync();
            if (!p.WaitForExit(timeoutMs)) { Matar(p); return (-1, "", "tempo esgotado"); }
            p.WaitForExit();
            return (p.ExitCode, so.Result, se.Result);
        }
        catch (Exception ex)
        {
            return (127, "", ex.Message);
        }
    }

    /// <summary>Mata o processo e toda a árvore de filhos.</summary>
    public static void Matar(Process p)
    {
        try { if (!p.HasExited) p.Kill(entireProcessTree: true); } catch { }
    }

    /// <summary>Confere se um pid está vivo.</summary>
    public static bool Vivo(int pid)
    {
        if (pid <= 0) return false;
        if (!Windows)
        {
            try { return kill(pid, 0) == 0 || Marshal.GetLastPInvokeError() == 1; /* EPERM: existe */ }
            catch { }
        }
        try
        {
            using var p = Process.GetProcessById(pid);
            return !p.HasExited;
        }
        catch { return false; }
    }

    /// <summary>Mata um pid e seus filhos (parar o vigia quando ele não responde).</summary>
    public static void MatarPid(int pid)
    {
        try
        {
            using var p = Process.GetProcessById(pid);
            p.Kill(entireProcessTree: true);
        }
        catch { }
    }

    [DllImport("libc", SetLastError = true)]
    private static extern int kill(int pid, int sig);
}
