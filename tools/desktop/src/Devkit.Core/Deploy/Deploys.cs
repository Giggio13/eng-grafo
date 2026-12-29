using System.Diagnostics;
using System.Text;
using System.Text.RegularExpressions;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Core.Deploy;

/// <summary>Uma linha do log de deploy: <c>HH:mm:ss\tNIVEL\ttexto</c>.</summary>
public sealed record LinhaDeLog(long Em, string Nivel, string Texto, string? Etapa = null)
{
    public string Formatar() => $"{Formatos.Hora(Em)}\t{Nivel.ToUpperInvariant()}\t{(Etapa is null ? "" : Etapa + " · ")}{Texto}";

    public static LinhaDeLog Ler(string linha)
    {
        var p = linha.Split('\t', 3);
        if (p.Length == 3 && p[0].Length == 8 && p[0][2] == ':')
        {
            var hoje = DateTime.Today;
            var em = TimeSpan.TryParse(p[0], out var t) ? new DateTimeOffset(hoje + t).ToUnixTimeMilliseconds() : 0;
            return new LinhaDeLog(em, p[1].ToLowerInvariant().Replace("saída", "saida"), p[2]);
        }
        return new LinhaDeLog(0, NivelEvento.Saida, linha);
    }
}

/// <summary>Executa um deploy (marcos em sequência; etapas em sequência ou em paralelo) e grava o registro.</summary>
public sealed partial class ExecutorDeDeploy
{
    readonly Caminhos _c;
    readonly object _trava = new();
    readonly StreamWriter _log;
    long _ultimaGravacao;
    public RegistroDeploy Registro { get; }
    public string ArquivoJson { get; }
    public string ArquivoLog { get; }
    public event Action? Mudou;
    public event Action<LinhaDeLog>? AoLinha;
    readonly Dictionary<EtapaDeploy, CancellationTokenSource> _emAndamento = [];

    ExecutorDeDeploy(Caminhos c, RegistroDeploy r)
    {
        _c = c;
        Registro = r;
        Directory.CreateDirectory(c.Deploys);
        ArquivoJson = Path.Combine(c.Deploys, r.Id + ".json");
        ArquivoLog = Path.Combine(c.Deploys, r.Id + ".log");
        _log = new StreamWriter(ArquivoLog, append: false, new UTF8Encoding(false)) { AutoFlush = true };
    }

    public static ExecutorDeDeploy Preparar(Caminhos c, ConfigDeploy config, string ambienteId, string? quem = null)
    {
        var amb = config.Ambientes.FirstOrDefault(a => a.Id == ambienteId)
            ?? throw new InvalidOperationException($"ambiente {ambienteId} não existe no config.json");
        c.Garantir();
        var git = new Git(c.Raiz);
        var temGit = git.EhRepositorio;
        var branch = temGit ? git.Branch : "";
        if (!string.IsNullOrEmpty(amb.ExigeBranch) && branch != amb.ExigeBranch)
            throw new InvalidOperationException($"{amb.Nome} só aceita deploy da branch {amb.ExigeBranch} (atual: {branch})");
        var agora = DateTimeOffset.Now;
        var id = $"{agora:yyyyMMdd-HHmmss}-{amb.Id}";
        var r = new RegistroDeploy
        {
            Id = id,
            Ambiente = amb.Id,
            NomeAmbiente = string.IsNullOrEmpty(amb.Nome) ? amb.Id : amb.Nome,
            Inicio = Formatos.Iso(agora),
            Branch = branch,
            Commit = temGit ? git.HeadCurto : "",
            Quem = quem ?? (temGit ? git.Usuario : Environment.UserName),
            Log = $".devkit/deploys/{id}.log",
            Marcos = config.Marcos.Select(m => new MarcoDeploy
            {
                Id = m.Id, Nome = m.Nome, Paralelo = m.Paralelo,
                Etapas = m.Etapas.Select(e => new EtapaDeploy
                {
                    Id = e.Id, Nome = string.IsNullOrEmpty(e.Nome) ? e.Id : e.Nome,
                    Comando = e.Comando.Replace("{ambiente}", amb.Id), Opcional = e.Opcional,
                }).ToList(),
            }).ToList(),
        };
        return new ExecutorDeDeploy(c, r);
    }

    void Log(string nivel, string texto, string? etapa = null)
    {
        var l = new LinhaDeLog(Formatos.AgoraMs(), nivel, texto, etapa);
        lock (_trava) _log.WriteLine(l.Formatar());
        AoLinha?.Invoke(l);
    }

