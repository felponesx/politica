"""Catálogo único de indicadores (estados e municípios): alimenta comparador, mapa nacional, municípios, assistente e exportação.

Cada indicador diz o que mede, a unidade, o período, a fonte com link, como foi calculado e a classe do dado:
  oficial = número como a fonte publica; consolidado = soma/divisão feita aqui sobre dados oficiais; estimado = a fonte ou a
  conta usa estimativa; historico = último dado existente é antigo. Falta de dado é None (nunca zero).
"""
from __future__ import annotations

from collections import defaultdict
from pathlib import Path

from .comum import NOME_UF, UFS, arred, ler_gz, norm, salvar
from .gerar_transferencias import TIPOS

IBGE = ["IBGE", "https://sidra.ibge.gov.br/"]
SICONFI = ["Tesouro Nacional — SICONFI", "https://siconfi.tesouro.gov.br/"]
TESOURO = ["Tesouro Nacional — transferências constitucionais", "https://www.tesourotransparente.gov.br/ckan/dataset/transferencias-constitucionais-para-municipios"]
MS = ["Ministério da Saúde", "https://dadosabertos.saude.gov.br/"]
DATASUS = ["DATASUS (TabNet)", "https://datasus.saude.gov.br/informacoes-de-saude-tabnet/"]
CGU = ["Portal da Transparência (CGU)", "https://portaldatransparencia.gov.br/download-de-dados"]
TRANSF = ["Transferegov", "https://api.transferegov.gestao.gov.br/transferenciasespeciais/"]
INPE = ["INPE — TerraBrasilis (PRODES)", "https://terrabrasilis.dpi.inpe.br/"]
MDIC = ["Comex Stat (MDIC)", "https://comexstat.mdic.gov.br/"]
RFB = ["Receita Federal", "https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/relatorios/arrecadacao-federal"]


class Catalogo:
    def __init__(self):
        self.ind, self.uf, self.br, self.serie, self.mun = [], {}, {}, {}, {}

    def add(self, id, nome, grupo, un, desc, fonte, periodo, *, uf=None, br=None, mun=None, serie=None, classe="oficial", metodo="", pior=0, por="", dec=None, limite=""):
        """uf = {UF: v}; mun = {ibge: v}; serie = {"anos": [...], "uf": {UF: [...]}, "br": [...]}; pior=1 quando valor alto é ruim."""
        d = {"id": id, "nome": nome, "grupo": grupo, "un": un, "desc": desc, "fonte": fonte[0], "link": fonte[1], "periodo": periodo, "classe": classe}
        if metodo:
            d["metodo"] = metodo
        if limite:
            d["limite"] = limite
        if pior:
            d["pior"] = pior
        if por:
            d["por"] = por          # indicador irmão por habitante / absoluto
        if dec is not None:
            d["dec"] = dec
        if uf:
            self.uf[id] = {k: v for k, v in uf.items() if v is not None}
            d["n_uf"] = len(self.uf[id])
        if br is not None:
            self.br[id] = br
        if mun:
            self.mun[id] = {k: v for k, v in mun.items() if v is not None}
            d["n_mun"] = len(self.mun[id])
        if serie:
            self.serie[id] = serie
        self.ind.append(d)


def _serie_uf(d: dict, fator=1, n=2) -> dict:
    """{UF: {ano: v}} → anos em ordem e listas alinhadas (None onde falta)."""
    anos = sorted({a for v in d.values() for a in v})
    return {"anos": anos, "uf": {u: [None if v.get(a) is None else arred(v[a] * fator, n) for a in anos] for u, v in d.items()}}


def por(a: dict, b: dict, fator=1.0, n=2) -> dict:
    return {k: arred(v / b[k] * fator, n) for k, v in a.items() if v is not None and b.get(k)}


def uniao(C, cache: Path) -> dict:
    """Gasto da União: série oficial, com 2015 e 2016 relidos e o refinanciamento da dívida separado em 2022."""
    ev = {str(x["ano"]): x["liquidado"] or None for x in C["/gastos/evolucao?esfera=U"]}
    ev["2015"], ev["2016"] = 1683101452816.31, 1892458586045.49
    # RREO Anexo 02, 6º bimestre de 2022: subfunções 843 e 844 dentro de Encargos Especiais
    sep = cache / "uniao2022.json.gz"
    ref = ler_gz(sep)["refinanciamento_liquidado"] if sep.exists() else None
    return {"serie": ev, "refinanciamento_2022": ref}


