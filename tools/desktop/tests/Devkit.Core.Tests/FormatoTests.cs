using System.Text.Json;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;
using Devkit.Core.Motor;

namespace Devkit.Core.Tests;

public class FormatoTests
{
    [Fact]
    public void LoopJson_le_campos_do_contrato_e_ignora_desconhecidos()
    {
        const string texto = """
        {
          "formato": 1, "nome": "app-mobile", "titulo": "App", "criadoEm": "2026-10-27T10:50:00.000Z",
          "status": "executando", "origem": "objetivo", "objetivo": "x", "campoNovoDoCli": {"a": 1},
          "config": { "modelo": "", "escopo": ["apps/mobile"], "prefixoCommit": "feat(mobile)",
            "verificacoes": [{ "id": "tipos", "rotulo": "Tipos", "comando": "npm run check-types", "pasta": "." }],
            "regras": "r", "foraDoEscopo": "f", "antecipar": true, "limites": { "tentativasPorPasso": 5 } },
          "fases": [ { "nome": "Fundamentos", "etapas": [
            { "numero": 1, "titulo": "Estrutura", "assunto": "estrutura", "descricao": "d", "spec": "01-estrutura",
              "specPronta": false, "status": "entregue", "commit": "a1b2c3d", "duracaoMs": 812000, "custo": 2.31,
              "entregueEm": "2026-10-27T11:00:00.000Z", "iteracao": 1,
              "passos": [{ "id": "propor", "situacao": "ok", "duracaoMs": 134000, "custo": 0.41, "tentativas": 1 }] } ] } ],
          "iteracao": { "numero": 2, "etapa": 2, "inicio": "2026-10-27T11:00:00.000Z", "commitInicial": "abc", "passoAtual": 1,
            "titulo": "t", "passos": [ { "id": "partida", "situacao": "aviso", "duracaoMs": 1, "custo": 0.5, "tentativas": 2,
              "detalhe": "recuperado", "recuperacoes": [{ "numero": 1, "erro": "e", "causa": "c", "oQueFez": "o", "resolvida": true,
              "precisaPessoa": false, "custo": 0.22, "em": "2026-10-27T11:00:00.000Z" }] } ] },
          "totais": { "duracaoMs": 10, "custo": 1.5, "execucoes": 1, "iteracoes": 2, "entregues": 1, "sessoes": 3, "turnos": 9,
            "verificacoes": 4, "correcoes": 0, "recuperacoes": 1, "recuperacoesResolvidas": 1, "falhas": 0, "commits": 2 },
          "ultimaExecucao": { "inicio": "2026-10-27T10:50:00.000Z" }
        }
        """;
        var loop = Json.Desserializar<Loop>(texto)!;
        Assert.Equal("app-mobile", loop.Nome);
        Assert.Equal(5, loop.Config.Limites.Efetivos().TentativasPorPasso);
        Assert.Equal(4, loop.Config.Limites.Efetivos().RecuperacoesPorIteracao);
        Assert.Equal(812000, loop.Fases[0].Etapas[0].DuracaoMs);
        Assert.True(loop.Iteracao!.Passos[0].Recuperacoes![0].Resolvida);
        Assert.Equal(1, loop.Entregues);

        loop.Iteracao = null;
        var gravado = Json.Serializar(loop);
        using var doc = JsonDocument.Parse(gravado);
        Assert.Equal(JsonValueKind.Null, doc.RootElement.GetProperty("iteracao").ValueKind);
        Assert.True(doc.RootElement.TryGetProperty("ultimaExecucao", out _));
        Assert.True(doc.RootElement.GetProperty("config").GetProperty("limites").TryGetProperty("tentativasPorPasso", out _));
        Assert.False(doc.RootElement.GetProperty("config").GetProperty("limites").TryGetProperty("correcoes", out _));
        Assert.Contains("\n  \"nome\"", gravado); // 2 espaços
    }

