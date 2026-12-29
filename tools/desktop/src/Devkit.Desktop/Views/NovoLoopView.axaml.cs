using Avalonia.Controls;
using Avalonia.Interactivity;
using Devkit.Desktop.ViewModels;

namespace Devkit.Desktop.Views;

public partial class NovoLoopView : UserControl
{
    public NovoLoopView() => InitializeComponent();

    async void EscolherPasta(object? sender, RoutedEventArgs e)
    {
        if (DataContext is NovoLoopVM vm) await vm.EscolherPasta(TopLevel.GetTopLevel(this));
    }
}
