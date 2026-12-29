using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Documents;
using Avalonia.Media;

namespace Devkit.Desktop.Ui;

/// <summary>Ícone de traço (estilo lucide, caixa 24x24) desenhado com a cor do texto herdada.</summary>
public sealed class Icone : Control
{
    public static readonly StyledProperty<string?> NomeProperty =
        AvaloniaProperty.Register<Icone, string?>(nameof(Nome));

    public static readonly StyledProperty<IBrush?> ForegroundProperty =
        TextElement.ForegroundProperty.AddOwner<Icone>();

    public static readonly StyledProperty<double> EspessuraProperty =
        AvaloniaProperty.Register<Icone, double>(nameof(Espessura), 1.8);

    public static readonly StyledProperty<bool> PreenchidoProperty =
        AvaloniaProperty.Register<Icone, bool>(nameof(Preenchido));

    static Icone()
    {
        AffectsRender<Icone>(NomeProperty, ForegroundProperty, EspessuraProperty, PreenchidoProperty);
        WidthProperty.OverrideDefaultValue<Icone>(16);
        HeightProperty.OverrideDefaultValue<Icone>(16);
    }

    public string? Nome { get => GetValue(NomeProperty); set => SetValue(NomeProperty, value); }
    public IBrush? Foreground { get => GetValue(ForegroundProperty); set => SetValue(ForegroundProperty, value); }
    public double Espessura { get => GetValue(EspessuraProperty); set => SetValue(EspessuraProperty, value); }
    public bool Preenchido { get => GetValue(PreenchidoProperty); set => SetValue(PreenchidoProperty, value); }

    static readonly Dictionary<string, Geometry> Cache = [];

    public static readonly Dictionary<string, string> Caminhos = new()
    {
        ["home"] = "M3 11l9-7 9 7M5 10v10h14V10",
        ["loop"] = "M21 12a9 9 0 1 1-3-6.7M21 4v5h-5",
        ["plus"] = "M12 5v14M5 12h14",
        ["flask"] = "M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3M7.5 15h9",
        ["database"] = "M4 5a8 3 0 1 0 16 0a8 3 0 1 0-16 0M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
        ["deploy"] = "M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4",
        ["shield"] = "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z",
        ["shield-check"] = "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM9 12l2 2 4-4",
        ["users"] = "M5.5 8a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5",
        ["key"] = "M4 15a4 4 0 1 0 8 0a4 4 0 1 0-8 0M11 12l9-9M17 6l3 3M14 9l2 2",
        ["activity"] = "M3 12h4l3-8 4 16 3-8h4",
        ["person"] = "M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21a8 8 0 0 1 16 0",
        ["pause"] = "M9 5v14M15 5v14",
        ["play"] = "M7 5l12 7-12 7z",
        ["stop"] = "M6 6h12v12H6z",
        ["search"] = "M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M20 20l-4-4",
        ["sun"] = "M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
        ["moon"] = "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
        ["folder"] = "M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z",
        ["branch"] = "M6 3v12M6 15a3 3 0 1 0 0 6a3 3 0 1 0 0-6M18 9a3 3 0 1 0 0-6a3 3 0 1 0 0 6M18 9a9 9 0 0 1-9 9",
        ["check"] = "M5 12.5l4.5 4.5L19 7.5",
        ["x"] = "M6 6l12 12M18 6L6 18",
        ["chevron-right"] = "M9 6l6 6-6 6",
        ["chevron-left"] = "M15 6l-6 6 6 6",
        ["chevron-down"] = "M6 9l6 6 6-6",
        ["arrow-right"] = "M5 12h14M13 6l6 6-6 6",
        ["terminal"] = "M4 7l5 5-5 5M12 18h8",
        ["clock"] = "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 2",
        ["recover"] = "M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5",
        ["copy"] = "M8 8h12v12H8zM16 8V4H4v12h4",
        ["external"] = "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
        ["alert"] = "M12 3l9.5 17h-19zM12 10v4M12 17.5v.5",
        ["info"] = "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 11v6M12 7.5v.5",
        ["commit"] = "M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M2 12h6M16 12h6",
        ["list"] = "M8 6h13M8 12h13M8 18h13M3.5 6h.5M3.5 12h.5M3.5 18h.5",
        ["lock"] = "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
        ["parallel"] = "M6 4v16M18 4v16M6 8c6 0 12 0 12 8",
        ["spinner"] = "M12 3a9 9 0 0 1 9 9",
        ["dot"] = "M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
        ["minus"] = "M6 12h12",
        ["file"] = "M6 3h8l5 5v13H6zM14 3v5h5",
        ["refresh"] = "M20 11a8 8 0 0 0-14.5-4.5L4 8M4 3v5h5M4 13a8 8 0 0 0 14.5 4.5L20 16M20 21v-5h-5",
        ["sparkle"] = "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
    };

    public static Geometry? Geometria(string? nome)
    {
        if (string.IsNullOrEmpty(nome)) return null;
        lock (Cache)
        {
            if (Cache.TryGetValue(nome, out var g)) return g;
            if (!Caminhos.TryGetValue(nome, out var d)) return null;
            g = Geometry.Parse(d);
            Cache[nome] = g;
            return g;
        }
    }

    public override void Render(DrawingContext context)
    {
        var g = Geometria(Nome);
        var brush = Foreground;
        if (g is null || brush is null) return;
        var lado = Math.Min(Bounds.Width, Bounds.Height);
        if (lado <= 0) return;
        var escala = lado / 24.0;
        var dx = (Bounds.Width - lado) / 2;
        var dy = (Bounds.Height - lado) / 2;
        using (context.PushTransform(Matrix.CreateScale(escala, escala) * Matrix.CreateTranslation(dx, dy)))
        {
            var pen = new Pen(brush, Espessura, lineCap: PenLineCap.Round, lineJoin: PenLineJoin.Round);
            context.DrawGeometry(Preenchido ? brush : null, pen, g);
        }
    }
}
