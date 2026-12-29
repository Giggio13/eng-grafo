using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Controls.Templates;
using Avalonia.Markup.Xaml;
using Devkit.Desktop.ViewModels;
using Devkit.Desktop.Views;

namespace Devkit.Desktop;

public partial class App : Application
{
    /// <summary>Raiz do projeto escolhida na linha de comando (--raiz) ou a pasta atual.</summary>
    public static string RaizInicial { get; set; } = Directory.GetCurrentDirectory();

    public override void Initialize() => AvaloniaXamlLoader.Load(this);

    public override void OnFrameworkInitializationCompleted()
    {
        if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
        {
            desktop.MainWindow = new JanelaPrincipal { DataContext = new PrincipalVM(RaizInicial) };
        }
        base.OnFrameworkInitializationCompleted();
    }
}

/// <summary>View model → view, sem reflexão.</summary>
public sealed class Localizador : IDataTemplate
{
    public Control? Build(object? param) => param switch
    {
        InicioVM => new InicioView(),
        ListaDeLoopsVM => new ListaDeLoopsView(),
        NovoLoopVM => new NovoLoopView(),
        LoopVM => new LoopView(),
        DeployVM => new DeployView(),
        ComandoVM => new ComandoView(),
        StatusVM => new StatusView(),
        _ => new TextBlock { Text = param?.GetType().Name ?? "" },
    };

    public bool Match(object? data) => data is PaginaVM;
}
