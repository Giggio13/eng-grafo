using Devkit.Core.Infra;
using Devkit.Core.Modelo;
using Devkit.Core.Motor;

namespace Devkit.Core.Tests;

[Collection("claude-falso")]
public class MotorTests
{
    static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Loop_de_objetivo_entrega_todas_as_etapas_com_commits()
    {
        using var repo = new RepoTemporario();
        var loop = await Criacao.DeObjetivo(repo.Loops, "demo", "Criar um app de demonstração", "", null, null, Ct);
        Assert.Equal(StatusLoop.Rascunho, loop.Status);
        Assert.Equal(2, loop.Fases.Count);
        Assert.Equal(3, loop.TotalEtapas);
        Assert.Equal("01-estrutura-inicial", loop.Fases[0].Etapas[0].Spec);
        Assert.Equal("sanidade", loop.Config.Verificacoes[0].Id);
        Assert.True(File.Exists(repo.Caminhos.Loop("demo").PlanoMd));

        var recusado = await new Vigia(repo.Raiz, "demo").Executar();
        Assert.Equal(SaidaVigia.Recusado, recusado);

        repo.Loops.Aprovar("demo");
        Assert.Equal(StatusLoop.Pendente, repo.Loops.Ler("demo")!.Status);

        using var vigia = new Vigia(repo.Raiz, "demo");
        var codigo = await vigia.Executar();
        var final = repo.Loops.Ler("demo")!;
        var eventos = File.ReadAllText(repo.Caminhos.Loop("demo").EventosJsonl);
        Assert.True(codigo == SaidaVigia.Concluido, $"saída {codigo}: {final.UltimaExecucao?.Motivo}\n{eventos}");
        Assert.Equal(StatusLoop.Concluido, final.Status);
        Assert.Equal(3, final.Entregues);
        Assert.Null(final.Iteracao);
        Assert.All(final.Etapas, e =>
        {
            Assert.Equal(StatusEtapa.Entregue, e.Status);
            Assert.False(string.IsNullOrEmpty(e.Commit));
            Assert.Equal(7, e.Passos!.Count);
            Assert.True(Directory.Exists(repo.Caminhos.Loop("demo").SpecArquivada(e.Spec)));
            Assert.Equal(6, ArquivoDeTarefas.Contar(Path.Combine(repo.Caminhos.Loop("demo").SpecArquivada(e.Spec), "tarefas.md")).feitas);
        });
        Assert.Equal(6, final.Totais.Commits);
        Assert.Equal(3, final.Totais.Iteracoes);
        Assert.True(final.Totais.Sessoes >= 9);
        Assert.True(final.Totais.Custo > 0);
        Assert.True(final.Totais.Verificacoes >= 6);
        Assert.Equal("concluido", final.UltimaExecucao!.Desfecho);
        Assert.False(File.Exists(repo.Caminhos.Loop("demo").VigiaPid));

        // commits: proposta + entrega por etapa, com o trailer Loop:
        var log = repo.Git.Rodar("log", "--pretty=%s%n%b").saida;
        Assert.Contains("docs(demo): proposta da etapa 1", log);
        Assert.Contains("feat(demo): estrutura inicial", log);
        Assert.Contains("Loop: demo", log);
        Assert.Equal(7, repo.Git.Log(null, 50).Count); // inicial + 6
        // só o loop.json/plano.md (hash da última entrega) ficam para o próximo commit; .execucao fica fora do git
        Assert.All(repo.Git.Status(["."]), l => Assert.Contains(".devkit/loops/demo/", l));

        // proposta antecipada rodou em paralelo para as etapas 2 e 3
        var sessoes = Directory.GetFiles(repo.Caminhos.Loop("demo").Sessoes, "*.jsonl").Select(Path.GetFileName).ToList();
        Assert.Contains(sessoes, s => s!.Contains("antecipar-02"));
        Assert.Contains(sessoes, s => s!.Contains("aplicar-01-2"));
        Assert.Contains("proposta antecipada da etapa 2", eventos);

        var agora = repo.Loops.Agora("demo")!;
        Assert.NotEmpty(agora.Atividades);
        Assert.Equal("concluido", repo.Loops.StatusExibido(final));
    }