def montar(C, cache: Path, M, transf: dict, pix: dict, dca: dict, novos: dict) -> Catalogo:
    K = Catalogo()
    mun = {m["id"]: m for m in M.lista}
    pop_m = {i: m["pop"] for i, m in mun.items() if m["pop"]}
    est = C["/mapa/estados"]["estados"]
    pop = {u: est[u]["pop"] for u in UFS}
    BR = sum(pop.values())
    som = lambda d: arred(sum(v for v in d.values() if v is not None))
    uf_de = lambda d: _agrega(d, mun)
    ano_pop = "2026"

    # ---------- População e economia
    G = "População e economia"
    K.add("pop", "População", G, "int", "Moradores estimados pelo IBGE.", IBGE, ano_pop, uf={u: int(v) for u, v in pop.items()}, br=int(BR), mun=pop_m, classe="estimado",
          metodo="Estimativa anual da população do IBGE.")
    hist = {k: C["/historico-estados"][k] for k in ("arrecadacao", "repasses", "divida")}
    pib_h = defaultdict(dict)
    for x in C["/indicadores"]:
        if x["nome"] == "pib" and x["uf"] in pop and x["valor"]:
            pib_h[x["uf"]][str(x["ano"])] = x["valor"] * 1000
    pib = {u: v[max(v)] for u, v in pib_h.items()}
    ano_pib = max(a for v in pib_h.values() for a in v)
    pib_m = {i: m["pib"] for i, m in mun.items() if m.get("pib")}
    K.add("pib", "PIB", G, "brl", "Tudo o que foi produzido no lugar em um ano, em valores do próprio ano.", IBGE, ano_pib, uf=pib, br=som(pib), mun=pib_m, por="pib_hab", serie=_serie_uf(pib_h, 1, 0))
    K.add("pib_hab", "PIB por habitante", G, "brl", "PIB dividido pela população. Não é a renda de cada pessoa.", IBGE, ano_pib, uf=por(pib, pop), br=arred(som(pib) / BR), mun=por(pib_m, pop_m), classe="consolidado",
          metodo=f"PIB de {ano_pib} ÷ população estimada de {ano_pop}.", limite="Os anos do PIB e da população são diferentes.")
    T = C["/trabalho"]["estados"]
    K.add("desemprego", "Desemprego", G, "pct", "Parte da força de trabalho que está sem emprego e procurou vaga.", ["IBGE — PNAD Contínua", "https://sidra.ibge.gov.br/tabela/4099"], _tri(T["SP"]["desocupacao_trimestre"]),
          uf={u: T[u]["desocupacao"] for u in UFS}, pior=1, dec=1, serie=_tri_serie(T, "desocupacao_serie"), limite="Pesquisa por amostra: em estados pequenos o número oscila mais.")
    K.add("renda", "Rendimento médio do trabalho", G, "brl", "Quanto ganha por mês, em média, quem trabalha (rendimento real habitual).", ["IBGE — PNAD Contínua", "https://sidra.ibge.gov.br/tabela/5436"],
          _tri(T["SP"]["rendimento_trimestre"]), uf={u: T[u]["rendimento"] for u in UFS}, dec=0, serie=_tri_serie(T, "rendimento_serie", 0))
    cx = ler_gz(cache / "comex.json.gz")
    for sent, nome in (("export", "Exportações"), ("import", "Importações")):
        s = defaultdict(dict)
        for x in cx[f"{sent}:2016-01:2025-12"]:
            if x["state"] in NOME_UF:
                s[NOME_UF[x["state"]]][x["year"]] = float(x["metricFOB"])
        K.add(sent, nome, G, "usd", f"Valor das {nome.lower()} do estado, em dólares (FOB).", MDIC, "2025", uf={u: v.get("2025") for u, v in s.items()}, br=som({u: v.get("2025") for u, v in s.items()}),
              serie=_serie_uf(s, 1, 0), limite="O estado é o de origem do produto na exportação e o do importador na importação.")
    idh = defaultdict(dict)
    idh_uf = defaultdict(dict)
    cod_uf = {"11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO", "21": "MA", "22": "PI", "23": "CE", "24": "RN", "25": "PB", "26": "PE", "27": "AL", "28": "SE", "29": "BA",
              "31": "MG", "32": "ES", "33": "RJ", "35": "SP", "41": "PR", "42": "SC", "43": "RS", "50": "MS", "51": "MT", "52": "GO", "53": "DF"}
    br_idh = {}
    for x in ler_gz(cache / "idhm.json.gz"):
        a = x["VALDATA"][:4]
        if x["NIVNOME"] == "Municípios":
            idh[str(x["TERCODIGO"])][a] = x["VALVALOR"]
        elif x["NIVNOME"] == "Estados":
            idh_uf[cod_uf[str(x["TERCODIGO"]).zfill(2)[:2]]][a] = x["VALVALOR"]
        else:
            br_idh[a] = x["VALVALOR"]
    K.add("idhm", "IDHM", G, "idx", "Índice de Desenvolvimento Humano Municipal: junta renda, educação e vida longa, de 0 a 1.", ["Atlas do Desenvolvimento Humano (IPEA/PNUD/FJP)", "https://www.ipeadata.gov.br/"], "2010",
          uf={u: v.get("2010") for u, v in idh_uf.items()}, br=br_idh.get("2010"), mun={i: v.get("2010") for i, v in idh.items()}, classe="historico", dec=3, serie=_serie_uf(idh_uf, 1, 3),
          limite="O último cálculo para todos os municípios é do Censo de 2010. Não serve como retrato de hoje.")

    # ---------- Contas públicas
    G = "Contas públicas"
    ev = {u: {str(x["ano"]): (x["liquidado"] or None) for x in C[f"/gastos/evolucao?esfera=E&uf={u}"] or []} for u in UFS}
    ano = "2025"
    g = {u: v.get(ano) for u, v in ev.items()}
    comp = {u: {a: x for a, x in v.items() if a != "2026"} for u, v in ev.items()}
    K.add("gasto_est", "Gasto do governo estadual", G, "brl", "Despesa liquidada pelo governo do estado no ano (serviço entregue e reconhecido, pago ou a pagar).", SICONFI, ano, uf=g, br=som(g), por="gasto_est_hab", serie=_serie_uf(comp, 1, 0),
          metodo="RREO Anexo 02, 6º bimestre. Só o governo do estado; não inclui as prefeituras.", limite="Valores do próprio ano, sem corrigir a inflação (há a opção de corrigir pelo IPCA).")
    K.add("gasto_est_hab", "Gasto estadual por habitante", G, "brl", "Despesa liquidada do governo do estado dividida pela população.", SICONFI, ano, uf=por(g, pop), br=arred(som(g) / BR), classe="consolidado", metodo="Gasto de 2025 ÷ população de 2026.",
          serie=_serie_uf({u: {a: x / pop[u] for a, x in v.items() if x} for u, v in comp.items()}))
    fun = {u: {f["funcao"]: f["liquidado"] for f in (C[f"/gastos/funcao?ano=2025&esfera=E&uf={u}"] or {}).get("funcoes", [])} for u in UFS}
    for i, nome, chave in (("educacao", "Educação", "Educação"), ("saude", "Saúde", "Saúde"), ("seguranca", "Segurança pública", "Segurança Pública")):
        v = {u: fun[u].get(chave) for u in UFS}
        K.add(f"gasto_{i}_hab", f"Gasto estadual em {nome.lower()} por habitante", G, "brl", f"Despesa liquidada pelo governo do estado na função {nome}, por morador.", SICONFI, ano, uf=por(v, pop), br=arred(som(v) / BR), classe="consolidado",
              metodo="RREO Anexo 02 ÷ população.", limite="Não inclui o que as prefeituras e a União gastam na mesma área.")
    arr = {u: hist["arrecadacao"]["estados"][u] for u in UFS}
    a25 = {u: v.get("2025") for u, v in arr.items()}
    K.add("arrec", "Tributos federais arrecadados", G, "brl", "Tributos federais recolhidos por contribuintes do estado.", RFB, "2025", uf=a25, br=som(a25), por="arrec_hab", serie=_serie_uf({u: {a: x for a, x in v.items() if a != "2026"} for u, v in arr.items()}, 1, 0),
          limite="A Receita registra o tributo onde fica a sede da empresa: SP, RJ e DF aparecem maiores.")
    K.add("arrec_hab", "Tributos federais por habitante", G, "brl", "Tributos federais recolhidos no estado divididos pela população.", RFB, "2025", uf=por(a25, pop), br=arred(som(a25) / BR), classe="consolidado", metodo="Arrecadação de 2025 ÷ população de 2026.",
          limite="A Receita registra o tributo onde fica a sede da empresa.")
    rep = {u: hist["repasses"]["estados"][u] for u in UFS}
    r25 = {u: v.get("2025") for u, v in rep.items()}
    K.add("rep_est", "Repasses ao governo estadual", G, "brl", "Transferências constitucionais e legais recebidas pelo governo do estado (FPE, Fundeb, royalties e outras).", TESOURO, "2025", uf=r25, br=som(r25), serie=_serie_uf({u: {a: x for a, x in v.items() if a != "2026"} for u, v in rep.items()}, 1, 0),
          limite="O Fundeb inclui parte de impostos estaduais que volta ao próprio estado.")
    fed = TIPOS[:5]
    tm = {i: arred(sum(a["2025"].get(t, 0) for t in fed)) for i, a in transf["mun"].items() if "2025" in a}
    tm26 = {i: arred(sum(a["2026"].get(t, 0) for t in fed)) for i, a in transf["mun"].items() if "2026" in a}
    K.add("transf_mun", "Transferências federais às prefeituras", G, "brl", "FPM, parte federal do Fundeb, royalties, ITR e outras transferências obrigatórias da União às prefeituras.", TESOURO, "2025", uf=uf_de(tm), br=som(tm), mun=tm, por="transf_hab", classe="consolidado",
          metodo="Soma dos 12 meses de 2025. O FPM já vem sem a parte que vai para o Fundeb, e essa parte não é somada de novo. Fundeb vindo de ICMS, IPVA e ITCMD fica fora, por ser imposto estadual.")
    K.add("transf_hab", "Transferências federais por habitante", G, "brl", "Transferências obrigatórias da União à prefeitura, por morador.", TESOURO, "2025", uf=por(uf_de(tm), pop), br=arred(som(tm) / BR), mun=por(tm, pop_m), classe="consolidado", metodo="Transferências de 2025 ÷ população de 2026.",
          limite="Cidades pequenas têm FPM mínimo e cidades com petróleo têm royalties: por isso o valor por morador pode ser muito alto.")
    K.add("transf_2026", "Transferências federais às prefeituras em 2026", G, "brl", "As mesmas transferências, de janeiro a setembro de 2026.", TESOURO, "jan–set 2026", uf=uf_de(tm26), br=som(tm26), mun=tm26, classe="consolidado", metodo="Soma de janeiro a setembro de 2026.", limite="Ano incompleto: não compare com 2025 inteiro.")
    dv = {u: est[u].get("divida") for u in UFS}
    K.add("divida", "Dívida do governo estadual", G, "brl", "Dívida consolidada do governo do estado no fim do ano.", SICONFI, "3º quadrimestre de 2025", uf=dv, br=som(dv), pior=1, por="divida_hab",
          serie=_serie_uf({u: {a[:4]: x for a, x in v.items() if a.endswith(".3")} for u, v in hist["divida"]["estados"].items()}, 1, 0))
    K.add("divida_hab", "Dívida estadual por habitante", G, "brl", "Dívida consolidada do governo do estado, por morador.", SICONFI, "3º quadrimestre de 2025", uf=por(dv, pop), br=arred(som(dv) / BR), pior=1, classe="consolidado", metodo="Dívida ÷ população de 2026.")
    if dca:
        for est_id, est_nome, exp in (("empenhada", "empenhada", "reservada para um gasto"), ("paga", "paga", "que saiu do caixa")):
            v = {i: d["tot"].get(est_id) for i, d in dca.items()}
            cob = {u: sum(m["pop"] or 0 for i, m in mun.items() if m["uf"] == u and v.get(i)) / pop[u] for u in UFS}
            uv = {u: x for u, x in uf_de(v).items() if cob[u] >= 0.95}
            K.add(f"desp_{est_id}", f"Despesa {est_nome} da prefeitura", G, "brl", f"Despesa do município {exp} no ano.", SICONFI, "2025", uf=uv, br=som(v) if sum(cob[u] * pop[u] for u in UFS) / BR >= 0.95 else None, mun=v, classe="oficial", por="desp_hab" if est_id == "paga" else "",
                  metodo="Declaração de Contas Anuais (DCA), Anexo I-E, exceto intraorçamentárias.", limite=f"{len(v):,} municípios entregaram a declaração. A soma do estado só aparece quando quem entregou tem 95% ou mais da população.".replace(",", "."))
        v = {i: d["tot"].get("paga") for i, d in dca.items()}
        K.add("desp_hab", "Gasto da prefeitura por habitante", G, "brl", "Despesa paga pelo município no ano, por morador.", SICONFI, "2025", mun=por(v, pop_m), br=arred(som(v) / sum(pop_m[i] for i in v if i in pop_m)), classe="consolidado", metodo="Despesa paga (DCA 2025) ÷ população de 2026.")
        for i, nome, f in (("edu", "educação", "12"), ("sau", "saúde", "10")):
            v = {k: d["fun"].get(f, [None] * 3)[2] for k, d in dca.items()}
            K.add(f"desp_{i}_hab", f"Gasto da prefeitura em {nome} por habitante", G, "brl", f"Despesa paga pelo município em {nome}, por morador.", SICONFI, "2025", mun=por({k: x for k, x in v.items() if x}, pop_m), classe="consolidado", metodo="DCA 2025, Anexo I-E ÷ população de 2026.")
    pm = {i: d["pago"] for i, d in pix["mun"].items()}
    K.add("pix", "Emendas Pix pagas", G, "brl", "Transferências especiais de emendas parlamentares já pagas ao município, de 2020 a 2026.", TRANSF, "2020–2026", mun=pm, uf={u: d["pago"] for u, d in pix["uf"].items()}, br=pix["resumo"]["total"]["pago"], por="pix_hab",
          metodo="Soma dos documentos hábeis com ordem bancária enviada ao banco. No estado, inclui o que foi para o governo estadual.", limite="Município sem valor não teve plano pago nesta modalidade.")
    K.add("pix_hab", "Emendas Pix por habitante", G, "brl", "Transferências especiais pagas de 2020 a 2026, por morador.", TRANSF, "2020–2026", mun=por({k: v for k, v in pm.items() if v}, pop_m), uf=por({u: d["pago"] for u, d in pix["uf"].items()}, pop), br=arred(pix["resumo"]["total"]["pago"] / BR), classe="consolidado", metodo="Valor pago ÷ população de 2026.")
    nome_uf = {norm(k): v for k, v in NOME_UF.items()}
    em = C["/emendas"]["detalhe"].get("2025", {})
    ufs_em = {nome_uf[norm(k)]: x["pago"] for k, x in (em.get("ufs") or {}).items() if norm(k) in nome_uf}
    if ufs_em:
        K.add("emendas", "Emendas parlamentares pagas", G, "brl", "Todas as emendas ao orçamento da União pagas no ano com destino ao estado.", CGU, "2025", uf=ufs_em, br=som(ufs_em), limite="Emendas de alcance nacional ou para vários estados ficam fora da soma.")
    K.add("contratos", "Contratos publicados no PNCP", G, "int", "Quantos contratos de órgãos do estado (de todas as esferas) foram publicados.", ["Portal Nacional de Contratações Públicas", "https://pncp.gov.br/"], "coleta até out/2026", uf={u: est[u].get("contratos") for u in UFS}, br=sum(est[u].get("contratos") or 0 for u in UFS),
          limite="É a parte que o BRASIL+ coletou, não todos os contratos do país.")
    K.add("obras", "Obras com dinheiro federal", G, "int", "Obras e projetos cadastrados no ObrasGov.", ["ObrasGov.br", "https://www.gov.br/gestao/pt-br/assuntos/obrasgov"], "coleta até out/2026", uf={u: est[u].get("obras") for u in UFS}, br=sum(est[u].get("obras") or 0 for u in UFS))

    # ---------- Saúde
    G, P = "Saúde", C["/saude/painel"]["estados"]
    PB = C["/saude/painel"]["brasil"]
    sm = {}
    for u in UFS:
        for x in (C[f"/saude/municipios?limit=500&uf={u}"] or C[f"/saude/municipios?limit=1000&uf={u}"] or {}).get("itens", []):
            c = str(x["codigo_ibge"])
            sm[c] = x
    seis = {i[:6]: i for i in mun}
    sm = {seis.get(c[:6]): x for c, x in sm.items() if seis.get(c[:6])}
    ms = lambda k: {i: x.get(k) for i, x in sm.items() if x.get(k) is not None}
    def sau(id, nome, chave, un, desc, fonte, periodo, pior=0, dec=1, mk=None, serie=None, limite="", classe="oficial"):
        K.add(id, nome, G, un, desc, fonte, periodo, uf={u: P[u].get(chave) for u in UFS}, br=PB.get(chave), mun=ms(mk) if mk else None, pior=pior, dec=dec, serie=serie, limite=limite, classe=classe)
    sau("leitos", "Leitos de internação por mil habitantes", "leitos_por_mil", "dec", "Leitos existentes (SUS e particulares) para cada mil moradores.", MS, "set/2026", dec=2, mk="leitos_por_mil", limite="Leito cadastrado não quer dizer leito vago. Município sem hospital tem zero de verdade.")
    sau("uti", "Leitos de UTI por 100 mil habitantes", "uti_por_100mil", "dec", "Leitos de terapia intensiva (SUS e particulares).", MS, "set/2026")
    sau("medicos", "Médicos por mil habitantes", "medicos_por_mil", "dec", "Médicos com vínculo cadastrado em estabelecimentos do estado.", DATASUS, "set/2026", dec=2, limite="Um médico que atende em dois estados conta nos dois.")
    sau("tmi", "Mortalidade infantil", "tmi", "dec", "Mortes de crianças com menos de 1 ano para cada mil nascidas vivas.", DATASUS, "2024", pior=1, dec=1, serie=_serie_uf({u: P[u]["tmi_serie"] for u in UFS}))
    sau("mortes", "Mortes por 100 mil habitantes", "mortes_por_100mil", "dec", "Todas as causas, por morador. Estados com mais idosos têm mais mortes.", DATASUS, "2024", pior=1, limite="Taxa bruta, sem ajuste por idade.")
    sau("dengue", "Dengue por 100 mil habitantes", "dengue_por_100mil", "dec", "Casos prováveis de dengue.", DATASUS, "2025", pior=1, serie=_serie_uf({u: P[u]["dengue_serie"] for u in UFS}, 1, 0))
    K.serie.pop("dengue", None)     # a série é de casos, não de taxa: não mistura
    pv = {u: (P[u].get("vacinacao") or {}).get("Tríplice Viral D1") for u in UFS}
    K.add("vacina", "Vacinação: tríplice viral (1ª dose)", G, "pct", "Crianças vacinadas em relação ao público-alvo.", DATASUS, "2022", uf=pv, mun={i: (x.get("vacinacao") or {}).get("Tríplice Viral D1") for i, x in sm.items()}, classe="historico", dec=1, limite="O Ministério não publica arquivo aberto de 2023 em diante.")
    K.add("saude_min", "Impostos aplicados em saúde", G, "pct", "Parte da receita de impostos aplicada em saúde. O mínimo é 12% para estados e 15% para municípios.", SICONFI, "2025", uf={u: P[u].get("saude_minimo_pct") for u in UFS}, mun=ms("saude_minimo_pct"), dec=1)

    # ---------- Social e saneamento
    G, S = "Social e saneamento", C["/social"]
    ms_ = S["brasil"]["bolsa"]["mes"]
    mes_s = f"{ms_[4:]}/{ms_[:4]}"
    so = {}
    for u in UFS:
        for x in (C[f"/social/municipios?limit=500&uf={u}"] or C[f"/social/municipios?limit=1000&uf={u}"] or {}).get("itens", []):
            so[str(x["codigo_ibge"])] = x
    K.add("bolsa", "Bolsa Família: famílias por 100 habitantes", G, "dec", "Parcelas pagas no mês para cada 100 moradores.", CGU, mes_s, uf={u: S["estados"][u]["bolsa"]["por_100_hab"] for u in UFS}, br=S["brasil"]["bolsa"]["por_100_hab"], mun={i: x["bolsa_por_100_hab"] for i, x in so.items() if i in mun and x.get("populacao")}, dec=1)
    K.add("bpc", "BPC: beneficiários por 100 habitantes", G, "dec", "Benefício de Prestação Continuada (idosos e pessoas com deficiência de baixa renda).", CGU, mes_s, uf={u: S["estados"][u]["bpc"]["por_100_hab"] for u in UFS}, br=S["brasil"]["bpc"]["por_100_hab"], mun={i: x["bpc_por_100_hab"] for i, x in so.items() if i in mun and x.get("populacao")}, dec=1)
    san = C["/saneamento"]["por_uf"]
    for k, nome, desc in (("agua", "Água encanada", "Moradores em casas ligadas à rede geral de água."), ("esgoto", "Esgoto ligado à rede", "Moradores em casas com rede de esgoto ou fossa ligada à rede."), ("lixo", "Coleta de lixo", "Moradores em casas com coleta de lixo.")):
        K.add(k, nome, G, "pct", desc, ["IBGE — Censo 2022", "https://censo2022.ibge.gov.br/"], "2022", uf={u: san[u][k]["pct"] for u in UFS}, dec=1)
    K.add("internet", "Internet fixa por 100 habitantes", G, "dec", "Acessos de banda larga fixa para cada 100 moradores.", ["Anatel", "https://dados.gov.br/dados/conjuntos-dados/acessos---banda-larga-fixa"], "ago/2026", uf={u: T[u].get("internet100") for u in UFS}, dec=1)
    K.add("gasolina", "Preço médio da gasolina", G, "brl", "Preço médio por litro nos postos pesquisados.", ["ANP", "https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/serie-historica-de-precos-de-combustiveis"], "jun/2026", uf={u: T[u].get("preco_gasolina") for u in UFS}, pior=1, dec=2)

    # ---------- Educação (relidas do INEP em 23/12/2026)
    ens = (novos.get("/ensino") or {}).get("ideb")
    if ens:
        G, ID = "Educação", ["INEP — IDEB", "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb"]
        for k, nome in (("iniciais", "anos iniciais do fundamental"), ("finais", "anos finais do fundamental"), ("medio", "ensino médio")):
            d = {u: ens["ufs"][u].get(k) or {} for u in UFS}
            K.add(f"ideb_{k}", f"IDEB, {nome}", G, "dec", "Nota de 0 a 10 que junta aprendizado (Saeb) e aprovação.", ID, "2025", uf={u: v.get("2025") for u, v in d.items()}, br=(ens["brasil"].get(k) or {}).get("2025"), dec=1, serie=_serie_uf(d, 1, 1))
    # ---------- Segurança
    seg = novos.get("/seguranca")
    if seg:
        G, FB = "Segurança", ["Sinesp (Ministério da Justiça)", "https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica/estatistica"]
        H = {a: v for a, v in seg["historico"]["ocorrencias"].items() if v["meses"] == 12}
        ser = lambda k: {u: {a: (v["estados"].get(u) or {}).get(k) for a, v in H.items()} for u in UFS}
        r = seg["referencias"]["ocorrencias"]
        per = f"{r['de'][5:]}/{r['de'][:4]} a {r['ate'][5:]}/{r['ate'][:4]}"
        for k, nome, desc in (("homicidio_doloso", "Homicídios dolosos", "Mortes intencionais registradas pela polícia."), ("roubo_veiculo", "Roubos de veículos", "Veículos levados com violência ou ameaça."), ("feminicidio", "Feminicídios", "Mortes de mulheres por serem mulheres."), ("mortes_intervencao", "Mortes por intervenção policial", "Mortes em ações das polícias.")):
            v = {u: ((seg["estados"].get(u) or {}).get("ocorrencias") or {}).get(k) for u in UFS}
            if sum(1 for x in v.values() if x is not None) < 20:
                continue
            h = {u: {a: x / pop[u] * 1e5 for a, x in s.items() if x is not None} for u, s in ser(k).items()}
            K.add(k, f"{nome} por 100 mil habitantes", G, "dec", desc, FB, per, uf=por(v, pop, 1e5), br=arred(sum(x for x in v.values() if x) / sum(pop[u] for u, x in v.items() if x is not None) * 1e5), pior=1, dec=1, classe="consolidado",
                  metodo="Registros dos últimos 12 meses publicados ÷ população de 2026. A série histórica usa a mesma população em todos os anos.", limite="Registro policial: crimes não denunciados não aparecem, e cada estado registra do seu jeito.", serie=_serie_uf(h) if any(h.values()) else None)

    # ---------- Meio ambiente
    G, A = "Meio ambiente", C["/ambiente"]["estados"]
    dm = C["/ambiente/desmatamento-municipios"]["municipios"]
    d25 = {i: v.get("2025") for i, v in dm.items() if i in mun and v.get("2025")}
    anos_ok = [str(a) for a in range(2016, 2026)]
    K.add("desmat", "Desmatamento no ano", G, "km2", "Área de corte raso mapeada por satélite no ano.", INPE, "2025", uf={u: (A.get(u, {}).get("serie") or {}).get("2025") for u in UFS}, br=arred(sum((A.get(u, {}).get("serie") or {}).get("2025") or 0 for u in UFS)), mun=d25, pior=1, dec=1,
          serie=_serie_uf({u: {a: (A.get(u, {}).get("serie") or {}).get(a) for a in anos_ok} for u in UFS}), limite="Só os anos que todos os biomas já fecharam. Município sem valor não teve corte raso mapeado.")
    ag = C["/ambiente/agua/municipios"]
    wm = {i: arred(v["v"][-1] / 100, 2) for i, v in ag["municipios"].items() if i in mun}
    ae = C["/ambiente/agua"]
    aguaS = {"anos": ae["anos"][-20:], "uf": {u: [arred(ae["estados"][u]["ha"][a] / 100, 1) for a in ae["anos"][-20:]] for u in UFS}}
    K.add("agua_sup", "Superfície de água", G, "km2", "Área coberta por água (rios, lagos, represas) vista por satélite.", ["MapBiomas Água", "https://brasil.mapbiomas.org/iniciativas-e-produtos/agua/mapeamento-anual/"], "2025",
          uf={u: arred(ae["estados"][u]["ha"]["2025"] / 100) for u in UFS}, br=arred(ae["brasil"]["2025"] / 100), mun=wm, dec=1, serie=aguaS, limite="Varia muito entre anos de cheia e de seca. As lagoas dos Patos e Mirim contam no RS, mas não em um município.")
    return K


