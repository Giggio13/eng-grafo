using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;
using Devkit.Core.Motor;

namespace Devkit.Desktop.ViewModels;

/// <summary>Leituras derivadas de um loop para as telas.</summary>
public static class Resumo
{
    public static string IconeDoStatus(string status) => status switch
    {
        StatusLoop.Executando => "play",
        StatusLoop.Aguardando => "person",
        StatusLoop.Pausado => "pause",
        StatusLoop.Falhou => "x",
        StatusLoop.Interrompido => "stop",
        StatusLoop.Concluido => "check",
        _ => "dot",
    };

    /// <summary>Tempo total: os totais mais a execução em andamento.</summary>
    public static long Tempo(Loop loop, string statusExibido)
    {
        var t = loop.Totais.DuracaoMs;
        if (statusExibido == StatusLoop.Executando && Formatos.LerIso(loop.UltimaExecucao?.Inicio) is { } i)
            t += (long)(DateTimeOffset.UtcNow - i).TotalMilliseconds;
        return t;
    }

    public static int FaseAtual(Loop loop)
    {
        var etapa = loop.Iteracao?.Etapa ?? loop.ProximaEtapa()?.Numero;
        if (etapa is null) return -1;
        return loop.Fases.FindIndex(f => f.Etapas.Any(e => e.Numero == etapa));
    }

    public static void SincronizarFases(ObservableCollection<FaseBarraVM> destino, Loop loop, string status)
    {
        var atual = FaseAtual(loop);
        while (destino.Count > loop.Fases.Count) destino.RemoveAt(destino.Count - 1);
        for (var i = 0; i < loop.Fases.Count; i++)
        {
            if (i >= destino.Count) destino.Add(new FaseBarraVM());
            var f = loop.Fases[i];
            var entregues = f.Etapas.Count(e => e.Status == StatusEtapa.Entregue);
            var vm = destino[i];
            vm.Nome = f.Nome;
            vm.Total = Math.Max(1, f.Etapas.Count);
            vm.Entregues = entregues;
            vm.Rotulo = $"{entregues}/{f.Etapas.Count}";
            vm.Atual = i == atual && status != StatusLoop.Concluido;
            // parte "em andamento" da barra: meia etapa na fase atual
            var andamento = vm.Atual && loop.Iteracao is not null ? 0.5 : 0;
            vm.Fracao = f.Etapas.Count == 0 ? 0 : Math.Min(1, (entregues + andamento) / f.Etapas.Count);
            vm.FracaoOk = f.Etapas.Count == 0 ? 0 : (double)entregues / f.Etapas.Count;
            vm.Tom = entregues == f.Etapas.Count && f.Etapas.Count > 0 ? "ok" : vm.Atual ? StatusLoop.Tom(status) is "mute" or "text" ? "run" : StatusLoop.Tom(status) : "mute";
            vm.TomRotulo = vm.Atual ? vm.Tom : "mute";
        }
    }

    public static string PassoAtualNome(Loop loop) =>
        loop.Iteracao is { } it && it.PassoAtual < Passos.Ordem.Length ? Passos.Nome(Passos.Ordem[it.PassoAtual]) : "";

    public static string TarefasTexto(Agora? agora, Loop loop) =>
        loop.Iteracao is { } it && it.PassoAtual == 3 && agora?.Tarefas is { Total: > 0 } t ? $"{t.Feitas}/{t.Total} tarefas" : "";

    /// <summary>Sincroniza uma coleção por chave sem recriar os itens que continuam.</summary>
    public static void Sincronizar<TVm, TDado>(ObservableCollection<TVm> destino, IReadOnlyList<TDado> dados,
        Func<TDado, string> chave, Func<TVm, string> chaveVm, Func<TDado, TVm> criar, Action<TVm, TDado> atualizar)
    {
        var chaves = dados.Select(chave).ToList();
        for (var i = destino.Count - 1; i >= 0; i--)
            if (!chaves.Contains(chaveVm(destino[i]))) destino.RemoveAt(i);
        for (var i = 0; i < dados.Count; i++)
        {
            var k = chaves[i];
            var atual = destino.Select((v, idx) => (v, idx)).FirstOrDefault(x => chaveVm(x.v) == k);
            if (atual.v is null)
            {
                destino.Insert(Math.Min(i, destino.Count), criar(dados[i]));
            }
            else
            {
                if (atual.idx != i) destino.Move(atual.idx, Math.Min(i, destino.Count - 1));
                atualizar(atual.v, dados[i]);
            }
        }
    }
}

