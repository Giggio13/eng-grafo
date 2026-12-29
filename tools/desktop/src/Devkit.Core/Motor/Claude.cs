using System.Diagnostics;
using System.Text.Json;
using System.Text.RegularExpressions;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Core.Motor;

public sealed class OpcoesSessao
{
    public required string Rotulo { get; init; }
    public required string Tarefa { get; init; }
    public required string Prompt { get; init; }
    public required string Raiz { get; init; }
    public required string PastaSessoes { get; init; }
    public string Sistema { get; init; } = "";
    public string Modelo { get; init; } = "";
    public string? Esquema { get; init; }
    public TimeSpan Limite { get; init; } = TimeSpan.FromMinutes(60);
    public TimeSpan Ociosa { get; init; } = TimeSpan.FromMinutes(10);
    public Action<Atividade>? AoAtividade { get; init; }
    public Action<string>? AoLog { get; init; }
    public Action<string?>? AoEspera { get; init; }
    public Action<int>? AoTentativa { get; init; }
    public Action<int>? AoTurno { get; init; }
    public Action<SessaoResumo>? AoTerminarTentativa { get; init; }
}

public sealed class FimDaSessao
{
    public bool Ok { get; init; }
    public bool Cancelada { get; init; }
    public string? Erro { get; init; }
    public double Custo { get; init; }
    public int Turnos { get; init; }
    public string Resultado { get; init; } = "";
    public JsonElement? Estruturada { get; init; }
    public string Arquivo { get; init; } = "";
}

/// <summary>
/// Sessões do Claude Code sem interação (<c>claude -p --output-format stream-json</c>), sempre novas,
/// com novas tentativas e vigia de ociosidade.
/// </summary>
public static partial class Claude
{
    /// <summary>Esperas entre tentativas (30 s e 2 min); os testes encurtam.</summary>
    public static TimeSpan[] EsperasDeNovaTentativa { get; set; } = Esperas();
    public static TimeSpan EsperaDeLimite { get; set; } =
        int.TryParse(Environment.GetEnvironmentVariable("DEVKIT_ESPERA_MS"), out var ms) ? TimeSpan.FromMilliseconds(ms) : TimeSpan.FromMinutes(10);

    /// <summary><c>DEVKIT_ESPERA_MS</c> (só para testes e demonstrações) encurta as esperas entre tentativas.</summary>
    static TimeSpan[] Esperas() =>
        int.TryParse(Environment.GetEnvironmentVariable("DEVKIT_ESPERA_MS"), out var ms)
            ? [TimeSpan.FromMilliseconds(ms), TimeSpan.FromMilliseconds(ms)]
            : [TimeSpan.FromSeconds(30), TimeSpan.FromMinutes(2)];

    public static readonly string[] FerramentasProibidas =
    [
        "Bash(git commit:*)", "Bash(git push:*)", "Bash(git reset:*)", "Bash(git checkout:*)",
        "Bash(git stash:*)", "Bash(git clean:*)", "Bash(npm install:*)",
    ];

    /// <summary>Executável do Claude: <c>DEVKIT_CLAUDE</c> (padrão <c>claude</c>); .js/.mjs roda com node.</summary>
    public static (string arquivo, List<string> prefixo) Executavel()
    {
        var c = Environment.GetEnvironmentVariable("DEVKIT_CLAUDE");
        if (string.IsNullOrWhiteSpace(c)) c = "claude";
        if (c.EndsWith(".js", StringComparison.OrdinalIgnoreCase) || c.EndsWith(".mjs", StringComparison.OrdinalIgnoreCase))
            return (Processos.Encontrar("node") ?? "node", [c]);
        return (Processos.Encontrar(c) ?? c, []);
    }

    public static List<string> Argumentos(OpcoesSessao o)
    {
        var args = new List<string>
        {
            "-p", o.Prompt,
            "--output-format", "stream-json", "--verbose",
            "--append-system-prompt", o.Sistema,
            "--dangerously-skip-permissions",
            "--disallowedTools",
        };
        args.AddRange(FerramentasProibidas);
        if (!string.IsNullOrWhiteSpace(o.Modelo)) args.AddRange(["--model", o.Modelo]);
        if (!string.IsNullOrWhiteSpace(o.Esquema)) args.AddRange(["--json-schema", o.Esquema.Trim()]);
        return args;
    }

    // ─── leitura do stream-json ─────────────────────────────────────────────

    public sealed class EventoLido
    {
        public List<Atividade> Atividades { get; } = [];
        public List<string> Abertas { get; } = [];
        public List<string> Fechadas { get; } = [];
        public bool Turno { get; set; }
        public JsonElement? Resultado { get; set; }
    }

