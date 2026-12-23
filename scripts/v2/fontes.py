"""Central de fontes: catálogo das bases usadas (e das que faltam) + verificação de que cada endereço responde.

    python3 -m scripts.v2.fontes <cache>      # testa os endereços e guarda <cache>/fontes_status.json (com histórico)

"Respondeu" quer dizer só que o servidor atendeu; a coleta só conta como boa quando o CONTEÚDO foi conferido (campo `coleta`).
"""
from __future__ import annotations

import datetime as dt
import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

COPIA, HOJE = "2026-10-31", "2026-12-23"
# id, nome, instituição, link, tipo (api/arquivo/painel), formato, frequência da origem, cobertura, período na base, coletado em, classe, telas, limite
C = [
    ("ibge-pop", "Municípios, população e PIB", "IBGE", "https://servicodados.ibge.gov.br/api/v1/localidades/estados", "api", "JSON", "anual", "5.571 municípios", "população 2026, PIB 2023", COPIA, "oficial", "populacao indicadores", "O PIB dos municípios sai com cerca de dois anos de atraso."),
    ("ibge-censo", "Censo 2022: saneamento, religião, cor ou raça", "IBGE — SIDRA", "https://apisidra.ibge.gov.br/values/t/6803/n1/all/v/allxp/p/last%201", "api", "JSON", "a cada 10 anos", "27 estados", "2022", COPIA, "oficial", "populacao inicio", ""),
    ("ibge-pnad", "Desemprego e rendimento (PNAD Contínua)", "IBGE — SIDRA", "https://apisidra.ibge.gov.br/values/t/4099/n1/all/v/4099/p/last%201", "api", "JSON", "trimestral", "27 estados", "até o 2º trimestre de 2026", COPIA, "oficial", "social", "Pesquisa por amostra."),
    ("ibge-empresas", "Economia das empresas por setor", "IBGE", "https://apisidra.ibge.gov.br/values/t/10758/n1/all/v/allxp/p/last%201", "api", "JSON", "anual", "Brasil", "2024", COPIA, "oficial", "empresas", "Não existe faturamento por empresa."),
    ("ipea-idhm", "IDHM por município", "IPEAData / Atlas do Desenvolvimento Humano", "https://www.ipeadata.gov.br/", "api", "JSON (OData)", "a cada Censo", "5.564 municípios", "1991, 2000 e 2010", HOJE, "historico", "comparar mapa", "O cálculo com o Censo 2022 para todos os municípios ainda não foi publicado."),
    ("bcb-sgs", "Inflação, juros, câmbio, dívida e emprego", "Banco Central — SGS", "https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/1?formato=json", "api", "JSON", "diária a mensal", "Brasil", "1994 a dezembro de 2026", HOJE, "oficial", "indicadores inicio gestoes", ""),
    ("bcb-scr", "Dívida e inadimplência das famílias por estado", "Banco Central — SCR.data", "https://dadosabertos.bcb.gov.br/dataset/scr_data", "arquivo", "CSV (zip)", "mensal", "27 estados", "2012 a 2026", COPIA, "oficial", "dividas", ""),
    ("bcb-multas", "Processos sancionadores do Banco Central", "Banco Central — Olinda", "https://dadosabertos.bcb.gov.br/", "api", "JSON", "contínua", "empresas com CNPJ", "até dezembro de 2026", "2026-12-16", "oficial", "multas", "Informa a situação da multa, não o valor recebido."),
    ("tesouro-rreo", "Gasto por área da União, estados e cidades", "Tesouro Nacional — SICONFI (RREO)", "https://apidatalake.tesouro.gov.br/ords/siconfi/tt/entes", "api", "JSON", "bimestral", "União, estados e cidades maiores", "2015 a agosto de 2026", COPIA, "oficial", "gastos", "Até 2016 a coluna do relatório tem outro nome: por isso a União aparecia zerada em 2015 e 2016 (corrigido na V2)."),
    ("tesouro-dca", "Contas anuais das prefeituras", "Tesouro Nacional — SICONFI (DCA)", "https://apidatalake.tesouro.gov.br/ords/siconfi/tt/extrato_entregas?id_ente=3550308&an_referencia=2025", "api", "JSON", "anual", "municípios que entregaram", "2025", HOJE, "oficial", "municipio mapa comparar", "Quem não entregou a declaração fica sem dado."),
    ("tesouro-transf", "Transferências aos municípios", "Tesouro Nacional", "https://www.tesourotransparente.gov.br/ckan/dataset/transferencias-constitucionais-para-municipios", "arquivo", "CSV", "mensal", "5.570 municípios", "2025 e janeiro a setembro de 2026", HOJE, "oficial", "municipio dinheiro mapa", "2024 ficou de fora: cinco arquivos vêm sem o 3º decêndio e setembro vem sem a vírgula dos centavos."),
    ("tesouro-capag", "Capacidade de pagamento (CAPAG)", "Tesouro Nacional", "https://www.tesourotransparente.gov.br/temas/estados-e-municipios/capacidade-de-pagamento-capag", "arquivo", "XLSX", "anual", "5.570 municípios", "2025", COPIA, "oficial", "dividas", ""),
    ("receita-uf", "Arrecadação federal por estado", "Receita Federal", "https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/relatorios/arrecadacao-federal", "arquivo", "CSV", "mensal", "27 estados", "2015 a 2026", COPIA, "oficial", "arrecadacao", "O tributo conta onde fica a sede da empresa."),
    ("receita-cnpj", "Cadastro de empresas (CNPJ) e recuperação judicial", "Receita Federal", "https://dados.gov.br/dados/conjuntos-dados/cadastro-nacional-da-pessoa-juridica---cnpj", "arquivo", "CSV (zip)", "mensal", "todas as empresas", "outubro de 2026", COPIA, "oficial", "empresas dividas", ""),
    ("pgfn", "Dívida ativa da União", "PGFN", "https://www.gov.br/pgfn/pt-br/assuntos/divida-ativa-da-uniao/transparencia-fiscal-1/dados-abertos", "arquivo", "CSV (zip)", "trimestral", "300 maiores devedoras", "3º trimestre de 2026", COPIA, "oficial", "dividas investigar", "O índice de empresas usa só as 300 maiores devedoras e as 300 de maior capital."),
    ("cgu-orcamento", "Orçamento da União por órgão", "Portal da Transparência (CGU)", "https://portaldatransparencia.gov.br/download-de-dados/orcamento-despesa", "arquivo", "CSV (zip)", "diária", "38 órgãos superiores", "2014 a outubro de 2026", COPIA, "oficial", "orgaos dinheiro", "A coluna de liquidação não veio na coleta: aparece como indisponível, não como zero."),
    ("cgu-emendas", "Emendas parlamentares", "Portal da Transparência (CGU)", "https://portaldatransparencia.gov.br/download-de-dados/emendas-parlamentares", "arquivo", "CSV (zip)", "diária", "Brasil e estados", "2014 a 2026", COPIA, "oficial", "dividas", ""),
    ("transferegov", "Transferências especiais (emendas Pix)", "Transferegov — Ministério da Gestão", "https://api.transferegov.gestao.gov.br/transferenciasespeciais/programa_especial?limit=1", "api", "JSON", "diária", "57.827 planos de ação", "2020 a dezembro de 2026", HOJE, "oficial", "dinheiro municipio", "O dado bancário do beneficiário existe na fonte e não é guardado aqui."),
    ("cgu-sancoes", "Empresas punidas (CEIS e CNEP)", "Portal da Transparência (CGU)", "https://portaldatransparencia.gov.br/download-de-dados/ceis", "arquivo", "CSV (zip)", "diária", "pessoas jurídicas", "23/12/2026", HOJE, "oficial", "escandalos investigar", "A sanção pode valer só para o órgão que a aplicou."),
    ("cgu-social", "Bolsa Família e BPC por município", "Portal da Transparência (CGU)", "https://portaldatransparencia.gov.br/download-de-dados/novo-bolsa-familia", "arquivo", "CSV (zip)", "mensal", "municípios", "setembro de 2026", COPIA, "oficial", "social", "Só somas: nomes e CPF são descartados na leitura."),
    ("cgu-viagens", "Viagens, cartão e servidores", "Portal da Transparência (CGU)", "https://portaldatransparencia.gov.br/download-de-dados/viagens", "arquivo", "CSV (zip)", "mensal", "órgãos federais", "até outubro de 2026", COPIA, "oficial", "orgaos gastos", ""),
    ("pncp", "Contratos públicos", "Portal Nacional de Contratações Públicas", "https://pncp.gov.br/api/consulta/v1/contratos?dataInicial=20261201&dataFinal=20261201&pagina=1&tamanhoPagina=10", "api", "JSON", "contínua", "parte dos contratos do país", "até outubro de 2026", COPIA, "oficial", "empresas investigar", "Na cópia ficam os 3 mil contratos de maior valor e os 3 mil mais novos."),
    ("obrasgov", "Obras com dinheiro federal", "ObrasGov.br — Ministério da Gestão", "https://api.obrasgov.gestao.gov.br/obrasgov/api/projeto-investimento?pagina=0&tamanhoDaPagina=1", "api", "JSON", "contínua", "81.401 obras", "até outubro de 2026", COPIA, "oficial", "obras", "Há valores digitados a mais na origem: aparecem como \"a conferir\" e ficam fora das somas."),
    ("camara", "Deputados, projetos, votações e cota parlamentar", "Câmara dos Deputados", "https://dadosabertos.camara.leg.br/api/v2/deputados?itens=1", "api", "JSON e CSV", "diária", "todos os deputados", "até 23/12/2026", HOJE, "oficial", "pessoas leis", "Votação simbólica não tem voto individual."),
    ("senado", "Senadores, matérias, votações e cota (CEAPS)", "Senado Federal", "https://legis.senado.leg.br/dadosabertos/senador/lista/atual.json", "api", "JSON e CSV", "diária", "todos os senadores", "até 23/12/2026", HOJE, "oficial", "pessoas leis", "Votação secreta: só o placar oficial."),
    ("tse", "Eleições, candidatos, bens e contas de campanha", "Tribunal Superior Eleitoral", "https://dadosabertos.tse.jus.br/", "arquivo", "CSV (zip)", "a cada eleição", "Brasil inteiro", "1994 a 2026", COPIA, "oficial", "eleicoes gestoes", "2002 marca todos os candidatos como eleitos; CPF nunca é guardado."),
    ("ms-saude", "Unidades de saúde, leitos e Mais Médicos", "Ministério da Saúde", "https://apidadosabertos.saude.gov.br/", "api", "JSON", "mensal", "municípios", "setembro de 2026", COPIA, "oficial", "saude", "Leito existente não é leito vago."),
    ("datasus", "Mortes, internações, dengue e vacinas", "DATASUS — TabNet", "http://tabnet.datasus.gov.br/cgi/tabcgi.exe?sim/cnv/obt10uf.def", "painel", "HTML/PRN", "mensal a anual", "27 estados", "mortes 2024, internações 2025, vacinas 2022", COPIA, "oficial", "saude", "Vacinação de 2023 em diante só existe em painel, sem arquivo aberto."),
    ("inep-ideb", "IDEB por estado e escola", "INEP", "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados", "arquivo", "XLSX (zip)", "a cada 2 anos", "27 estados", "2005 a 2025", HOJE, "oficial", "ensino", "O número do Brasil para 2025 ainda não saiu em planilha."),
    ("inep-censo", "Escolas, matrículas e professores", "INEP — Censo Escolar", "https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados/censo-escolar", "arquivo", "CSV (zip)", "anual", "todas as escolas (somas)", "2024", HOJE, "oficial", "ensino", ""),
    ("inep-igc", "Nota das faculdades (IGC)", "INEP", "https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos", "arquivo", "XLSX", "anual", "2.101 instituições", "2023", HOJE, "oficial", "ensino", "A nota é da instituição, não do município."),
    ("sinesp", "Crimes registrados por estado", "Ministério da Justiça — Sinesp VDE", "https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica/estatistica", "arquivo", "XLSX", "mensal", "27 estados", "2015 a 2026", HOJE, "oficial", "seguranca roubos", "Registro policial: crime não denunciado não aparece."),
    ("sisdepen", "Presos e vagas", "Senappen — Sisdepen", "https://www.gov.br/senappen/pt-br/servicos/sisdepen", "arquivo", "CSV", "semestral", "27 estados", "2025", HOJE, "oficial", "seguranca", ""),
    ("prf", "Acidentes em rodovias federais", "Polícia Rodoviária Federal", "https://www.gov.br/prf/pt-br/acesso-a-informacao/dados-abertos/dados-abertos-da-prf", "arquivo", "CSV", "mensal", "rodovias federais", "até agosto de 2026", COPIA, "oficial", "catastrofes", "Não inclui rodovias estaduais nem ruas."),
    ("inpe-prodes", "Desmatamento por estado, bioma e município", "INPE — TerraBrasilis (PRODES)", "https://terrabrasilis.dpi.inpe.br/business/api/v1/download/all", "arquivo", "Shapefile", "anual", "6 biomas", "2016 a 2025 (ano a ano em todos os biomas)", "2026-11-18", "oficial", "ambiente mapa", "Só os anos que todos os biomas já fecharam entram na soma do país."),
    ("mapbiomas-agua", "Superfície de água", "MapBiomas Água", "https://brasil.mapbiomas.org/", "arquivo", "XLSX", "anual", "5.570 municípios", "1985 a 2025", "2026-11-17", "oficial", "ambiente", "É área, não o comprimento dos rios."),
    ("mma-especies", "Animais e plantas ameaçados", "Ministério do Meio Ambiente", "https://dados.mma.gov.br/dataset/especies-ameacadas", "arquivo", "CSV", "eventual", "5.034 espécies", "listas de 2026", "2026-11-22", "oficial", "ambiente", "Onde vivem: registros do GBIF, que refletem onde há mais observação."),
    ("anp", "Preço dos combustíveis", "ANP", "https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/serie-historica-de-precos-de-combustiveis", "arquivo", "CSV (zip)", "semestral", "27 estados", "junho de 2026", COPIA, "oficial", "social", ""),
    ("anatel", "Internet fixa por estado", "Anatel", "https://dados.gov.br/dados/conjuntos-dados/acessos---banda-larga-fixa", "arquivo", "CSV (zip)", "mensal", "27 estados", "agosto de 2026", COPIA, "oficial", "social", ""),
    ("aneel", "Tarifas de energia e multas", "ANEEL", "https://dadosabertos.aneel.gov.br/", "api", "CSV (CKAN)", "mensal", "103 distribuidoras", "outubro de 2026", COPIA, "oficial", "indicadores multas", ""),
    ("multas-ag", "Multas de ANAC, ANS, ANP e ANTT", "Agências reguladoras", "https://dados.antt.gov.br/", "arquivo", "CSV e XLSX", "mensal a anual", "empresas com CNPJ", "2016 a 2026, conforme a agência", "2026-12-16", "oficial", "multas", "Valores de agências diferentes não são somados: cada uma informa um momento da multa."),
    ("cvm", "Balanço das companhias abertas", "CVM", "https://dados.cvm.gov.br/dados/CIA_ABERTA/", "arquivo", "CSV (zip)", "trimestral", "643 companhias", "2025", "2026-11-10", "oficial", "empresas investigar", "Só empresas com ações ou títulos no mercado publicam faturamento."),
    ("comex", "Exportações e importações por estado", "Comex Stat — MDIC", "https://api-comexstat.mdic.gov.br/tables/countries", "api", "JSON", "mensal", "27 estados", "2016 a novembro de 2026", HOJE, "oficial", "comparar mapa", ""),
    ("cnj", "Processos e fila dos tribunais", "CNJ — Justiça em Números", "https://www.cnj.jus.br/pesquisas-judiciarias/justica-em-numeros/", "arquivo", "CSV (zip)", "anual", "99 tribunais", "até 2025", HOJE, "oficial", "leis", ""),
    ("tcu", "Inabilitados e contas irregulares", "Tribunal de Contas da União", "https://dados-abertos.apps.tcu.gov.br/", "api", "JSON", "contínua", "totais por estado", "outubro de 2026", COPIA, "oficial", "escandalos", "Só totais: nome e CPF não são guardados."),
    ("dou", "Concursos no Diário Oficial", "Imprensa Nacional", "https://www.in.gov.br/consulta", "painel", "HTML/JSON", "diária", "atos federais", "novembro de 2026", "2026-11-12", "oficial", "concursos", ""),
    ("rais", "Salários por profissão", "Ministério do Trabalho — RAIS", "http://pdet.mte.gov.br/microdados-rais-e-caged", "arquivo", "7z (FTP)", "anual", "50,5 milhões de vínculos", "2024 e 2025", "2026-11-10", "oficial", "profissoes", "Só trabalho com vínculo formal."),
    ("pesquisas", "Projetos de pesquisa (FINEP, FAPERJ, FAPEMIG, INT)", "Agências de fomento", "https://download.finep.gov.br/Contratacao.xlsx", "arquivo", "XLSX e HTML", "trimestral a anual", "42.599 projetos", "2002 a 2026", "2026-11-25", "oficial", "pesquisas", "CNPq, CAPES e FAPESP não têm lista aberta alcançável."),
    ("gasto-brasil", "Impostômetro e Gasto Brasil", "ACSP e CACB", "https://gastobrasil.com.br/api/trpc/counters.spending", "api", "JSON", "contínua", "Brasil", "23/12/2026", HOJE, "estimado", "inicio", "Entidades privadas, com critério próprio. Não é conta oficial do Tesouro."),
    ("noticias", "Notícias de política, economia e segurança", "Veículos de imprensa (RSS)", "https://agenciabrasil.ebc.com.br/rss/politica/feed.xml", "arquivo", "RSS", "contínua", "13 veículos", "até 23/12/2026", HOJE, "validacao", "noticias", "Reprodução do título e resumo; o conteúdo é do veículo."),
]
# fontes estudadas que ainda não entram: id, nome, instituição, link, situação, motivo
FALTAM = [
    ("caged-mun", "Emprego formal mês a mês por cidade", "Ministério do Trabalho — Novo CAGED", "http://pdet.mte.gov.br/novo-caged", "preparada", "O coletor lê os microdados por estado; o servidor é só FTP e fica fora do ar com frequência."),
    ("despesa-fav", "Pagamentos da União por favorecido", "Portal da Transparência (CGU)", "https://portaldatransparencia.gov.br/api-de-dados", "exige chave", "A consulta por empresa precisa da chave gratuita de API do Portal, que só o dono do projeto pode pedir."),
    ("siops", "Orçamento da saúde (SIOPS)", "Ministério da Saúde", "https://www.gov.br/saude/pt-br/acesso-a-informacao/siops", "bloqueada", "O site recusa acesso automático. O mínimo constitucional vem do SICONFI."),
    ("lexml", "Leis estaduais (LexML)", "Senado Federal", "https://www.lexml.gov.br/", "bloqueada", "Recusa acesso de fora do Brasil e de robôs."),
    ("datajud", "Processos por nome", "CNJ — DataJud", "https://www.cnj.jus.br/sistemas/datajud/", "sem dado aberto", "A API pública não traz o nome das partes. Nenhum processo é ligado a pessoa por semelhança de nome."),
    ("diarios", "Diários oficiais municipais", "Querido Diário", "https://queridodiario.ok.org.br/", "instável", "O serviço ficou fora do ar nas últimas tentativas; o conector volta a tentar."),
    ("cbs-ibs", "Arrecadação de CBS e IBS", "Receita Federal e Comitê Gestor do IBS", "https://www.cgibs.gov.br/", "aguardando a fonte", "Nenhum valor foi publicado. Os portais são conferidos e nada é estimado."),
    ("pesq-eleitoral", "Pesquisas de opinião registradas", "TSE — PesqEle", "https://www.tse.jus.br/eleicoes/pesquisa-eleitorais", "não iniciada", "O registro traz a metodologia, não o resultado em formato aberto. Pesquisa de opinião não é indicador oficial."),
    ("bndes", "Operações de crédito do BNDES", "BNDES", "https://dadosabertos.bndes.gov.br/", "não iniciada", "Existe arquivo aberto com CNPJ; é a próxima candidata para a ficha das empresas."),
    ("mapa-oscs", "Organizações da sociedade civil", "IPEA — Mapa das OSCs", "https://mapaosc.ipea.gov.br/", "não iniciada", "Traria parcerias com ONGs, ligadas por CNPJ."),
]


