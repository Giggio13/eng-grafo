using Avalonia;
using Avalonia.Controls;

namespace Devkit.Desktop.Ui;

/// <summary>Algo com peso para o <see cref="PainelProporcional"/> (ex.: fase com N etapas).</summary>
public interface IPeso
{
    double Peso { get; }
}

/// <summary>Painel horizontal em que cada filho ocupa largura proporcional ao peso do seu DataContext.</summary>
public sealed class PainelProporcional : Panel
{
    public static readonly StyledProperty<double> EspacoProperty = AvaloniaProperty.Register<PainelProporcional, double>(nameof(Espaco), 6);
    public double Espaco { get => GetValue(EspacoProperty); set => SetValue(EspacoProperty, value); }

    static double PesoDe(Control c) => Math.Max(0.0001, (c.DataContext as IPeso)?.Peso ?? 1);

    protected override Size MeasureOverride(Size disponivel)
    {
        var visiveis = Children.Where(c => c.IsVisible).ToList();
        var largura = double.IsInfinity(disponivel.Width) ? 600 : disponivel.Width;
        var util = Math.Max(0, largura - Espaco * Math.Max(0, visiveis.Count - 1));
        var total = visiveis.Sum(PesoDe);
        double altura = 0;
        foreach (var c in visiveis)
        {
            c.Measure(new Size(util * PesoDe(c) / total, disponivel.Height));
            altura = Math.Max(altura, c.DesiredSize.Height);
        }
        return new Size(largura, altura);
    }

    protected override Size ArrangeOverride(Size final)
    {
        var visiveis = Children.Where(c => c.IsVisible).ToList();
        var util = Math.Max(0, final.Width - Espaco * Math.Max(0, visiveis.Count - 1));
        var total = visiveis.Sum(PesoDe);
        double x = 0;
        foreach (var c in visiveis)
        {
            var w = util * PesoDe(c) / total;
            c.Arrange(new Rect(x, 0, w, final.Height));
            x += w + Espaco;
        }
        return final;
    }
}