    void Gravar(bool forcar = false)
    {
        string texto;
        lock (_trava)
        {
            if (!forcar && Formatos.AgoraMs() - _ultimaGravacao < 250) { Mudou?.Invoke(); return; }
            _ultimaGravacao = Formatos.AgoraMs();
            texto = Json.Serializar(Registro) + "\n";
        }
        try { Json.GravarTextoAtomico(ArquivoJson, texto); } catch { }
        Mudou?.Invoke();
    }

    public async Task<RegistroDeploy> Executar(CancellationToken cancelar = default)
    {
        var total = Registro.TodasEtapas.Count();
        Log(NivelEvento.Info, $"deploy {Registro.Id} em {Registro.NomeAmbiente} · branch {Registro.Branch} · {Registro.Commit} · {total} etapas · por {Registro.Quem}");
        Gravar(true);
        var falhou = false;
        foreach (var marco in Registro.Marcos)
        {
            if (falhou || cancelar.IsCancellationRequested)
            {
                foreach (var e in marco.Etapas.Where(e => e.Situacao == Situacao.Pendente)) e.Situacao = Situacao.Pulado;
                continue;
            }
            Log(NivelEvento.Passo, $"▸ {marco.Nome}{(marco.Paralelo ? " (em paralelo)" : "")}");
            if (marco.Paralelo)
            {
                var tarefas = marco.Etapas.Select(e => RodarEtapa(marco, e, cancelar)).ToList();
                var resultados = await Task.WhenAll(tarefas);
                falhou = resultados.Any(ok => !ok);
            }
            else
            {
                foreach (var e in marco.Etapas)
                {
                    if (falhou || cancelar.IsCancellationRequested) { e.Situacao = Situacao.Pulado; continue; }
                    if (!await RodarEtapa(marco, e, cancelar)) falhou = true;
                }
            }
            Gravar(true);
        }
        Registro.Fim = Formatos.Iso();
        var falha = Registro.Marcos.SelectMany(m => m.Etapas.Select(e => (m, e))).FirstOrDefault(x => x.e.Situacao == Situacao.Falhou && !x.e.Opcional);
        if (cancelar.IsCancellationRequested && falha.e is null)
        {
            Registro.Desfecho = DesfechoDeploy.Falha;
            Registro.Mensagem = "deploy cancelado por uma pessoa";
        }
        else if (falha.e is not null)
        {
            Registro.Desfecho = DesfechoDeploy.Falha;
            Registro.Mensagem = $"{falha.m.Nome} › {falha.e.Nome} falhou{(string.IsNullOrEmpty(falha.e.Detalhe) ? "" : $" ({falha.e.Detalhe})")}";
            var puladas = Registro.TodasEtapas.Count(e => e.Situacao == Situacao.Pulado);
            if (puladas > 0) Log(NivelEvento.Info, $"{puladas} etapa(s) seguintes puladas");
        }
        else if (Registro.Avisos.Count > 0 || Registro.TodasEtapas.Any(e => e.Situacao == Situacao.Aviso))
        {
            Registro.Desfecho = DesfechoDeploy.Avisos;
            Registro.Mensagem = $"publicado em {Registro.NomeAmbiente} com {Math.Max(Registro.Avisos.Count, 1)} aviso(s)";
        }
        else
        {
            Registro.Desfecho = DesfechoDeploy.Sucesso;
            Registro.Mensagem = $"publicado em {Registro.NomeAmbiente}";
        }
        Log(Registro.Desfecho switch { DesfechoDeploy.Sucesso => NivelEvento.Ok, DesfechoDeploy.Avisos => NivelEvento.Aviso, _ => NivelEvento.Erro },
            $"{DesfechoDeploy.Rotulo(Registro.Desfecho)}: {Registro.Mensagem} · {Formatos.Duracao(DuracaoMs(Registro))}");
        Log(NivelEvento.Info, $"log completo em {Registro.Log}");
        Gravar(true);
        lock (_trava) _log.Dispose();
        return Registro;
    }

    public static long DuracaoMs(RegistroDeploy r)
    {
        var i = Formatos.LerIso(r.Inicio);
        var f = Formatos.LerIso(r.Fim) ?? DateTimeOffset.UtcNow;
        return i is null ? 0 : (long)(f - i.Value).TotalMilliseconds;
    }