    public static EventoLido LerLinha(string linha, string raiz)
    {
        var lido = new EventoLido();
        if (string.IsNullOrWhiteSpace(linha) || linha[0] != '{') return lido;
        JsonDocument doc;
        try { doc = JsonDocument.Parse(linha); } catch (JsonException) { return lido; }
        using (doc)
        {
            var e = doc.RootElement;
            if (e.ValueKind != JsonValueKind.Object) return lido;
            var tipo = Texto(e, "type");
            if (tipo == "result") { lido.Resultado = e.Clone(); return lido; }
            if (!e.TryGetProperty("message", out var msg) || msg.ValueKind != JsonValueKind.Object ||
                !msg.TryGetProperty("content", out var conteudo) || conteudo.ValueKind != JsonValueKind.Array)
                return lido;
            var prefixo = raiz.TrimEnd('/', '\\') + Path.DirectorySeparatorChar;
            string Curto(string? t, int max) => Formatos.UmaLinha((t ?? "").Replace(prefixo, ""), max);
            foreach (var c in conteudo.EnumerateArray())
            {
                if (c.ValueKind != JsonValueKind.Object) continue;
                var ct = Texto(c, "type");
                if (tipo == "user" && ct == "tool_result" && Texto(c, "tool_use_id") is { } fechada)
                    lido.Fechadas.Add(fechada);
                if (tipo != "assistant") continue;
                if (ct == "tool_use")
                {
                    lido.Turno = true;
                    if (Texto(c, "id") is { } id) lido.Abertas.Add(id);
                    var nome = Texto(c, "name") ?? "";
                    if (nome is "StructuredOutput" or "TodoWrite") continue;
                    string? alvo = null;
                    if (c.TryGetProperty("input", out var input) && input.ValueKind == JsonValueKind.Object)
                        alvo = Texto(input, "command") ?? Texto(input, "file_path") ?? Texto(input, "pattern")
                            ?? Texto(input, "path") ?? Texto(input, "description");
                    lido.Atividades.Add(new Atividade
                    {
                        Em = Formatos.AgoraMs(), Tipo = "ferramenta", Ferramenta = nome, Texto = Curto(alvo, 160),
                    });
                }
                else if (ct == "text" && Texto(c, "text") is { } texto && !string.IsNullOrWhiteSpace(texto))
                {
                    lido.Turno = true;
                    lido.Atividades.Add(new Atividade { Em = Formatos.AgoraMs(), Tipo = "texto", Texto = Curto(texto, 400) });
                }
            }
        }
        return lido;
    }

