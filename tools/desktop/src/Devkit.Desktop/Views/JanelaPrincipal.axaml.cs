using System.ComponentModel;
using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.Platform.Storage;
using Avalonia.Threading;
using Devkit.Desktop.ViewModels;

namespace Devkit.Desktop.Views;

public partial class JanelaPrincipal : Window
{
    public JanelaPrincipal()
    {
        InitializeComponent();
        DataContextChanged += (_, _) =>
        {
            if (DataContext is not PrincipalVM vm) return;
            vm.Busca.PropertyChanged += BuscaMudou;
            vm.PropertyChanged += (_, e) =>
            {
                if (e.PropertyName == nameof(PrincipalVM.Pagina)) Rolagem.Offset = new Avalonia.Vector(0, 0);
            };
        };
    }

    PrincipalVM? Vm => DataContext as PrincipalVM;

    void BuscaMudou(object? s, PropertyChangedEventArgs e)
    {
        if (e.PropertyName == nameof(BuscaVM.Aberta) && Vm?.Busca.Aberta == true)
            Dispatcher.UIThread.Post(() => { CampoBusca.Focus(); CampoBusca.CaretIndex = CampoBusca.Text?.Length ?? 0; }, DispatcherPriority.Input);
    }

    void FecharBusca(object? sender, PointerPressedEventArgs e) => Vm?.Busca.FecharCommand.Execute(null);

    void TeclaNaBusca(object? sender, KeyEventArgs e)
    {
        var b = Vm?.Busca;
        if (b is null) return;
        switch (e.Key)
        {
            case Key.Down: b.Mover(1); e.Handled = true; break;
            case Key.Up: b.Mover(-1); e.Handled = true; break;
            case Key.Enter: b.Confirmar(); e.Handled = true; break;
            case Key.Escape: b.FecharCommand.Execute(null); e.Handled = true; break;
        }
    }

    async void TrocarProjeto(object? sender, RoutedEventArgs e)
    {
        var r = await StorageProvider.OpenFolderPickerAsync(new FolderPickerOpenOptions { Title = "Abrir projeto (pasta do repositório)", AllowMultiple = false });
        if (r.Count > 0 && r[0].TryGetLocalPath() is { } p) Vm?.TrocarProjeto(p);
    }
}
