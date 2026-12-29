using System.Text;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Core.Motor;

/// <summary>
/// Grava o <c>agora.json</c> (no máximo 4x/s) e o <c>eventos.jsonl</c> de um loop em execução.
/// </summary>
public sealed class Monitor : IDisposable
{
    readonly CaminhosDoLoop _c;
    readonly object _trava = new();
    readonly Timer _timer;
    bool _sujo;
    long _ultimaGravacao;
    public Agora Agora { get; } = new();
    public Action<Evento>? AoEvento { get; set; }

    public Monitor(CaminhosDoLoop caminhos)
    {
        _c = caminhos;
        Directory.CreateDirectory(_c.Execucao);
        Agora.Pid = Environment.ProcessId;
        _timer = new Timer(_ => Gravar(false), null, 250, 250);
    }

    public int? EtapaAtual { get; set; }
    public string? PassoAtualId { get; set; }

    public void Log(string nivel, string texto, string? passo = null)
    {
        var ev = new Evento { Em = Formatos.AgoraMs(), Nivel = nivel, Texto = texto, Etapa = EtapaAtual, Passo = passo ?? PassoAtualId };
        lock (_trava)
        {
            File.AppendAllText(_c.EventosJsonl, Json.Serializar(ev, indentado: false) + "\n", new UTF8Encoding(false));
        }
        AoEvento?.Invoke(ev);
    }

    public void Alterar(Action<Agora> mudar)
    {
        lock (_trava)
        {
            mudar(Agora);
            _sujo = true;
        }
        if (Formatos.AgoraMs() - _ultimaGravacao >= 250) Gravar(false);
    }

    public List<SessaoResumo> CopiarSessoes()
    {
        lock (_trava) return [.. Agora.Sessoes];
    }

    public void Atividade(Atividade a)
    {
        Alterar(ag =>
        {
            ag.Atividades.Add(a);
            if (ag.Atividades.Count > 50) ag.Atividades.RemoveRange(0, ag.Atividades.Count - 50);
        });
        if (a.Tipo == "texto") Log(NivelEvento.Claude, a.Texto);
        else if (a.Ferramenta == "Bash") Log(NivelEvento.Comando, "$ " + a.Texto);
    }

    public void Gravar(bool forcar = true)
    {
        string? texto = null;
        lock (_trava)
        {
            if (!_sujo && !forcar) return;
            Agora.AtualizadoEm = Formatos.AgoraMs();
            texto = Json.Serializar(Agora) + "\n";
            _sujo = false;
            _ultimaGravacao = Agora.AtualizadoEm;
        }
        try { Json.GravarTextoAtomico(_c.AgoraJson, texto); } catch { /* o retrato é melhor esforço */ }
    }

    public void Dispose()
    {
        _timer.Dispose();
        Gravar();
    }
}