    static string? Texto(JsonElement e, string nome) =>
        e.TryGetProperty(nome, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

    /// <summary><c>structured_output</c>, ou o último bloco <c>{...}</c> do texto de <c>result</c>.</summary>
    public static JsonElement? Estruturada(JsonElement resultado)
    {
        if (resultado.TryGetProperty("structured_output", out var so) && so.ValueKind == JsonValueKind.Object)
            return so.Clone();
        var texto = Texto(resultado, "result");
        return UltimoObjeto(texto);
    }

    public static JsonElement? UltimoObjeto(string? texto)
    {
        if (string.IsNullOrEmpty(texto)) return null;
        for (var fim = texto.LastIndexOf('}'); fim >= 0; fim = fim > 0 ? texto.LastIndexOf('}', fim - 1) : -1)
        {
            var nivel = 0;
            for (var i = fim; i >= 0; i--)
            {
                if (texto[i] == '}') nivel++;
                else if (texto[i] == '{' && --nivel == 0)
                {
                    try
                    {
                        using var d = JsonDocument.Parse(texto[i..(fim + 1)]);
                        if (d.RootElement.ValueKind == JsonValueKind.Object) return d.RootElement.Clone();
                    }
                    catch (JsonException) { }
                    break;
                }
            }
            if (fim == 0) break;
        }
        return null;
    }

    public static bool LimiteDeUso(string texto) => LimiteRegex().IsMatch(texto);

    [GeneratedRegex(@"rate.?limit|usage limit|overloaded|\b429\b|\b529\b", RegexOptions.IgnoreCase)]
    private static partial Regex LimiteRegex();

    // ─── a sessão ───────────────────────────────────────────────────────────

    public static async Task<FimDaSessao> Executar(OpcoesSessao o, CancellationToken cancelar)
    {
        Directory.CreateDirectory(o.PastaSessoes);
        var (exe, prefixo) = Executavel();
        var args = prefixo.Concat(Argumentos(o)).ToList();
        FimDaSessao ultimo = new() { Ok = false, Erro = "sessão não executada" };
        var total = EsperasDeNovaTentativa.Length + 1;
        for (var tentativa = 1; tentativa <= total; tentativa++)
        {
            o.AoTentativa?.Invoke(tentativa);
            var arquivo = Path.Combine(o.PastaSessoes, $"{DateTime.Now:HHmmss}-{o.Rotulo}.jsonl");
            o.AoLog?.Invoke($"claude -p ({o.Rotulo}){(tentativa > 1 ? $" · tentativa {tentativa}" : "")} → {Path.GetRelativePath(o.Raiz, arquivo)}");
            var inicio = Formatos.AgoraMs();
            JsonElement? resultado = null;
            var erros = new List<string>();
            var abertas = new HashSet<string>();
            var ultimoSinal = Stopwatch.StartNew();
            var turnos = 0;
            var ocioso = false;
            using var escritor = new StreamWriter(arquivo, append: false);
            var travaArquivo = new object();

            using var parar = CancellationTokenSource.CreateLinkedTokenSource(cancelar);
            using var vigiaOcioso = new Timer(_ =>
            {
                lock (abertas)
                {
                    if (abertas.Count == 0 && ultimoSinal.Elapsed >= o.Ociosa && !parar.IsCancellationRequested)
                    {
                        ocioso = true;
                        try { parar.Cancel(); } catch { }
                    }
                }
            }, null, TimeSpan.FromMilliseconds(Math.Min(30_000, Math.Max(50, o.Ociosa.TotalMilliseconds / 4))),
               TimeSpan.FromMilliseconds(Math.Min(30_000, Math.Max(50, o.Ociosa.TotalMilliseconds / 4))));

            var saida = await Processos.Rodar(exe, args, o.Raiz, (linha, erro) =>
            {
                lock (abertas) ultimoSinal.Restart();
                if (erro)
                {
                    if (erros.Count < 200) erros.Add(linha);
                    return;
                }
                lock (travaArquivo) escritor.WriteLine(linha);
                var ev = LerLinha(linha, o.Raiz);
                lock (abertas)
                {
                    foreach (var a in ev.Abertas) abertas.Add(a);
                    foreach (var f in ev.Fechadas) abertas.Remove(f);
                }
                if (ev.Turno) o.AoTurno?.Invoke(++turnos);
                foreach (var a in ev.Atividades) o.AoAtividade?.Invoke(a);
                if (ev.Resultado is { } r) resultado = r;
            }, o.Limite, parar.Token, guardar: 50);

            lock (travaArquivo) escritor.Flush();
            if (erros.Count > 0) File.WriteAllLines(arquivo + ".stderr", erros);

            var ehErro = resultado is { } res && res.TryGetProperty("is_error", out var ie) && ie.ValueKind == JsonValueKind.True;
            var custo = resultado is { } r1 && r1.TryGetProperty("total_cost_usd", out var tc) && tc.ValueKind == JsonValueKind.Number ? tc.GetDouble() : 0;
            var nTurnos = resultado is { } r2 && r2.TryGetProperty("num_turns", out var nt) && nt.ValueKind == JsonValueKind.Number ? nt.GetInt32() : turnos;
            var texto = resultado is { } r3 ? Texto(r3, "result") ?? "" : "";
            var cancelada = cancelar.IsCancellationRequested;
            var ok = resultado is not null && !ehErro && saida.Codigo == 0 && !saida.Cancelado && !saida.EstourouTempo && !ocioso;
            string? erro = ok ? null
                : cancelada ? "cancelada"
                : ocioso ? $"sessão ficou {Formatos.Duracao((long)o.Ociosa.TotalMilliseconds)} sem nenhum sinal do Claude e foi encerrada"
                : saida.EstourouTempo ? $"sessão passou de {(int)o.Limite.TotalMinutes} min e foi encerrada"
                : Formatos.UmaLinha(!string.IsNullOrWhiteSpace(texto) ? texto
                    : erros.Count > 0 ? string.Join(" ", erros.TakeLast(3))
                    : saida.Saida.Count > 0 && resultado is null ? string.Join(" ", saida.Saida.TakeLast(2))
                    : $"claude saiu com código {saida.Codigo}", 300);

            o.AoTerminarTentativa?.Invoke(new SessaoResumo
            {
                Rotulo = o.Rotulo, Passo = o.Tarefa, Tentativa = tentativa, Ok = ok, Custo = custo, Turnos = nTurnos,
                DuracaoMs = saida.DuracaoMs, Inicio = inicio, Fim = Formatos.AgoraMs(), Erro = erro ?? "",
            });
            ultimo = new FimDaSessao
            {
                Ok = ok, Cancelada = cancelada, Erro = erro, Custo = custo, Turnos = nTurnos, Resultado = texto,
                Estruturada = resultado is { } r4 ? Estruturada(r4) : null, Arquivo = arquivo,
            };
            if (ok || cancelada) return ultimo;
            if (tentativa == total) break;
            var limite = LimiteDeUso($"{texto}\n{string.Join("\n", erros)}");
            var espera = limite ? EsperaDeLimite : EsperasDeNovaTentativa[tentativa - 1];
            o.AoLog?.Invoke($"sessão {o.Rotulo} falhou: {erro}");
            o.AoEspera?.Invoke($"{(limite ? "aguardando limite de uso" : "sessão do Claude falhou")}; nova tentativa em {Formatos.Duracao((long)espera.TotalMilliseconds)}");
            try { await Task.Delay(espera, cancelar); }
            catch (OperationCanceledException) { o.AoEspera?.Invoke(null); return new FimDaSessao { Ok = false, Cancelada = true, Erro = "cancelada" }; }
            o.AoEspera?.Invoke(null);
        }
        return ultimo;
    }
}
