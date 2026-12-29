using Avalonia;
using Avalonia.Controls;
using Avalonia.Headless;
using Avalonia.Media;
using Avalonia.Threading;
using Devkit.Core.Modelo;
using Devkit.Desktop.ViewModels;
using Devkit.Desktop.Views;

namespace Devkit.Desktop;

/// <summary>
/// <c>--captura &lt;pasta&gt;</c>: renderiza as telas com Avalonia.Headless (Skia de verdade) e grava PNGs.
/// Usado para revisar o layout (grava os PNGs na pasta indicada).
/// </summary>
public static class Captura
{
    const double Largura = 1480;

    public static int Executar(string pasta, string raiz, string? loopPreferido, bool soClaro)
    {
        Configuracoes.SomenteLeitura = true;
        Directory.CreateDirectory(pasta);
        AppBuilder.Configure<App>()
            .UseSkia()
            .UseHeadless(new AvaloniaHeadlessPlatformOptions { UseHeadlessDrawing = false })
            .WithInterFont()
            .With(new FontManagerOptions { DefaultFamilyName = "fonts:Inter#Inter" })
            .SetupWithoutStarting();

        var vm = new PrincipalVM(raiz, relogio: false);
        var janela = new JanelaPrincipal { DataContext = vm, Width = Largura, Height = 1000 };
        janela.Show();
        Bombear(janela);

        var loops = vm.LoopsComStatus().OrderBy(l => StatusLoop.Ordem(l.status)).ToList();
        string? Loop(params string[] status) =>
            loopPreferido is not null && status.Length == 0 ? loopPreferido
            : loops.FirstOrDefault(l => status.Contains(l.status)).loop?.Nome;

        // roda a suíte de testes antes (o histórico fica só na memória: modo somente leitura)
        if (vm.Ctx.Config.Testes is { Comando.Length: > 0 })
        {
            vm.Navegar("testes");
            var t = (ComandoVM)vm.Pagina!;
            t.RodarCommand.Execute(null);
            var limite = DateTime.UtcNow.AddSeconds(30);
            while (t.Rodando && DateTime.UtcNow < limite) { Dispatcher.UIThread.RunJobs(); Thread.Sleep(30); }
        }

        var n = 0;
        void Tela(string nome, Action preparar, bool claro = false)
        {
            vm.TemaEscuro = !claro;
            vm.AplicarTema();
            preparar();
            vm.Tique();
            Bombear(janela);
            vm.Tique();
            Bombear(janela);
            Salvar(janela, Path.Combine(pasta, $"{++n:00}-{nome}.png"));
            Console.WriteLine($"✔ {n:00}-{nome}.png");
        }

        if (soClaro)
        {
            Tela("inicio-claro", () => vm.Navegar("inicio"), claro: true);
            return 0;
        }

        Tela("inicio", () => vm.Navegar("inicio"));
        Tela("inicio-claro", () => vm.Navegar("inicio"), claro: true);
        Tela("busca-global", () => { vm.Navegar("inicio"); vm.Busca.Abrir("infra deploy"); });
        vm.Busca.Aberta = false;
        Tela("lista-de-loops", () => vm.Navegar("loops"));
        if ((loopPreferido ?? Loop(StatusLoop.Executando) ?? loops.FirstOrDefault().loop?.Nome) is { } exec)
        {
            Tela("loop-executando", () => vm.Navegar("loop:" + exec));
            Tela("loop-executando-claro", () => vm.Navegar("loop:" + exec), claro: true);
            Tela("loop-etapa-e-logs", () => { vm.Navegar("loop:" + exec); ((LoopVM)vm.Pagina!).AbrirLogsCommand.Execute(null); });
        }
        if (Loop(StatusLoop.Aguardando) is { } ag)
            Tela("loop-aguardando", () => vm.Navegar("loop:" + ag));
        if (Loop(StatusLoop.Falhou) is { } fa)
            Tela("loop-falhou-linha-do-tempo", () =>
            {
                vm.Navegar("loop:" + fa);
                var l = (LoopVM)vm.Pagina!;
                l.AbrirLogsCommand.Execute(null);
            });
        if (loops.FirstOrDefault(l => l.loop.Entregues > 0).loop is { } comEntrega)
            Tela("etapa-entregue", () =>
            {
                vm.Navegar("loop:" + comEntrega.Nome);
                ((LoopVM)vm.Pagina!).AbrirEtapaDoGrafoCommand.Execute(comEntrega.Etapas.First(e => e.Status == StatusEtapa.Entregue).Numero);
            });
        if (Loop(StatusLoop.Rascunho) is { } ra)
            Tela("loop-rascunho", () => vm.Navegar("loop:" + ra));
        Tela("novo-loop", () => vm.Navegar("novo-loop"));
        Tela("deploy-preparar", () =>
        {
            vm.Navegar("deploy");
            var d = (DeployVM)vm.Pagina!;
            d.VerPrepararCommand.Execute(null);
            var prod = d.Ambientes.FirstOrDefault(a => a.Config.Confirmacao == "codigo" && a.Disponivel);
            if (prod is not null) d.EscolherCommand.Execute(prod);
        });
        Tela("deploy-ultimo", () =>
        {
            vm.Navegar("deploy");
            var d = (DeployVM)vm.Pagina!;
            d.VerAndamentoCommand.Execute(null);
            d.Atualizar();
            var etapa = d.Marcos.SelectMany(m => m.Etapas).FirstOrDefault(e => e.Tom is "err" or "run") ?? d.Marcos.SelectMany(m => m.Etapas).FirstOrDefault();
            if (etapa is not null) d.SelecionarEtapaCommand.Execute(etapa);
        });
        Tela("deploy-historico", () => { vm.Navegar("deploy"); ((DeployVM)vm.Pagina!).VerHistoricoCommand.Execute(null); });
        Tela("testes-integrados", () => vm.Navegar("testes"));
        Tela("status", () => vm.Navegar("status"));
        return 0;
    }

    static void Bombear(Window janela)
    {
        for (var i = 0; i < 6; i++)
        {
            Dispatcher.UIThread.RunJobs();
            AvaloniaHeadlessPlatform.ForceRenderTimerTick();
        }
        // espera tarefas assíncronas curtas (diagnóstico, etc.)
        var fim = DateTime.UtcNow.AddMilliseconds(400);
        while (DateTime.UtcNow < fim)
        {
            Dispatcher.UIThread.RunJobs();
            Thread.Sleep(20);
        }
        AvaloniaHeadlessPlatform.ForceRenderTimerTick();
    }

    static void Salvar(JanelaPrincipal janela, string arquivo)
    {
        // a janela cresce até caber a página inteira (como as telas de referência)
        janela.Height = 1000;
        Bombear(janela);
        var rolagem = janela.FindControl<ScrollViewer>("Rolagem");
        var altura = rolagem is null ? 1000 : Math.Max(900, rolagem.Extent.Height + (janela.Bounds.Height - rolagem.Bounds.Height));
        janela.Height = Math.Min(4200, Math.Ceiling(altura));
        Bombear(janela);
        var quadro = janela.CaptureRenderedFrame();
#pragma warning disable CS0618 // a sobrecarga nova (BitmapEncoderOptions) não muda nada para PNG
        quadro?.Save(arquivo);
#pragma warning restore CS0618
    }
}