    [Fact]
    public async Task Loop_de_specs_prontas_usa_o_checklist_e_pede_tarefas_quando_falta()
    {
        using var repo = new RepoTemporario();
        var pasta = Path.Combine(repo.Raiz, "minhas-specs");
        Directory.CreateDirectory(Path.Combine(pasta, "1-base"));
        Directory.CreateDirectory(Path.Combine(pasta, "2-telas"));
        File.WriteAllText(Path.Combine(pasta, "1-base", "01-modelo.md"), "# Modelo de dados\n\nEntidades.\n\n- [ ] criar tabela\n- [ ] criar repo\n");
        File.WriteAllText(Path.Combine(pasta, "2-telas", "01-login.md"), "# Login\n\nTela de login sem checklist.\n");
        repo.Git.Rodar("add", "-A");
        repo.Git.Rodar("commit", "-q", "-m", "specs");

        var loop = Criacao.DeSpecs(repo.Loops, "specs-demo", pasta);
        Assert.Equal(StatusLoop.Pendente, loop.Status);
        Assert.Equal(["Base", "Telas"], loop.Fases.Select(f => f.Nome));
        Assert.All(loop.Etapas, e => Assert.True(e.SpecPronta));
        Assert.Equal("Modelo de dados", loop.Etapas.First().Titulo);
        var c = repo.Caminhos.Loop("specs-demo");
        Assert.Equal((0, 2), ArquivoDeTarefas.Contar(Path.Combine(c.Spec("01-modelo"), "tarefas.md")));
        Assert.False(File.Exists(Path.Combine(c.Spec("02-login"), "tarefas.md")));

        var codigo = await new Vigia(repo.Raiz, "specs-demo").Executar();
        var final = repo.Loops.Ler("specs-demo")!;
        Assert.True(codigo == SaidaVigia.Concluido, final.UltimaExecucao?.Motivo);
        Assert.Equal("spec pronta", final.Etapas.First().Passos![0].Detalhe);
        Assert.Equal(2, final.Entregues);
        Assert.Contains(Directory.GetFiles(c.Sessoes), f => f.Contains("tarefas-02"));
    }

    [Fact]
    public async Task Falha_sem_recuperacao_possivel_termina_em_falhou_com_recuperacao_registrada()
    {
        using var repo = new RepoTemporario();
        await Criacao.DeObjetivo(repo.Loops, "quebra", "objetivo", "", null, null, Ct);
        repo.Loops.Aprovar("quebra");
        Environment.SetEnvironmentVariable("DEVKIT_FALSO_FALHAR", "aplicar");
        try
        {
            var codigo = await new Vigia(repo.Raiz, "quebra").Executar();
            Assert.Equal(SaidaVigia.Falhou, codigo);
        }
        finally { Environment.SetEnvironmentVariable("DEVKIT_FALSO_FALHAR", null); }
        var loop = repo.Loops.Ler("quebra")!;
        Assert.Equal(StatusLoop.Falhou, loop.Status);
        Assert.NotNull(loop.Iteracao);
        Assert.Equal(3, loop.Iteracao!.PassoAtual);
        var aplicar = loop.Iteracao.Passos[3];
        Assert.Equal(Situacao.Falhou, aplicar.Situacao);
        Assert.NotEmpty(aplicar.Recuperacoes!);
        Assert.False(aplicar.Recuperacoes![0].Resolvida);
        Assert.False(string.IsNullOrWhiteSpace(aplicar.Recuperacoes[0].Causa));
        Assert.Contains("aplicar", loop.UltimaExecucao!.Motivo, StringComparison.OrdinalIgnoreCase);
        Assert.Equal(1, loop.Totais.Falhas);

        // continuar sem a falha retoma do passo aplicar e conclui
        var codigo2 = await new Vigia(repo.Raiz, "quebra").Executar();
        loop = repo.Loops.Ler("quebra")!;
        Assert.True(codigo2 == SaidaVigia.Concluido, loop.UltimaExecucao?.Motivo);
        Assert.Equal(3, loop.Entregues);
        Assert.Equal(2, loop.Totais.Execucoes);
    }

