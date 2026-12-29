using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Devkit.Core.Infra;
using Devkit.Core.Modelo;

namespace Devkit.Core.Motor;

/// <summary>Cria loops: de um objetivo (sessão <c>planejar</c>) ou de uma pasta de specs prontas.</summary>
public static partial class Criacao
{
    public static string? ValidarNome(Loops loops, string nome)
    {
        if (string.IsNullOrWhiteSpace(nome)) return "dê um nome ao loop";
        if (!Formatos.NomeValido(nome)) return "use kebab-case: letras minúsculas, números e hífens (ex.: app-mobile)";
        if (File.Exists(loops.Caminhos.Loop(nome).LoopJson)) return $"já existe um loop chamado {nome}";
        return null;
    }

    /// <summary>
    /// Roda a sessão <c>planejar</c> (só leitura) e grava o <c>loop.json</c> com status <c>rascunho</c>.
    /// </summary>
    public static async Task<Loop> DeObjetivo(Loops loops, string nome, string objetivo, string modelo,
        Action<Atividade>? aoAtividade, Action<string>? aoLog, CancellationToken cancelar)
    {
        if (ValidarNome(loops, nome) is { } erroNome) throw new InvalidOperationException(erroNome);
        if (string.IsNullOrWhiteSpace(objetivo)) throw new InvalidOperationException("escreva o objetivo do loop");
        loops.Caminhos.Garantir();
        var raiz = loops.Caminhos.Raiz;
        var valores = new Dictionary<string, string> { ["NOME"] = nome, ["OBJETIVO"] = objetivo.Trim() };
        var sistema = "Você está planejando um loop automático do devkit. Não altere nenhum arquivo. Escreva em português.";
        var pastaTemp = loops.Caminhos.Loop(nome).Sessoes;
        var fim = await Claude.Executar(new OpcoesSessao
        {
            Rotulo = $"planejar-{nome}",
            Tarefa = "planejar",
            Prompt = Prompts.Montar("planejar", valores, ""),
            Raiz = raiz,
            PastaSessoes = pastaTemp,
            Sistema = sistema,
            Modelo = modelo,
            Esquema = Prompts.EsquemaPlanejar,
            AoAtividade = aoAtividade,
            AoLog = aoLog,
        }, cancelar);
        if (!fim.Ok) throw new InvalidOperationException($"o planejamento falhou: {fim.Erro}");
        if (fim.Estruturada is not { } plano) throw new InvalidOperationException("o Claude não devolveu o plano estruturado");
        var loop = MontarDoPlano(nome, objetivo, modelo, plano);
        if (loop.TotalEtapas == 0) throw new InvalidOperationException("o plano veio sem etapas");
        loop.Totais.Custo = Math.Round(fim.Custo, 4);
        loop.Totais.Sessoes = 1;
        loop.Totais.Turnos = fim.Turnos;
        loops.Gravar(loop);
        return loop;
    }

    sealed class PlanoDto
    {
        public string Titulo { get; set; } = "";
        public string Regras { get; set; } = "";
        public string ForaDoEscopo { get; set; } = "";
        public List<string> Escopo { get; set; } = [];
        public string PrefixoCommit { get; set; } = "";
        public List<Verificacao> Verificacoes { get; set; } = [];
        public List<FaseDto> Fases { get; set; } = [];
    }

    sealed class FaseDto
    {
        public string Nome { get; set; } = "";
        public List<EtapaDto> Etapas { get; set; } = [];
    }

    sealed class EtapaDto
    {
        public string Titulo { get; set; } = "";
        public string Assunto { get; set; } = "";
        public string Descricao { get; set; } = "";
    }

