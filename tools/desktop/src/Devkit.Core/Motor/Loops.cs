using System.Diagnostics;
using System.Text;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Core.Motor;

/// <summary>Leitura, gravação e controle dos loops de um repositório.</summary>
public sealed class Loops(Caminhos caminhos)
{
    public Caminhos Caminhos { get; } = caminhos;

    public IEnumerable<string> Nomes() =>
        Directory.Exists(Caminhos.Loops)
            ? Directory.GetDirectories(Caminhos.Loops)
                .Where(d => File.Exists(Path.Combine(d, "loop.json")))
                .Select(Path.GetFileName)
                .OfType<string>()
                .Order(StringComparer.Ordinal)
            : [];

    public Loop? Ler(string nome) => Json.Ler<Loop>(Caminhos.Loop(nome).LoopJson);

    public List<Loop> Todos() => Nomes().Select(Ler).OfType<Loop>().ToList();

    public static readonly object TravaGravacao = new();

    /// <summary>Grava o loop.json (atômico) e exporta o plano.md.</summary>
    public void Gravar(Loop loop)
    {
        var c = Caminhos.Loop(loop.Nome);
        lock (TravaGravacao)
        {
            Json.Gravar(c.LoopJson, loop);
            try { Json.GravarTextoAtomico(c.PlanoMd, PlanoMd(loop)); } catch { }
        }
    }

    public Agora? Agora(string nome) => Json.Ler<Agora>(Caminhos.Loop(nome).AgoraJson);

    public int? PidDoVigia(string nome)
    {
        var arquivo = Caminhos.Loop(nome).VigiaPid;
        try
        {
            if (!File.Exists(arquivo)) return null;
            var texto = File.ReadAllText(arquivo).Trim();
            var digitos = new string(texto.SkipWhile(c => !char.IsDigit(c)).TakeWhile(char.IsDigit).ToArray());
            return int.TryParse(digitos, out var pid) ? pid : null;
        }
        catch { return null; }
    }

    public bool VigiaVivo(string nome) => PidDoVigia(nome) is { } pid && Processos.Vivo(pid);

    /// <summary>
    /// Status para mostrar: <c>executando</c> com o vigia morto aparece como <c>interrompido</c> (sem gravar).
    /// </summary>
    public string StatusExibido(Loop loop) =>
        loop.Status == StatusLoop.Executando && !VigiaVivo(loop.Nome) ? StatusLoop.Interrompido : loop.Status;

    // ─── controle ───────────────────────────────────────────────────────────

    public Controle? LerControle(string nome) => Json.Ler<Controle>(Caminhos.Loop(nome).ControleJson);

    public void PedirPausa(string nome, bool pausar)
    {
        var atual = LerControle(nome) ?? new Controle();
        atual.Pausar = pausar;
        atual.Em = Formatos.AgoraMs();
        Json.Gravar(Caminhos.Loop(nome).ControleJson, atual);
    }

    public void PedirParada(string nome)
    {
        var atual = LerControle(nome) ?? new Controle();
        atual.Parar = true;
        atual.Em = Formatos.AgoraMs();
        Json.Gravar(Caminhos.Loop(nome).ControleJson, atual);
    }

    /// <summary>Rascunho aprovado vira pendente.</summary>
    public void Aprovar(string nome)
    {
        var loop = Ler(nome) ?? throw new InvalidOperationException($"loop {nome} não encontrado");
        if (loop.Status != StatusLoop.Rascunho) return;
        loop.Status = StatusLoop.Pendente;
        Gravar(loop);
    }

    public void Descartar(string nome)
    {
        var pasta = Caminhos.Loop(nome).Pasta;
        if (VigiaVivo(nome)) throw new InvalidOperationException("o loop está executando; pare antes de descartar");
        if (Directory.Exists(pasta)) Directory.Delete(pasta, recursive: true);
    }