    [Fact]
    public async Task Verificacao_que_passa_na_segunda_execucao_e_recuperacao_que_resolve()
    {
        using var repo = new RepoTemporario();
        await Criacao.DeObjetivo(repo.Loops, "verif", "objetivo", "", null, null, Ct);
        var loop = repo.Loops.Ler("verif")!;
        // falha só na primeira vez (cria a marca e sai 1)
        loop.Config.Verificacoes = [new Verificacao { Id = "marca", Rotulo = "Marca", Comando = "test -f .devkit/marca || (touch .devkit/marca; exit 1)", Pasta = "." }];
        loop.Status = StatusLoop.Pendente;
        repo.Loops.Gravar(loop);
        var codigo = await new Vigia(repo.Raiz, "verif").Executar();
        loop = repo.Loops.Ler("verif")!;
        Assert.True(codigo == SaidaVigia.Concluido, loop.UltimaExecucao?.Motivo);
        Assert.Equal("passou na segunda execução", loop.Etapas.First().Passos![1].Detalhe);
    }

    [Fact]
    public async Task Recuperacao_que_cumpre_a_pos_condicao_deixa_o_passo_em_aviso_e_segue()
    {
        using var repo = new RepoTemporario();
        await Criacao.DeObjetivo(repo.Loops, "recupera", "objetivo", "", null, null, Ct);
        var loop = repo.Loops.Ler("recupera")!;
        // só passa depois que a sessão recuperar (Claude falso) cria o arquivo
        loop.Config.Verificacoes = [new Verificacao { Id = "arquivo", Rotulo = "Arquivo", Comando = "test -f devkit-demo/recuperado.txt", Pasta = "." }];
        loop.Config.Limites = new Limites { Correcoes = 1 };
        loop.Status = StatusLoop.Pendente;
        repo.Loops.Gravar(loop);
        var codigo = await new Vigia(repo.Raiz, "recupera").Executar();
        loop = repo.Loops.Ler("recupera")!;
        Assert.True(codigo == SaidaVigia.Concluido, loop.UltimaExecucao?.Motivo);
        var partida = loop.Etapas.First().Passos![1];
        Assert.Equal(Situacao.Aviso, partida.Situacao);
        Assert.Equal("recuperado", partida.Detalhe);
        Assert.True(partida.Recuperacoes![0].Resolvida);
        Assert.Equal(1, loop.Totais.RecuperacoesResolvidas);
        Assert.Equal(1, loop.Totais.Recuperacoes);
    }

    [Fact]
    public async Task Verificacao_sempre_quebrada_aciona_correcoes_e_recuperacao()
    {
        using var repo = new RepoTemporario();
        await Criacao.DeObjetivo(repo.Loops, "sempre", "objetivo", "", null, null, Ct);
        var loop = repo.Loops.Ler("sempre")!;
        loop.Config.Verificacoes = [new Verificacao { Id = "quebra", Rotulo = "Quebra", Comando = "echo erro de tipo 3 && exit 2", Pasta = "." }];
        loop.Config.Limites = new Limites { Correcoes = 1, TentativasPorPasso = 2 };
        loop.Status = StatusLoop.Pendente;
        repo.Loops.Gravar(loop);
        var codigo = await new Vigia(repo.Raiz, "sempre").Executar();
        loop = repo.Loops.Ler("sempre")!;
        Assert.Equal(SaidaVigia.Falhou, codigo);
        var partida = loop.Iteracao!.Passos[1];
        Assert.Equal(Situacao.Falhou, partida.Situacao);
        Assert.Single(partida.Recuperacoes!);
        Assert.True(loop.Totais.Correcoes >= 1);
        Assert.Contains("mesmo erro", loop.UltimaExecucao!.Motivo);
    }

