using Avalonia;
using Avalonia.Controls;
using Avalonia.Threading;
using Devkit.Desktop.ViewModels;

namespace Devkit.Desktop.Views;

public partial class ConsoleView : UserControl
{
    public static readonly StyledProperty<string> TituloProperty = AvaloniaProperty.Register<ConsoleView, string>(nameof(Titulo), "Console");
    public static readonly StyledProperty<double> AlturaProperty = AvaloniaProperty.Register<ConsoleView, double>(nameof(Altura), 420);
    public static readonly StyledProperty<bool> RecolhivelProperty = AvaloniaProperty.Register<ConsoleView, bool>(nameof(Recolhivel));

    public string Titulo { get => GetValue(TituloProperty); set => SetValue(TituloProperty, value); }
    public double Altura { get => GetValue(AlturaProperty); set => SetValue(AlturaProperty, value); }
    public bool Recolhivel { get => GetValue(RecolhivelProperty); set => SetValue(RecolhivelProperty, value); }

    ConsoleVM? _vm;

    public ConsoleView()
    {
        InitializeComponent();
        DataContextChanged += (_, _) =>
        {
            if (_vm is not null) _vm.Rolar -= Rolar;
            _vm = DataContext as ConsoleVM;
            if (_vm is not null) { _vm.Rolar += Rolar; Rolar(); }
        };
    }

    void Rolar() => Dispatcher.UIThread.Post(() =>
    {
        if (_vm is null || !_vm.AoVivo || _vm.Linhas.Count == 0) return;
        Lista.ScrollIntoView(_vm.Linhas.Count - 1);
    }, DispatcherPriority.Background);
}