    async Task<bool> RodarEtapa(MarcoDeploy marco, EtapaDeploy e, CancellationToken cancelar)
    {
        using var proprio = CancellationTokenSource.CreateLinkedTokenSource(cancelar);
        lock (_trava) _emAndamento[e] = proprio;
        e.Situacao = Situacao.Rodando;
        e.Inicio = Formatos.AgoraMs();
        Gravar();
        Log(NivelEvento.Comando, $"$ {e.Comando}", e.Nome);
        var env = new Dictionary<string, string> { ["DEVKIT_AMBIENTE"] = Registro.Ambiente };
        var r = await Processos.RodarShell(e.Comando, _c.Raiz, (linha, erro) =>
        {
            lock (_trava)
            {
                e.Saida.Add(linha);
                if (e.Saida.Count > 40) e.Saida.RemoveRange(0, e.Saida.Count - 40);
                if (Aviso().IsMatch(linha) && Registro.Avisos.Count < 20) Registro.Avisos.Add($"{e.Nome}: {Formatos.UmaLinha(linha, 200)}");
            }
            Log(Aviso().IsMatch(linha) ? NivelEvento.Aviso : NivelEvento.Saida, linha, e.Nome);
            Gravar();
        }, cancelar: proprio.Token, env: env);
        lock (_trava) _emAndamento.Remove(e);
        e.Fim = Formatos.AgoraMs();
        e.DuracaoMs = e.Fim - e.Inicio;
        if (r.Cancelado)
        {
            e.Situacao = Situacao.Pulado;
            e.Detalhe = "cancelada";
            Log(NivelEvento.Info, "cancelada", e.Nome);
            Gravar();
            return true;
        }
        if (r.Ok)
        {
            e.Situacao = Situacao.Ok;
            e.Detalhe = UltimaLinhaUtil(r.Saida);
            Log(NivelEvento.Ok, $"ok em {Formatos.Duracao(e.DuracaoMs)}", e.Nome);
            Gravar();
            return true;
        }
        e.Detalhe = r.EstourouTempo ? "tempo esgotado" : $"código {r.Codigo}";
        if (e.Opcional)
        {
            e.Situacao = Situacao.Aviso;
            lock (_trava) if (Registro.Avisos.Count < 20) Registro.Avisos.Add($"{marco.Nome} › {e.Nome} falhou ({e.Detalhe}), mas é opcional");
            Log(NivelEvento.Aviso, $"falhou ({e.Detalhe}), mas é opcional: seguindo", e.Nome);
            Gravar();
            return true;
        }
        e.Situacao = Situacao.Falhou;
        Log(NivelEvento.Erro, $"{marco.Nome} › {e.Nome} falhou ({e.Detalhe})", e.Nome);
        // irmãs em paralelo: cancela, elas ficam puladas
        lock (_trava)
            foreach (var (outra, cts) in _emAndamento.ToList())
                if (marco.Etapas.Contains(outra)) { Log(NivelEvento.Info, $"cancelando {outra.Nome}"); try { cts.Cancel(); } catch { } }
        Gravar();
        return false;
    }

    static string UltimaLinhaUtil(IReadOnlyList<string> saida) =>
        Formatos.UmaLinha(saida.LastOrDefault(l => !string.IsNullOrWhiteSpace(l)) ?? "", 80);

    [GeneratedRegex(@"\b(warn|warning|aviso)\b", RegexOptions.IgnoreCase)]
    private static partial Regex Aviso();

    // ─── histórico ──────────────────────────────────────────────────────────

    public static List<RegistroDeploy> Historico(Caminhos c)
    {
        if (!Directory.Exists(c.Deploys)) return [];
        return Directory.GetFiles(c.Deploys, "*.json")
            .OrderDescending(StringComparer.Ordinal)
            .Select(Json.Ler<RegistroDeploy>)
            .OfType<RegistroDeploy>()
            .ToList();
    }

    public static List<LinhaDeLog> LerLog(Caminhos c, RegistroDeploy r)
    {
        var arquivo = Path.Combine(c.Deploys, r.Id + ".log");
        if (!File.Exists(arquivo)) return [];
        try
        {
            using var fs = new FileStream(arquivo, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
            using var sr = new StreamReader(fs);
            var linhas = new List<LinhaDeLog>();
            while (sr.ReadLine() is { } l) linhas.Add(LinhaDeLog.Ler(l));
            return linhas;
        }
        catch (IOException) { return []; }
    }

    /// <summary>Código de confirmação de 4 caracteres (sem letras ambíguas).</summary>
    public static string CodigoDeConfirmacao()
    {
        const string letras = "ACDEFHJKLMNPQRTUVWXY34679";
        return new string(Enumerable.Range(0, 4).Select(_ => letras[Random.Shared.Next(letras.Length)]).ToArray());
    }
}