    [Fact]
    public void Gravacao_atomica_nao_deixa_temporarios()
    {
        var pasta = Path.Combine(Path.GetTempPath(), "devkit-json-" + Guid.NewGuid().ToString("N")[..6]);
        var arquivo = Path.Combine(pasta, "x.json");
        Json.Gravar(arquivo, new Controle { Pausar = true, Em = 1 });
        Json.Gravar(arquivo, new Controle { Parar = true, Em = 2 });
        Assert.Single(Directory.GetFiles(pasta));
        var c = Json.Ler<Controle>(arquivo)!;
        Assert.True(c.Parar);
        Assert.Contains("\"pausar\": false", File.ReadAllText(arquivo));
        Directory.Delete(pasta, true);
    }

    [Fact]
    public void Prompts_embutidos_preenchem_marcadores_e_linha_devkit()
    {
        foreach (var t in Prompts.Tarefas.Append("sistema"))
            Assert.False(string.IsNullOrWhiteSpace(Prompts.Modelo(t)));
        var p = Prompts.Montar("propor", new Dictionary<string, string> { ["LOOP"] = "demo", ["TITULO"] = "Tela inicial", ["NUMERO"] = "3", ["TOTAL"] = "9" }, "/tmp/x");
        Assert.Contains("loop `demo`", p);
        Assert.Contains("**Tela inicial**", p);
        Assert.DoesNotContain("{{", p);
        Assert.EndsWith("\n\n[devkit] tarefa=propor spec=/tmp/x", p);
    }

    [Fact]
    public void Stream_json_vira_atividades_e_resultado()
    {
        var raiz = "/repo";
        var l1 = Claude.LerLinha("""{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t1","name":"Edit","input":{"file_path":"/repo/src/a.ts"}}]}}""", raiz);
        Assert.Equal("ferramenta", l1.Atividades[0].Tipo);
        Assert.Equal("Edit", l1.Atividades[0].Ferramenta);
        Assert.Equal("src/a.ts", l1.Atividades[0].Texto);
        Assert.Equal("t1", l1.Abertas[0]);
        var l2 = Claude.LerLinha("""{"type":"assistant","message":{"content":[{"type":"text","text":"olá\nmundo"}]}}""", raiz);
        Assert.Equal("olá mundo", l2.Atividades[0].Texto);
        var l3 = Claude.LerLinha("""{"type":"result","is_error":false,"total_cost_usd":0.41,"num_turns":12,"result":"feito: {\"titulo\": \"x\", \"comparacao\": \"y\"} fim"}""", raiz);
        Assert.NotNull(l3.Resultado);
        var e = Claude.Estruturada(l3.Resultado!.Value)!.Value;
        Assert.Equal("x", e.GetProperty("titulo").GetString());
        Assert.Null(Claude.LerLinha("lixo", raiz).Resultado);
    }

    [Fact]
    public void Tarefas_md_conta_marcadas()
    {
        var arq = Path.GetTempFileName();
        File.WriteAllText(arq, "# T\n\n- [x] 1.1 a\n- [ ] 1.2 b\n  * [X] 1.3 c\n- [] errada\n");
        Assert.Equal((2, 3), ArquivoDeTarefas.Contar(arq));
        File.Delete(arq);
    }

    [Fact]
    public void Assinatura_ignora_numeros()
    {
        Assert.Equal(Vigia.Assinatura("3 testes falharam em 12s\nmais"), Vigia.Assinatura("5 testes falharam em 9s"));
        Assert.NotEqual(Vigia.Assinatura("tsc falhou"), Vigia.Assinatura("lint falhou"));
    }

    [Fact]
    public void Formatos_de_tela()
    {
        Assert.Equal("2h26m", Formatos.Duracao((2 * 3600 + 26 * 60 + 3) * 1000L));
        Assert.Equal("14m10s", Formatos.Duracao((14 * 60 + 10) * 1000L));
        Assert.Equal("US$ 23,25", Formatos.Custo(23.25));
        Assert.Equal("acao-rapida", Formatos.Kebab("Ação rápida!"));
        Assert.True(Formatos.NomeValido("app-mobile"));
        Assert.False(Formatos.NomeValido("App Mobile"));
    }
}
