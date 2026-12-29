using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Desktop.ViewModels;

public sealed class LinhaConsoleVM
{
    public required long Em { get; init; }
    public required string Nivel { get; init; }
    public required string Texto { get; init; }
    public string Hora => Em > 0 ? Formatos.Hora(Em) : "";
    public string Rotulo => NivelEvento.Rotulo(Nivel);
    public string Tom => Nivel switch
    {
        NivelEvento.Ok => "ok",
        NivelEvento.Aviso => "warn",
        NivelEvento.Erro => "err",
        NivelEvento.Claude => "wait",
        NivelEvento.Comando => "run",
        NivelEvento.Saida => "mute",
        NivelEvento.Passo => "text",
        _ => "text",
    };
    public string TomTexto => Nivel switch
    {
        NivelEvento.Erro => "err",
        NivelEvento.Saida => "mute",
        NivelEvento.Ok => "text",
        _ => "text",
    };
    public string Classes => Nivel switch
    {
        NivelEvento.Passo => "b",
        NivelEvento.Claude => "italic",
        _ => "",
    };
    public string Fundo => Nivel == NivelEvento.Erro ? "err" : "";
    public bool EhPasso => Nivel == NivelEvento.Passo;
}

public sealed partial class NivelChipVM(ConsoleVM console, string nivel) : ObservableObject
{
    public string Nivel { get; } = nivel;
    public string Rotulo => NivelEvento.Rotulo(Nivel);
    public string Tom => new LinhaConsoleVM { Em = 0, Nivel = Nivel, Texto = "" }.Tom;
    [ObservableProperty] private int _contagem;
    [ObservableProperty] private bool _ativo = true;
    partial void OnAtivoChanged(bool value) => console.Refiltrar();
}

/// <summary>Console de log: filtro por nível, busca, rolagem automática e destaque de erros.</summary>
public sealed partial class ConsoleVM : ObservableObject
{
    readonly List<LinhaConsoleVM> _todas = [];
    public ObservableCollection<LinhaConsoleVM> Linhas { get; } = [];
    public ObservableCollection<NivelChipVM> Niveis { get; }
    [ObservableProperty] private string _busca = "";
    [ObservableProperty] private bool _aoVivo = true;
    [ObservableProperty] private int _erros;
    [ObservableProperty] private string _contagem = "";
    [ObservableProperty] private bool _expandido = true;
    public int Maximo { get; set; } = 4000;

    /// <summary>A view rola até o fim quando isto dispara e <see cref="AoVivo"/> está ligado.</summary>
    public event Action? Rolar;

    public ConsoleVM() => Niveis = new(NivelEvento.Todos.Select(n => new NivelChipVM(this, n)));

    public string TextoAoVivo => AoVivo ? "Ao vivo · pausar rolagem" : "Rolagem pausada · retomar";
    public string IconeAoVivo => AoVivo ? "pause" : "play";
    public bool TemErros => Erros > 0;
    public string TextoErros => Erros == 1 ? "1 erro" : $"{Erros} erros";
    public string IconeExpandir => Expandido ? "chevron-down" : "chevron-right";
    partial void OnAoVivoChanged(bool value) { OnPropertyChanged(nameof(TextoAoVivo)); OnPropertyChanged(nameof(IconeAoVivo)); if (value) Rolar?.Invoke(); }
    partial void OnErrosChanged(int value) { OnPropertyChanged(nameof(TemErros)); OnPropertyChanged(nameof(TextoErros)); }
    partial void OnBuscaChanged(string value) => Refiltrar();
    partial void OnExpandidoChanged(bool value) => OnPropertyChanged(nameof(IconeExpandir));

    [RelayCommand] void AlternarAoVivo() => AoVivo = !AoVivo;
    [RelayCommand] void AlternarExpandido() => Expandido = !Expandido;
    [RelayCommand]
    void SoErros()
    {
        foreach (var n in Niveis) n.Ativo = n.Nivel == NivelEvento.Erro;
    }

    public void Limpar()
    {
        _todas.Clear();
        Linhas.Clear();
        foreach (var n in Niveis) n.Contagem = 0;
        Erros = 0;
        AtualizarContagem();
    }

    public void Adicionar(IEnumerable<LinhaConsoleVM> novas)
    {
        var algum = false;
        var termos = Termos();
        var ativos = Niveis.Where(n => n.Ativo).Select(n => n.Nivel).ToHashSet();
        foreach (var l in novas)
        {
            algum = true;
            _todas.Add(l);
            if (Niveis.FirstOrDefault(n => n.Nivel == l.Nivel) is { } chip) chip.Contagem++;
            if (l.Nivel == NivelEvento.Erro) Erros++;
            if (Passa(l, ativos, termos)) Linhas.Add(l);
        }
        if (!algum) return;
        if (_todas.Count > Maximo)
        {
            _todas.RemoveRange(0, _todas.Count - Maximo);
            Refiltrar();
        }
        while (Linhas.Count > Maximo) Linhas.RemoveAt(0);
        AtualizarContagem();
        if (AoVivo) Rolar?.Invoke();
    }

    string[] Termos() => Formatos.SemAcentos(Busca).Split(' ', StringSplitOptions.RemoveEmptyEntries);

    static bool Passa(LinhaConsoleVM l, HashSet<string> ativos, string[] termos)
    {
        if (!ativos.Contains(l.Nivel) && NivelEvento.Todos.Contains(l.Nivel)) return false;
        if (termos.Length == 0) return true;
        var t = Formatos.SemAcentos(l.Texto);
        return termos.All(t.Contains);
    }

    public void Refiltrar()
    {
        var termos = Termos();
        var ativos = Niveis.Where(n => n.Ativo).Select(n => n.Nivel).ToHashSet();
        Linhas.Clear();
        foreach (var l in _todas.Where(l => Passa(l, ativos, termos))) Linhas.Add(l);
        AtualizarContagem();
        if (AoVivo) Rolar?.Invoke();
    }

    void AtualizarContagem() => Contagem = $"{Linhas.Count} de {_todas.Count} linhas";
}