def testar(link: str) -> dict:
    import httpx
    t = time.time()
    r = {"em": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes")}
    try:
        with httpx.Client(timeout=25, follow_redirects=True, headers={"User-Agent": "Mozilla/5.0 (compatible; verificador-de-links)"}) as c, c.stream("GET", link) as x:
            n = 0
            for b in x.iter_bytes():
                n += len(b)
                if n > 4000:
                    break
            r.update(http=x.status_code, ms=int((time.time() - t) * 1000), ok=x.status_code < 400 and n > 0)
    except httpx.HTTPError as e:
        r.update(http=None, ms=int((time.time() - t) * 1000), ok=False, erro=type(e).__name__)
    return r


def main() -> None:
    f = Path(sys.argv[1]) / "fontes_status.json"
    h = json.loads(f.read_text("utf-8")) if f.exists() else {}
    alvos = [(x[0], x[3]) for x in (*C, *FALTAM)]
    with ThreadPoolExecutor(12) as ex:
        for (i, _), r in zip(alvos, ex.map(lambda a: testar(a[1]), alvos)):
            h.setdefault(i, []).append(r)
            h[i] = h[i][-60:]           # histórico das últimas 60 verificações
            if not r["ok"]:
                print("sem resposta:", i, r)
    f.write_text(json.dumps(h, ensure_ascii=False), "utf-8")
    print(sum(v[-1]["ok"] for v in h.values()), "de", len(h), "responderam")


if __name__ == "__main__":
    main()