    public static Loop MontarDoPlano(string nome, string objetivo, string modelo, JsonElement plano)
    {
        var dto = plano.Deserialize<PlanoDto>(Json.Opcoes) ?? new PlanoDto();
        var loop = new Loop
        {
            Nome = nome,
            Titulo = string.IsNullOrWhiteSpace(dto.Titulo) ? nome : dto.Titulo.Trim(),
            CriadoEm = Formatos.Iso(),
            Status = StatusLoop.Rascunho,
            Origem = "objetivo",
            Objetivo = objetivo.Trim(),
            Config = new ConfigLoop
            {
                Modelo = modelo ?? "",
                Escopo = dto.Escopo.Where(e => !string.IsNullOrWhiteSpace(e) && e.Trim() != ".").Select(e => e.Trim().TrimEnd('/')).ToList(),
                PrefixoCommit = string.IsNullOrWhiteSpace(dto.PrefixoCommit) ? $"feat({nome})" : dto.PrefixoCommit.Trim(),
                Regras = dto.Regras ?? "",
                ForaDoEscopo = dto.ForaDoEscopo ?? "",
                Antecipar = true,
            },
        };
        var ids = new HashSet<string>();
        foreach (var v in dto.Verificacoes.Where(v => !string.IsNullOrWhiteSpace(v.Comando)))
        {
            var id = Formatos.Kebab(string.IsNullOrWhiteSpace(v.Rotulo) ? v.Comando : v.Rotulo);
            var unico = id;
            for (var i = 2; !ids.Add(unico); i++) unico = $"{id}-{i}";
            loop.Config.Verificacoes.Add(new Verificacao
            {
                Id = unico,
                Rotulo = string.IsNullOrWhiteSpace(v.Rotulo) ? v.Comando : v.Rotulo,
                Comando = v.Comando,
                Pasta = string.IsNullOrWhiteSpace(v.Pasta) ? "." : v.Pasta,
            });
        }
        var numero = 0;
        foreach (var f in dto.Fases.Where(f => f.Etapas.Count > 0))
        {
            var fase = new Fase { Nome = string.IsNullOrWhiteSpace(f.Nome) ? $"Fase {loop.Fases.Count + 1}" : f.Nome };
            foreach (var e in f.Etapas)
            {
                numero++;
                var assunto = Formatos.Kebab(string.IsNullOrWhiteSpace(e.Assunto) ? e.Titulo : e.Assunto);
                fase.Etapas.Add(new Etapa
                {
                    Numero = numero,
                    Titulo = e.Titulo,
                    Assunto = assunto,
                    Descricao = e.Descricao,
                    Spec = $"{numero:00}-{assunto}",
                    Status = StatusEtapa.Pendente,
                });
            }
            loop.Fases.Add(fase);
        }
        return loop;
    }

    // ─── specs prontas ──────────────────────────────────────────────────────

    /// <summary>
    /// Cria um loop de uma pasta com specs prontas (FORMATO.md › Criar um loop › De specs prontas).
    /// Nasce <c>pendente</c>, com <c>specPronta: true</c>.
    /// </summary>
    public static Loop DeSpecs(Loops loops, string nome, string pastaSpecs, string titulo = "", ConfigLoop? config = null)
    {
        if (ValidarNome(loops, nome) is { } erroNome) throw new InvalidOperationException(erroNome);
        if (!Directory.Exists(pastaSpecs)) throw new InvalidOperationException($"pasta não encontrada: {pastaSpecs}");
        loops.Caminhos.Garantir();
        var fasesLidas = LerFasesDeSpecs(pastaSpecs);
        if (fasesLidas.Sum(f => f.itens.Count) == 0)
            throw new InvalidOperationException("a pasta não tem nenhuma spec (.md)");
        var c = loops.Caminhos.Loop(nome);
        var loop = new Loop
        {
            Nome = nome,
            Titulo = string.IsNullOrWhiteSpace(titulo) ? nome : titulo,
            CriadoEm = Formatos.Iso(),
            Status = StatusLoop.Pendente,
            Origem = "specs",
            Objetivo = $"Implementar as specs prontas de {Formatos.ComTil(Path.GetFullPath(pastaSpecs))}",
            Config = config ?? new ConfigLoop { PrefixoCommit = $"feat({nome})" },
        };
        var numero = 0;
        foreach (var (nomeFase, itens) in fasesLidas)
        {
            var fase = new Fase { Nome = nomeFase };
            foreach (var (tituloEtapa, conteudo, nomeArquivo) in itens)
            {
                numero++;
                var assunto = Formatos.Kebab(Path.GetFileNameWithoutExtension(nomeArquivo));
                assunto = PrefixoNumerico().Replace(assunto, "");
                if (assunto.Length == 0) assunto = Formatos.Kebab(tituloEtapa);
                var spec = $"{numero:00}-{assunto}";
                var pasta = c.Spec(spec);
                Directory.CreateDirectory(pasta);
                File.WriteAllText(Path.Combine(pasta, "proposta.md"), conteudo);
                var checklist = conteudo.Split('\n').Where(l => Checklist().IsMatch(l)).ToList();
                if (checklist.Count > 0)
                    File.WriteAllText(Path.Combine(pasta, "tarefas.md"), $"# Tarefas · {tituloEtapa}\n\n{string.Join("\n", checklist.Select(l => l.TrimEnd()))}\n");
                fase.Etapas.Add(new Etapa
                {
                    Numero = numero,
                    Titulo = tituloEtapa,
                    Assunto = assunto,
                    Descricao = Formatos.UmaLinha(Resumo(conteudo), 400),
                    Spec = spec,
                    SpecPronta = true,
                    Status = StatusEtapa.Pendente,
                });
            }
            loop.Fases.Add(fase);
        }
        loops.Gravar(loop);
        return loop;
    }