public sealed partial class FaseBarraVM : ObservableObject, Devkit.Desktop.Ui.IPeso
{
    public double Peso => Total;
    [ObservableProperty] private string _nome = "";
    [ObservableProperty] private int _total = 1;
    [ObservableProperty] private int _entregues;
    [ObservableProperty] private string _rotulo = "";
    [ObservableProperty] private bool _atual;
    [ObservableProperty] private double _fracao;
    [ObservableProperty] private double _fracaoOk;
    [ObservableProperty] private string _tom = "mute";
    [ObservableProperty] private string _tomRotulo = "mute";
}

/// <summary>Card de loop (Início e Lista de loops).</summary>
public sealed partial class CartaoLoopVM : ObservableObject
{
    public string Nome { get; }
    public CartaoLoopVM(string nome) => Nome = nome;
    public Action<string>? AoAbrir { get; set; }
    [CommunityToolkit.Mvvm.Input.RelayCommand] void Abrir() => AoAbrir?.Invoke(Nome);

    [ObservableProperty] private string _titulo = "";
    [ObservableProperty] private string _status = "";
    [ObservableProperty] private string _statusRotulo = "";
    [ObservableProperty] private string _tom = "mute";
    [ObservableProperty] private string _icone = "dot";
    [ObservableProperty] private string _resumoTopo = "";
    [ObservableProperty] private string _etapaNumero = "";
    [ObservableProperty] private string _etapaTitulo = "";
    [ObservableProperty] private string _passo = "";
    [ObservableProperty] private string _tarefas = "";
    [ObservableProperty] private string _detalhe = "";
    [ObservableProperty] private bool _aguardando;
    [ObservableProperty] private string _oQueFazer = "";
    [ObservableProperty] private string _aguardandoDesde = "";
    [ObservableProperty] private string _progresso = "";
    [ObservableProperty] private bool _temPasso;
    [ObservableProperty] private bool _rascunho;
    public ObservableCollection<FaseBarraVM> Fases { get; } = [];

    public void Aplicar(Loop loop, Agora? agora, string status)
    {
        Titulo = loop.Titulo;
        Status = status;
        StatusRotulo = StatusLoop.Rotulo(status).ToUpperInvariant();
        Tom = StatusLoop.Tom(status);
        Icone = Resumo.IconeDoStatus(status);
        Rascunho = status == StatusLoop.Rascunho;
        var partes = new List<string> { Formatos.Duracao(Resumo.Tempo(loop, status)), Formatos.Custo(loop.Totais.Custo) };
        if (status == StatusLoop.Pausado && Formatos.LerIso(loop.UltimaExecucao?.Fim) is { } fim) partes.Add($"pausado {Formatos.Ha(fim)}");
        if (status == StatusLoop.Concluido && Formatos.LerIso(loop.UltimaExecucao?.Fim) is { } fim2) partes.Add($"concluído {Formatos.Ha(fim2)}");
        ResumoTopo = string.Join(" · ", partes);
        Progresso = $"{loop.Entregues} de {loop.TotalEtapas} etapas";
        Resumo.SincronizarFases(Fases, loop, status);
        var etapa = loop.Iteracao is { } it ? loop.Etapa(it.Etapa) : loop.ProximaEtapa();
        EtapaNumero = etapa is null ? "" : $"{etapa.Numero}/{loop.TotalEtapas}";
        EtapaTitulo = etapa?.Titulo ?? (status == StatusLoop.Concluido ? "todas as etapas entregues" : "");
        Passo = Resumo.PassoAtualNome(loop);
        TemPasso = Passo.Length > 0;
        Tarefas = Resumo.TarefasTexto(agora, loop);
        Aguardando = status == StatusLoop.Aguardando;
        OQueFazer = loop.UltimaExecucao?.OQueFazer ?? loop.UltimaExecucao?.Motivo ?? "";
        AguardandoDesde = Formatos.Ha(Formatos.LerIso(loop.UltimaExecucao?.Fim));
        Detalhe = status switch
        {
            StatusLoop.Pausado => loop.UltimaExecucao?.Motivo ?? "pausado",
            StatusLoop.Falhou => loop.UltimaExecucao?.Motivo ?? "",
            StatusLoop.Interrompido => loop.UltimaExecucao?.Motivo ?? "o vigia parou",
            StatusLoop.Rascunho => "plano aguardando aprovação",
            StatusLoop.Executando => agora?.Paralelo is { Length: > 0 } p ? $"em paralelo: {p}" : "",
            _ => "",
        };
    }
}