    [Fact]
    public async Task Pausar_e_parar_pelo_controle()
    {
        using var repo = new RepoTemporario();
        Environment.SetEnvironmentVariable("DEVKIT_FALSO_ATRASO", "40");
        try
        {
            await Criacao.DeObjetivo(repo.Loops, "ctl", "objetivo", "", null, null, Ct);
            repo.Loops.Aprovar("ctl");
            var tarefa = new Vigia(repo.Raiz, "ctl").Executar();
            await EsperarAte(() => repo.Loops.Ler("ctl")?.Iteracao?.PassoAtual >= 1, 30_000);
            repo.Loops.PedirPausa("ctl", true);
            var codigo = await tarefa.WaitAsync(TimeSpan.FromSeconds(60), Ct);
            var loop = repo.Loops.Ler("ctl")!;
            Assert.Equal(SaidaVigia.Pausado, codigo);
            Assert.Equal(StatusLoop.Pausado, loop.Status);
            Assert.NotNull(loop.Iteracao);
            Assert.False(File.Exists(repo.Caminhos.Loop("ctl").ControleJson));

            var tarefa2 = new Vigia(repo.Raiz, "ctl").Executar();
            await EsperarAte(() => repo.Loops.Ler("ctl")?.Iteracao?.Passos[3].Situacao == Situacao.Rodando, 30_000);
            repo.Loops.PedirParada("ctl");
            var codigo2 = await tarefa2.WaitAsync(TimeSpan.FromSeconds(60), Ct);
            loop = repo.Loops.Ler("ctl")!;
            Assert.Equal(SaidaVigia.Interrompido, codigo2);
            Assert.Equal(StatusLoop.Interrompido, loop.Status);
            Assert.Equal("parado por uma pessoa", loop.UltimaExecucao!.Motivo);
            Assert.Equal(Situacao.Pendente, loop.Iteracao!.Passos[3].Situacao);
            Assert.Equal(3, loop.Iteracao.PassoAtual);
        }
        finally { Environment.SetEnvironmentVariable("DEVKIT_FALSO_ATRASO", "5"); }
    }

    [Fact]
    public async Task Vigia_destacado_do_desktop_executa_o_loop_sozinho()
    {
        var exe = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../src/Devkit.Desktop/bin/Debug/net10.0/Devkit.Desktop"));
        Assert.SkipUnless(File.Exists(exe), "compile o Devkit.Desktop antes (dotnet build da solução)");
        using var repo = new RepoTemporario();
        await Criacao.DeObjetivo(repo.Loops, "destacado", "objetivo", "", null, null, Ct);
        repo.Loops.Aprovar("destacado");
        repo.Loops.IniciarVigia("destacado", exe);
        // o /bin/sh que lançou o vigia já saiu; o vigia segue sozinho (nohup, reparentado)
        await EsperarAte(() => repo.Loops.Ler("destacado")?.Status == StatusLoop.Concluido, 120_000);
        var loop = repo.Loops.Ler("destacado")!;
        Assert.Equal(3, loop.Entregues);
        Assert.False(repo.Loops.VigiaVivo("destacado"));
        Assert.True(File.Exists(repo.Caminhos.Loop("destacado").VigiaLog));
        Assert.All(loop.Etapas, e => Assert.NotEmpty(e.Sessoes!));
    }

    [Fact]
    public void Status_executando_com_vigia_morto_aparece_interrompido()
    {
        using var repo = new RepoTemporario(git: false);
        var loop = new Loop { Nome = "morto", Titulo = "x", Status = StatusLoop.Executando };
        repo.Loops.Gravar(loop);
        Directory.CreateDirectory(repo.Caminhos.Loop("morto").Execucao);
        File.WriteAllText(repo.Caminhos.Loop("morto").VigiaPid, "999999");
        Assert.Equal(StatusLoop.Interrompido, repo.Loops.StatusExibido(loop));
        File.WriteAllText(repo.Caminhos.Loop("morto").VigiaPid, Environment.ProcessId.ToString());
        Assert.Equal(StatusLoop.Executando, repo.Loops.StatusExibido(loop));
    }

    static async Task EsperarAte(Func<bool> condicao, int ms)
    {
        var limite = DateTime.UtcNow.AddMilliseconds(ms);
        while (DateTime.UtcNow < limite)
        {
            if (condicao()) return;
            await Task.Delay(20);
        }
        throw new TimeoutException("condição não aconteceu a tempo");
    }
}