    /// <summary>Últimas linhas do eventos.jsonl a partir de uma posição (leitura incremental).</summary>
    public (List<Evento> eventos, long posicao) LerEventos(string nome, long desde)
    {
        var arquivo = Caminhos.Loop(nome).EventosJsonl;
        var lista = new List<Evento>();
        if (!File.Exists(arquivo)) return (lista, 0);
        try
        {
            using var fs = new FileStream(arquivo, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            if (desde > fs.Length) desde = 0;
            fs.Seek(desde, SeekOrigin.Begin);
            using var r = new StreamReader(fs, Encoding.UTF8);
            var resto = r.ReadToEnd();
            var ultimaQuebra = resto.LastIndexOf('\n');
            if (ultimaQuebra < 0) return (lista, desde);
            foreach (var linha in resto[..ultimaQuebra].Split('\n'))
                if (Json.Desserializar<Evento>(linha) is { } ev) lista.Add(ev);
            return (lista, desde + Encoding.UTF8.GetByteCount(resto[..(ultimaQuebra + 1)]));
        }
        catch (IOException) { return (lista, desde); }
    }

    // ─── o vigia ────────────────────────────────────────────────────────────

    /// <summary>
    /// Inicia o vigia destacado (<c>Devkit.Desktop --vigia &lt;nome&gt; --raiz &lt;raiz&gt;</c>):
    /// fechar a interface não para o loop.
    /// </summary>
    public void IniciarVigia(string nome, string? executavel = null, IEnumerable<string>? prefixo = null)
    {
        if (VigiaVivo(nome)) throw new InvalidOperationException("o vigia deste loop já está rodando");
        var c = Caminhos.Loop(nome);
        Directory.CreateDirectory(c.Execucao);
        var (exe, pre) = executavel is not null ? (executavel, prefixo?.ToList() ?? []) : ComandoDoVigia();
        var args = new List<string>(pre) { "--vigia", nome, "--raiz", Caminhos.Raiz };
        if (Processos.Windows)
        {
            var info = new ProcessStartInfo(exe) { UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = Caminhos.Raiz };
            foreach (var a in args) info.ArgumentList.Add(a);
            info.Environment["PATH"] = Processos.PathEstendido();
            Process.Start(info);
            return;
        }
        static string Aspas(string s) => "'" + s.Replace("'", "'\\''") + "'";
        var linha = $"nohup {Aspas(exe)} {string.Join(' ', args.Select(Aspas))} >> {Aspas(c.VigiaLog)} 2>&1 < /dev/null &";
        var sh = new ProcessStartInfo("/bin/sh") { UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = Caminhos.Raiz };
        sh.ArgumentList.Add("-c");
        sh.ArgumentList.Add(linha);
        sh.Environment["PATH"] = Processos.PathEstendido();
        using var p = Process.Start(sh);
        p?.WaitForExit(5000);
    }

    /// <summary>O próprio executável; com <c>dotnet Devkit.Desktop.dll</c>, inclui a dll.</summary>
    public static (string exe, List<string> prefixo) ComandoDoVigia()
    {
        var exe = Environment.ProcessPath ?? "Devkit.Desktop";
        var nome = Path.GetFileNameWithoutExtension(exe);
        if (nome.Equals("dotnet", StringComparison.OrdinalIgnoreCase))
        {
            var dll = Path.Combine(AppContext.BaseDirectory, "Devkit.Desktop.dll");
            return (exe, [dll]);
        }
        if (!nome.StartsWith("Devkit.Desktop", StringComparison.OrdinalIgnoreCase))
        {
            // chamado de outro host (testes): usa o executável do desktop ao lado, se houver
            var ao = Path.Combine(AppContext.BaseDirectory, Processos.Windows ? "Devkit.Desktop.exe" : "Devkit.Desktop");
            if (File.Exists(ao)) return (ao, []);
        }
        return (exe, []);
    }

    // ─── plano.md ───────────────────────────────────────────────────────────

    public static string PlanoMd(Loop loop)
    {
        var sb = new StringBuilder();
        sb.AppendLine($"# {loop.Titulo}");
        sb.AppendLine();
        sb.AppendLine($"> Exportado do `loop.json` pelo devkit (só leitura). Loop `{loop.Nome}` · status `{loop.Status}` · {loop.Entregues} de {loop.TotalEtapas} etapas entregues.");
        sb.AppendLine();
        if (!string.IsNullOrWhiteSpace(loop.Objetivo))
        {
            sb.AppendLine("## Objetivo");
            sb.AppendLine();
            sb.AppendLine(loop.Objetivo.Trim());
            sb.AppendLine();
        }
        sb.AppendLine("## Configuração");
        sb.AppendLine();
        sb.AppendLine($"- Escopo: {(loop.Config.Escopo.Count == 0 ? "repositório inteiro" : string.Join(", ", loop.Config.Escopo.Select(e => $"`{e}`")))}");
        sb.AppendLine($"- Prefixo dos commits: `{loop.Config.PrefixoCommit}`");
        foreach (var v in loop.Config.Verificacoes)
            sb.AppendLine($"- Verificação {v.Rotulo}: `{v.Comando}` (em `{v.Pasta}`)");
        sb.AppendLine();
        foreach (var f in loop.Fases)
        {
            sb.AppendLine($"## {f.Nome}");
            sb.AppendLine();
            foreach (var e in f.Etapas)
            {
                var marca = e.Status == StatusEtapa.Entregue ? "x" : " ";
                var extra = e.Status == StatusEtapa.Entregue && !string.IsNullOrEmpty(e.Commit) ? $" · `{e.Commit}`" : "";
                sb.AppendLine($"- [{marca}] {e.Numero}. **{e.Titulo}** (`{e.Spec}`){extra}");
                if (!string.IsNullOrWhiteSpace(e.Descricao))
                    sb.AppendLine($"  {Formatos.UmaLinha(e.Descricao, 600)}");
            }
            sb.AppendLine();
        }
        if (!string.IsNullOrWhiteSpace(loop.Config.Regras))
        {
            sb.AppendLine("## Regras");
            sb.AppendLine();
            sb.AppendLine(loop.Config.Regras.Trim());
            sb.AppendLine();
        }
        if (!string.IsNullOrWhiteSpace(loop.Config.ForaDoEscopo))
        {
            sb.AppendLine("## Fora do escopo");
            sb.AppendLine();
            sb.AppendLine(loop.Config.ForaDoEscopo.Trim());
        }
        return sb.ToString();
    }
}
