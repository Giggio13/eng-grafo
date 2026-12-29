using System.Globalization;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Data.Converters;

namespace Devkit.Desktop.Ui;

/// <summary>
/// Propriedades anexadas que trocam uma classe de cor (<c>fg-ok</c>, <c>bg-run</c>…) conforme o tom
/// vindo do view model. As cores ficam em estilos com DynamicResource, então seguem o tema.
/// </summary>
public sealed class Tom : AvaloniaObject
{
    public static readonly AttachedProperty<string?> FgProperty = Registrar("Fg", "fg-");
    public static readonly AttachedProperty<string?> BgProperty = Registrar("Bg", "bg-");
    public static readonly AttachedProperty<string?> SolidoProperty = Registrar("Solido", "solid-");
    public static readonly AttachedProperty<string?> BordaProperty = Registrar("Borda", "bd-");
    public static readonly AttachedProperty<string?> FillProperty = Registrar("Fill", "fill-");
    public static readonly AttachedProperty<string?> StrokeProperty = Registrar("Stroke", "stroke-");
    public static readonly AttachedProperty<string?> BarraProperty = Registrar("Barra", "tom-");
    /// <summary>Classe livre (ex.: "ativo") ligada a um texto do view model.</summary>
    public static readonly AttachedProperty<string?> ClasseProperty = Registrar("Classe", "");

#pragma warning disable AVP1001 // chamado só pelos inicializadores estáticos acima
    static AttachedProperty<string?> Registrar(string nome, string prefixo)
    {
        var p = AvaloniaProperty.RegisterAttached<Tom, StyledElement, string?>(nome);
        p.Changed.AddClassHandler<StyledElement>((el, e) =>
        {
            if (e.OldValue is string antigo && antigo.Length > 0)
                foreach (var c in antigo.Split(' ', StringSplitOptions.RemoveEmptyEntries)) el.Classes.Remove(prefixo + c);
            if (e.NewValue is string novo && novo.Length > 0)
                foreach (var c in novo.Split(' ', StringSplitOptions.RemoveEmptyEntries)) el.Classes.Add(prefixo + c);
        });
        return p;
    }
#pragma warning restore AVP1001

    public static void SetFg(StyledElement e, string? v) => e.SetValue(FgProperty, v);
    public static string? GetFg(StyledElement e) => e.GetValue(FgProperty);
    public static void SetBg(StyledElement e, string? v) => e.SetValue(BgProperty, v);
    public static string? GetBg(StyledElement e) => e.GetValue(BgProperty);
    public static void SetSolido(StyledElement e, string? v) => e.SetValue(SolidoProperty, v);
    public static string? GetSolido(StyledElement e) => e.GetValue(SolidoProperty);
    public static void SetBorda(StyledElement e, string? v) => e.SetValue(BordaProperty, v);
    public static string? GetBorda(StyledElement e) => e.GetValue(BordaProperty);
    public static void SetFill(StyledElement e, string? v) => e.SetValue(FillProperty, v);
    public static string? GetFill(StyledElement e) => e.GetValue(FillProperty);
    public static void SetStroke(StyledElement e, string? v) => e.SetValue(StrokeProperty, v);
    public static string? GetStroke(StyledElement e) => e.GetValue(StrokeProperty);
    public static void SetBarra(StyledElement e, string? v) => e.SetValue(BarraProperty, v);
    public static string? GetBarra(StyledElement e) => e.GetValue(BarraProperty);
    public static void SetClasse(StyledElement e, string? v) => e.SetValue(ClasseProperty, v);
    public static string? GetClasse(StyledElement e) => e.GetValue(ClasseProperty);
}

/// <summary>Conversores pequenos usados nas telas.</summary>
public static class Conv
{
    /// <summary>Peso (int/double) → GridLength em estrela, para barras proporcionais.</summary>
    public static readonly IValueConverter Estrela = new FuncValueConverter<object?, GridLength>(v =>
        new GridLength(Math.Max(0.0001, System.Convert.ToDouble(v ?? 1, CultureInfo.InvariantCulture)), GridUnitType.Star));

    /// <summary>Fração 0..1 → GridLength em estrela (parte cheia).</summary>
    public static readonly IValueConverter Cheio = new FuncValueConverter<double, GridLength>(v => new GridLength(Math.Max(0.0001, v), GridUnitType.Star));

    /// <summary>Fração 0..1 → GridLength em estrela (parte vazia).</summary>
    public static readonly IValueConverter Vazio = new FuncValueConverter<double, GridLength>(v => new GridLength(Math.Max(0.0001, 1 - v), GridUnitType.Star));

    public static readonly IValueConverter NaoVazio = new FuncValueConverter<object?, bool>(v => v switch
    {
        null => false,
        string s => s.Length > 0,
        int i => i != 0,
        System.Collections.ICollection c => c.Count > 0,
        _ => true,
    });

    public static readonly IValueConverter Vazio2 = new FuncValueConverter<object?, bool>(v => !(bool)NaoVazio.Convert(v, typeof(bool), null, CultureInfo.InvariantCulture)!);
}

public static class Texto
{
    public static readonly IValueConverter Maiusculas = new FuncValueConverter<string?, string>(s => (s ?? "").ToUpperInvariant());
    public static readonly IValueConverter Sel = new FuncValueConverter<bool, string>(b => b ? "sel" : "");
    public static readonly IValueConverter Ativo = new FuncValueConverter<bool, string>(b => b ? "ativo" : "");
    public static readonly IValueConverter TomAtivo = new FuncValueConverter<bool, string>(b => b ? "run" : "text");
    public static readonly IValueConverter OpacidadePendente = new FuncValueConverter<bool, double>(b => b ? 0.55 : 1);
    public static readonly IValueConverter Mono = new FuncValueConverter<bool, string>(b => b ? "mono" : "");
    public static readonly IValueConverter BordaCodigo = new FuncValueConverter<bool, Avalonia.Thickness>(b => new Avalonia.Thickness(b ? 1.5 : 1));
    public static readonly IValueConverter Opacidade = new FuncValueConverter<bool, double>(b => b ? 1 : 0.5);
}

public static class CartaoConv
{
    public static readonly IValueConverter BordaAguardando = new FuncValueConverter<bool, string>(b => b ? "wait" : "");
}
