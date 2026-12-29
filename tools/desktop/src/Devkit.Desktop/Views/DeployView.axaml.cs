using Avalonia.Controls;
using Avalonia.Input.Platform;
using Avalonia.Interactivity;
using Avalonia.Platform.Storage;
using Devkit.Desktop.ViewModels;

namespace Devkit.Desktop.Views;

public partial class DeployView : UserControl
{
    public DeployView() => InitializeComponent();

    async void CopiarComando(object? sender, RoutedEventArgs e)
    {
        if (DataContext is DeployVM vm && TopLevel.GetTopLevel(this)?.Clipboard is { } cb)
            await cb.SetTextAsync(vm.PainelComando);
    }

    async void AbrirLog(object? sender, RoutedEventArgs e)
    {
        if (DataContext is DeployVM vm && File.Exists(vm.ArquivoDoLog) && TopLevel.GetTopLevel(this)?.Launcher is { } l)
            await l.LaunchFileInfoAsync(new FileInfo(vm.ArquivoDoLog));
    }
}
