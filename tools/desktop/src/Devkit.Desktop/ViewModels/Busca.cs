using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Desktop.ViewModels;

/// <summary>Paleta de comandos (⌘K / Ctrl+K): nome, descrição e palavras-chave, sem acentos, todos os termos.</summary>
public sealed partial class BuscaVM(PrincipalVM app) : ObservableObject
{
    [ObservableProperty] private bool _aberta;
    [ObservableProperty] private string _consulta = "";
    [ObservableProperty] private int _indice;
    public ObservableCollection<AcaoVM> Resultados { get; } = [];
    public string Contagem => Resultados.Count == 0 ? "nada encontrado" : $"{Resultados.Count} resultado(s)";

    public void Abrir(string consulta = "")
    {
        Consulta = consulta;
        Filtrar();
        Aberta = true;
    }

    partial void OnConsultaChanged(string value) => Filtrar();

    /// <summary>Todas as ações pesquisáveis: telas, itens do menu e cada loop.</summary>
    public List<AcaoVM> Universo()
    {
        var lista = new List<AcaoVM> { app.Inicio };
        lista.AddRange(app.Acoes);
        foreach (var (loop, status) in app.LoopsComStatus().OrderBy(x => StatusLoop.Ordem(x.status)))
        {
            var etapa = loop.Iteracao is { } it ? $"etapa {it.Etapa}/{loop.TotalEtapas}" : $"{loop.Entregues}/{loop.TotalEtapas} etapas";
            lista.Add(new AcaoVM
            {
                Id = "loop:" + loop.Nome, Grupo = "Loops", Nome = loop.Nome, Icone = Resumo.IconeDoStatus(status),
                Descricao = $"{StatusLoop.Rotulo(status)} · {etapa} · {loop.Titulo}",
                Palavras = ["loop", status, loop.Titulo], Selo = StatusLoop.Rotulo(status), SeloTom = StatusLoop.Tom(status),
                AoEscolher = a => app.Navegar(a.Id),
            });
        }
        return lista;
    }

    public static IEnumerable<AcaoVM> Filtrar(IEnumerable<AcaoVM> universo, string consulta)
    {
        var termos = Formatos.SemAcentos(consulta).Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (termos.Length == 0) return universo;
        return universo
            .Select(a => (a, texto: a.Pesquisavel, nome: Formatos.SemAcentos(a.Nome)))
            .Where(x => termos.All(t => x.texto.Contains(t)))
            .OrderByDescending(x => termos.Count(t => x.nome.Contains(t)))
            .ThenBy(x => x.a.Habilitado ? 0 : 1)
            .Select(x => x.a);
    }

    void Filtrar()
    {
        foreach (var r in Resultados) r.Selecionada = false;
        Resultados.Clear();
        foreach (var a in Filtrar(Universo(), Consulta).Take(40)) Resultados.Add(a);
        Indice = Resultados.Count > 0 ? 0 : -1;
        Marcar();
        OnPropertyChanged(nameof(Contagem));
    }

    void Marcar()
    {
        for (var i = 0; i < Resultados.Count; i++) Resultados[i].Selecionada = i == Indice;
    }

    public void Mover(int delta)
    {
        if (Resultados.Count == 0) return;
        Indice = (Indice + delta + Resultados.Count) % Resultados.Count;
        Marcar();
    }

    [RelayCommand]
    public void Confirmar()
    {
        if (Indice < 0 || Indice >= Resultados.Count) return;
        var a = Resultados[Indice];
        if (!a.Habilitado) return;
        Aberta = false;
        app.Navegar(a.Id);
    }

    [RelayCommand]
    void Escolher(AcaoVM a)
    {
        if (!a.Habilitado) return;
        Aberta = false;
        app.Navegar(a.Id);
    }

    [RelayCommand]
    void Fechar() => Aberta = false;
}