def _agrega(d: dict, mun: dict) -> dict:
    s = defaultdict(float)
    for i, v in d.items():
        if v is not None and i in mun:
            s[mun[i]["uf"]] += v
    return {k: arred(v) for k, v in s.items()}


def _tri(t: str) -> str:
    return f"{int(t[4:])}º trimestre de {t[:4]}"


def _tri_serie(T: dict, k: str, n=1) -> dict:
    s = _serie_uf({u: T[u][k] for u in UFS}, 1, n)
    s["anos"] = [f"{a[:4]}.{int(a[4:])}" for a in s["anos"]]
    s["passo"] = "trimestre"
    return s


def ipca_anual(cache: Path) -> dict:
    """Índice médio do IPCA em cada ano (dez/1993 = 1) para corrigir valores: valor × indice[ano-base] ÷ indice[ano]."""
    idx, soma, n = 1.0, defaultdict(float), defaultdict(int)
    for d, v in ler_gz(cache / "series.json.gz")["ipca_mensal"]["pontos"]:
        idx *= 1 + v / 100
        soma[d[-4:]] += idx
        n[d[-4:]] += 1
    return {a: round(soma[a] / n[a], 6) for a in soma}


def gravar(K: Catalogo, M, cache: Path, saida: Path, coleta: str, extra: dict) -> None:
    n = salvar(saida, "indicadores", {"gerado_em": coleta, "ind": K.ind, "uf": K.uf, "br": K.br, "serie": K.serie, "ipca": ipca_anual(cache), **extra}, gz=True)
    ids = [m["id"] for m in M.lista]
    n2 = salvar(saida, "municipios", {"gerado_em": coleta, "ibge": ids, "nome": [m["nome"] for m in M.lista], "uf": [m["uf"] for m in M.lista], "capag": [m["capag"] for m in M.lista],
                                      "v": {k: [v.get(i) for i in ids] for k, v in K.mun.items()}}, gz=True)
    print("indicadores", len(K.ind), "uf", len(K.uf), "mun", len(K.mun), "MB", round(n / 1e6, 2), round(n2 / 1e6, 2))
    for d in K.ind:
        if d.get("n_uf", 27) < 27 or (d.get("n_mun") or 5571) < 5000:
            print("   cobertura parcial:", d["id"], d.get("n_uf"), d.get("n_mun"))