    static List<(string nome, List<(string titulo, string conteudo, string arquivo)> itens)> LerFasesDeSpecs(string pasta)
    {
        var subpastas = Directory.GetDirectories(pasta).Order(StringComparer.Ordinal).ToList();
        // subpastas que só contêm .md (sem proposta.md/spec.md/README.md) → cada uma é uma fase
        bool EhEtapa(string d) => new[] { "proposta.md", "spec.md", "README.md" }.Any(a => File.Exists(Path.Combine(d, a)));
        bool SoMd(string d) => Directory.GetFiles(d).All(f => f.EndsWith(".md", StringComparison.OrdinalIgnoreCase)) && Directory.GetFiles(d, "*.md").Length > 0 && !EhEtapa(d);
        var fases = subpastas.Where(SoMd).ToList();
        if (fases.Count > 0)
            return fases.Select(f => (NomeDaFase(Path.GetFileName(f)), ItensDe(f))).ToList();
        return [("Specs", ItensDe(pasta))];
    }

    static string NomeDaFase(string pasta)
    {
        var t = PrefixoNumerico().Replace(pasta, "").Replace('-', ' ').Replace('_', ' ').Trim();
        return t.Length == 0 ? pasta : char.ToUpper(t[0]) + t[1..];
    }

    static List<(string, string, string)> ItensDe(string pasta)
    {
        var entradas = new List<(string chave, string arquivo)>();
        foreach (var f in Directory.GetFiles(pasta, "*.md"))
        {
            var n = Path.GetFileName(f);
            if (n.Equals("README.md", StringComparison.OrdinalIgnoreCase) && Directory.GetFiles(pasta, "*.md").Length > 1) continue;
            entradas.Add((n, f));
        }
        foreach (var d in Directory.GetDirectories(pasta))
        {
            var principal = new[] { "proposta.md", "spec.md", "README.md" }.Select(a => Path.Combine(d, a)).FirstOrDefault(File.Exists);
            if (principal is not null) entradas.Add((Path.GetFileName(d), principal));
        }
        return entradas.OrderBy(e => e.chave, StringComparer.Ordinal).Select(e =>
        {
            var conteudo = File.ReadAllText(e.arquivo, Encoding.UTF8);
            var titulo = conteudo.Split('\n').FirstOrDefault(l => l.StartsWith("# "))?[2..].Trim();
            var nomeBase = Path.GetFileNameWithoutExtension(e.chave);
            return (string.IsNullOrWhiteSpace(titulo) ? nomeBase : titulo, conteudo, e.chave);
        }).ToList();
    }

    static string Resumo(string conteudo) =>
        string.Join(" ", conteudo.Split('\n').Select(l => l.Trim())
            .Where(l => l.Length > 0 && !l.StartsWith('#') && !Checklist().IsMatch(l)).Take(4));

    [GeneratedRegex(@"^\s*[-*] \[( |x|X)\] .+")]
    private static partial Regex Checklist();

    [GeneratedRegex(@"^\d+[-_. ]*")]
    private static partial Regex PrefixoNumerico();
}
