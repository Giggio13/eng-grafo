using Devkit.Core.Deploy;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Core.Tests;

public class DeployTests
{
    static ConfigDeploy Config(bool falhar) => new()
    {
        Ambientes =
        [
            new AmbienteDeploy { Id = "homologacao", Nome = "homologação", Confirmacao = "simnao" },
            new AmbienteDeploy { Id = "producao", Nome = "produção", Confirmacao = "codigo", ExigeBranch = "release" },
        ],
        Marcos =
        [
            new MarcoConfig { Id = "preparacao", Nome = "Preparação", Etapas = [new EtapaConfig { Id = "versao", Nome = "Versão", Comando = "echo versao para {ambiente} $DEVKIT_AMBIENTE" }] },
            new MarcoConfig
            {
                Id = "builds", Nome = "Builds", Paralelo = true,
                Etapas =
                [
                    new EtapaConfig { Id = "web", Nome = "web", Comando = "sleep 0.3; echo web pronto" },
                    new EtapaConfig { Id = "admin", Nome = "admin", Comando = "echo 'warning: pacote grande'; sleep 0.2; echo admin pronto" },
                    new EtapaConfig { Id = "docs", Nome = "docs", Comando = "exit 3", Opcional = true },
                ],
            },
            new MarcoConfig
            {
                Id = "testes", Nome = "Testes",
                Etapas =
                [
                    new EtapaConfig { Id = "testes", Nome = "Testes", Comando = falhar ? "echo '5 de 180 falharam'; exit 1" : "echo ok" },
                    new EtapaConfig { Id = "relatorio", Nome = "Relatório", Comando = "echo relatorio" },
                ],
            },
            new MarcoConfig { Id = "publicar", Nome = "Publicar", Etapas = [new EtapaConfig { Id = "push", Nome = "Push", Comando = "echo push" }] },
        ],
    };

    [Fact]
    public async Task Deploy_com_marco_paralelo_termina_com_avisos()
    {
        using var repo = new RepoTemporario();
        var exec = ExecutorDeDeploy.Preparar(repo.Caminhos, Config(false), "homologacao", "Fulana");
        var linhas = new List<LinhaDeLog>();
        exec.AoLinha += l => { lock (linhas) linhas.Add(l); };
        var r = await exec.Executar(TestContext.Current.CancellationToken);
        Assert.Equal(DesfechoDeploy.Avisos, r.Desfecho);
        Assert.Equal("main", r.Branch);
        Assert.Equal("Fulana", r.Quem);
        Assert.False(string.IsNullOrEmpty(r.Commit));
        Assert.All(r.TodasEtapas.Where(e => e.Id != "docs"), e => Assert.Equal(Situacao.Ok, e.Situacao));
        Assert.Equal(Situacao.Aviso, r.TodasEtapas.Single(e => e.Id == "docs").Situacao);
        Assert.Contains(r.Avisos, a => a.Contains("pacote grande"));
        var versao = r.TodasEtapas.Single(e => e.Id == "versao");
        Assert.Contains("versao para homologacao homologacao", versao.Saida);
        // paralelo: web e admin se sobrepõem no tempo
        var web = r.TodasEtapas.Single(e => e.Id == "web");
        var admin = r.TodasEtapas.Single(e => e.Id == "admin");
        Assert.True(admin.Inicio < web.Fim && web.Inicio < admin.Fim);

        var gravado = Json.Ler<RegistroDeploy>(exec.ArquivoJson)!;
        Assert.Equal(DesfechoDeploy.Avisos, gravado.Desfecho);
        Assert.StartsWith(DateTime.Now.ToString("yyyyMMdd"), gravado.Id);
        Assert.EndsWith("-homologacao", gravado.Id);
        Assert.True(File.Exists(exec.ArquivoLog));
        var log = ExecutorDeDeploy.LerLog(repo.Caminhos, gravado);
        Assert.Contains(log, l => l.Nivel == "passo" && l.Texto.Contains("Builds"));
        Assert.Single(ExecutorDeDeploy.Historico(repo.Caminhos));
    }

    [Fact]
    public async Task Deploy_que_falha_pula_as_etapas_seguintes()
    {
        using var repo = new RepoTemporario();
        var exec = ExecutorDeDeploy.Preparar(repo.Caminhos, Config(true), "homologacao");
        var r = await exec.Executar(TestContext.Current.CancellationToken);
        Assert.Equal(DesfechoDeploy.Falha, r.Desfecho);
        Assert.Equal("Testes › Testes falhou (código 1)", r.Mensagem);
        Assert.Equal(Situacao.Falhou, r.TodasEtapas.Single(e => e.Id == "testes").Situacao);
        Assert.Equal(Situacao.Pulado, r.TodasEtapas.Single(e => e.Id == "relatorio").Situacao);
        Assert.Equal(Situacao.Pulado, r.TodasEtapas.Single(e => e.Id == "push").Situacao);
        Assert.Contains("5 de 180 falharam", r.TodasEtapas.Single(e => e.Id == "testes").Saida);
    }

    [Fact]
    public void Ambiente_que_exige_outra_branch_e_recusado()
    {
        using var repo = new RepoTemporario();
        var ex = Assert.Throws<InvalidOperationException>(() => ExecutorDeDeploy.Preparar(repo.Caminhos, Config(false), "producao"));
        Assert.Contains("release", ex.Message);
        Assert.Equal(4, ExecutorDeDeploy.CodigoDeConfirmacao().Length);
    }
}
