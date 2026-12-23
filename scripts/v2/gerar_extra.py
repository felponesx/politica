"""Séries do Banco Central, contadores, central de fontes, correções e pontos a conferir (alertas de conferência, nunca acusação)."""
from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

from .auditar import auditar
from .comum import arred, ler_gz, norm, salvar
from .fontes import C as FONTES
from .fontes import FALTAM

# id: (nome, unidade, o que é, periodicidade, valor alto é ruim?)
SERIES = {
    "ipca_12m": ("Inflação em 12 meses (IPCA)", "pct", "Quanto os preços subiram nos últimos 12 meses.", "mensal", 1),
    "ipca_mensal": ("Inflação do mês (IPCA)", "pct", "Quanto os preços subiram no mês.", "mensal", 1),
    "selic_meta": ("Taxa Selic", "pct", "Juro básico da economia, definido pelo Banco Central (ao ano).", "diaria", 0),
    "dolar": ("Dólar", "brl", "Cotação de venda do dólar (PTAX), em reais.", "diaria", 0),
    "desemprego": ("Desemprego", "pct", "Parte da força de trabalho sem emprego e procurando (média de 3 meses).", "mensal", 1),
    "pib_12m": ("PIB em 12 meses", "brl", "Tudo o que o país produziu nos últimos 12 meses, em valores correntes.", "mensal", 0),
    "pib_real_anual": ("Crescimento do PIB", "pct", "Variação do PIB no ano, descontada a inflação.", "anual", 0),
    "divida_bruta_pib": ("Dívida bruta do governo", "pct", "Dívida do governo geral em relação ao PIB.", "mensal", 1),
    "salario_minimo": ("Salário mínimo", "brl", "Valor mensal em vigor.", "mensal", 0),
    "inadimplencia_pf": ("Inadimplência das famílias", "pct", "Parte do crédito das pessoas com atraso acima de 90 dias.", "mensal", 1),
    "resultado_primario_12m_pib": ("Resultado das contas públicas", "pct", "Resultado primário do setor público em 12 meses, em % do PIB (sem juros). Negativo é déficit.", "mensal", 0),
}
SGS = {"ipca_mensal": 433, "ipca_12m": 13522, "selic_meta": 432, "dolar": 1, "desemprego": 24369, "pib_12m": 4382, "pib_real_anual": 7326, "divida_bruta_pib": 13762, "salario_minimo": 1619,
       "inadimplencia_pf": 21084, "resultado_primario_12m_pib": 5793}


def series(cache: Path, coleta: str) -> dict:
    out = {}
    for k, x in ler_gz(cache / "series.json.gz").items():
        nome, un, desc, per, pior = SERIES[k]
        p = [(f"{d[6:]}-{d[3:5]}-{d[:2]}", v) for d, v in x["pontos"] if f"{d[6:]}-{d[3:5]}-{d[:2]}" <= coleta]
        if k == "resultado_primario_12m_pib":       # a fonte publica a necessidade de financiamento: positivo = déficit
            p = [(d, -v) for d, v in p]
        if k == "pib_12m":                          # a fonte publica em milhões
            p = [(d, v * 1e6) for d, v in p]
        if per == "diaria":                         # guarda o último valor de cada mês e o mais novo
            m = {}
            for d, v in p:
                m[d[:7]] = (d, v)
            p = list(m.values())
        out[k] = {"nome": nome, "un": un, "desc": desc, "per": per, "pior": pior, "fonte": f"Banco Central (SGS {SGS[k]})", "link": f"https://www3.bcb.gov.br/sgspub/consultarvalores/consultarValoresSeries.do?method=getPagina&codigo={SGS[k]}",
                  "x": [d[:4] if per == "anual" else d[:7] for d, _ in p], "v": [arred(v, 4 if un == "brl" and k == "dolar" else 2) for _, v in p], "ultimo": p[-1][0], **({"dec": 2} if k == "selic_meta" else {})}
    return out


def contadores(ultimos: Path, cache: Path) -> dict:
    """Leitura do Impostômetro (ACSP) e do Gasto Brasil (CACB/ACSP). O Gasto Brasil passou a publicar só o total e a União:
    estados e municípios = total − União (conta feita aqui)."""
    d = json.loads((ultimos / "contadores_externos.json").read_text("utf-8"))
    g = json.loads((cache / "gastobrasil.json").read_text("utf-8"))["result"]["data"]
    e = {x["label"]: x for x in g["entities"]}
    t, u = e["Governo Geral"], e["União"]
    i = d["impostometro"]
    return {"imposto": {"base": i["ao_vivo"]["base"], "quando": i["ao_vivo"]["quando"], "taxa": i["ao_vivo"]["taxa"], "ano": i["ano"], "federal_pct": i["partes_pct"]["federal"], "fonte": "Impostômetro (ACSP)", "link": "https://impostometro.com.br/",
                        "nota": "Tributos, taxas e contribuições da União, dos estados e dos municípios, com multas e juros, pelo critério da Associação Comercial de São Paulo."},
            "gasto": {"base": t["base_value"], "quando": g["as_of"].replace("Z", "+00:00"), "taxa": t["rate_per_second"], "ano": g["year"], "uniao": u["base_value"], "outros": t["base_value"] - u["base_value"], "fonte": "Gasto Brasil (CACB/ACSP)", "link": "https://gastobrasil.com.br/",
                      "nota": "Despesa paga da União, dos estados e dos municípios, pelo critério do Gasto Brasil. A parte de estados e municípios é a diferença entre o total e a União."}}


def fontes(cache: Path, C) -> dict:
    h = json.loads((cache / "fontes_status.json").read_text("utf-8"))
    st = lambda i: [[x["em"], x["ok"], x.get("http"), x["ms"]] for x in h.get(i, [])]
    k = ["id", "nome", "orgao", "link", "tipo", "formato", "freq", "cobertura", "periodo", "coletado", "classe", "telas", "limite"]
    return {"usadas": [{**dict(zip(k, x)), "ver": st(x[0])} for x in FONTES],
            "faltam": [{"id": x[0], "nome": x[1], "orgao": x[2], "link": x[3], "situacao": x[4], "motivo": x[5], "ver": st(x[0])} for x in FALTAM]}


def orgaos(C) -> dict:
    """Orçamento, empenhado e pago por órgão superior, ano a ano (Portal da Transparência). A fonte não traz o liquidado."""
    anos, org = list(range(2014, 2027)), {}
    for k, a in enumerate(anos):
        v = C[f"/orgaos?ano={a}"]
        for x in (v or {}).get("itens", []):
            o = org.setdefault(x["codigo"], {"n": x["nome"], "o": [None] * len(anos), "e": [None] * len(anos), "p": [None] * len(anos)})
            o["n"] = x["nome"]
            o["o"][k], o["e"][k], o["p"][k] = (arred(x[c], 0) for c in ("orcamento_atualizado", "empenhado", "pago"))
    return {"anos": anos, "org": org, "ate": "31/10/2026", "fonte": "Portal da Transparência (CGU) — orçamento da despesa", "link": "https://portaldatransparencia.gov.br/download-de-dados/orcamento-despesa"}


def alertas(C, a: dict, emp: list) -> list:
    """Lista única de pontos a conferir: cada um com motivo, valor, onde ver, regra, limite e situação."""
    o = {x["codigo"]: x for x in a["ocorrencias"]}
    L = []

    def poe(tipo, x, nome, onde, motivo, link, fonte):
        L.append({"t": tipo, "n": nome, "onde": onde, "uf": x.get("uf"), "v": x.get("valor"), "d": x.get("fim") or x.get("data"), "m": motivo, "l": link, "f": fonte})
    for x in o.get("contrato-valor", {}).get("exemplos", []):
        poe("contrato-valor", x, x["fornecedor"], x["orgao"], x["motivo"], f"contrato/{x['id']}", "PNCP nº " + x["numero"])
    for x in o.get("obra-valor", {}).get("exemplos", []):
        poe("obra-valor", x, x["nome"], x["situacao"], "valor declarado incompatível com o tipo de obra", f"obra/{x['id']}", "ObrasGov nº " + x["id_unico"])
    for x in o.get("obra-sem-atualizacao", {}).get("exemplos", []):
        poe("obra-parada", x, x["nome"], x["situacao"], f"o prazo previsto terminou em {x['fim'][8:]}/{x['fim'][5:7]}/{x['fim'][:4]} e o cadastro continua aberto", f"obra/{x['id']}", "ObrasGov nº " + x["id_unico"])
    for x in o.get("obra-datas", {}).get("exemplos", []):
        poe("datas", x, x["nome"], x["situacao"], "a data de término prevista é anterior à de início", f"obra/{x['id']}", "ObrasGov nº " + x["id_unico"])
    for x in o.get("contrato-repetido", {}).get("exemplos", []):
        poe("repetido", x, x["fornecedor"], x["orgao"], f"mesmo órgão, fornecedor, valor e objeto em {x['vezes']} publicações", f"contrato/{x['id']}", "PNCP nº " + " e ".join(x["numeros"]))
    for x in emp:
        poe(x["tipo"], {"uf": x["uf"], "valor": x["valor"], "data": x["data"]}, x["nome"], x["quem"], x["motivo"], f"investigar/empresa/{x['raiz']}",
            f"PNCP e {x['sancao'][0]} (CGU): sanção aplicada por {x['sancao'][1]}" if x.get("sancao") else "PNCP")
    return L


REGRAS = {
    "contrato-valor": ["Contrato alto demais para a cidade", "Contrato municipal de R$ 5 milhões ou mais que passa de R$ 10 mil por morador, ou de R$ 1 bilhão ou mais fora das cidades com mais de 1 milhão de moradores.", "Pode ser erro de digitação na origem, valor de ata de registro de preços ou contrato de consórcio regional.", "Fica visível com \"a conferir\" e sai das somas."],
    "obra-valor": ["Obra com valor fora do possível", "Valor de R$ 100 bilhões ou mais; ou de R$ 1 a 10 bilhões em obra pequena pelo nome (bloco, vestiário, delegacia).", "Quase sempre é vírgula digitada errada no cadastro de origem.", "Fica visível com \"a conferir\" e sai das somas."],
    "obra-parada": ["Obra vencida e ainda aberta no cadastro", "Prazo previsto vencido há mais de 5 anos e situação \"Cadastrada\" ou \"Em execução\".", "Pode ser cadastro sem atualização, e não obra parada.", "A situação publicada não é alterada."],
    "datas": ["Datas invertidas", "Término previsto antes do início.", "Erro de preenchimento na origem.", "O prazo da obra não é calculado."],
    "repetido": ["Contrato publicado mais de uma vez", "Mesmo órgão (CNPJ), fornecedor (CNPJ), valor e objeto com números diferentes.", "Podem ser lotes ou parcelas iguais de verdade.", "Nas somas da V2 cada grupo conta uma vez."],
    "sancao-vigente": ["Contrato assinado durante uma sanção", "Data de assinatura dentro do período de uma sanção que impede contratar, e a abrangência registrada alcança o órgão contratante. Ligação pelo CNPJ.", "A sanção pode ter sido suspensa pela Justiça, ter exceção legal ou o contrato pode vir de licitação anterior.", "Leva à ficha da empresa, com a sanção e o contrato."],
    "concentracao": ["Um fornecedor com quase todo o valor", "80% ou mais do valor dos contratos do órgão que estão na base (mínimo de 10 contratos) com um fornecedor.", "A base tem só parte dos contratos do órgão. Concentração é comum em combustível, vale-alimentação e transporte.", "Só informa; não é sinal de irregularidade."],
    "empresa-recente": ["Empresa muito nova", "Empresa aberta menos de 180 dias antes de assinar contrato de R$ 100 mil ou mais.", "Pode ser empresa criada para o projeto (SPE), prática comum em obras.", "Só informa."],
}


def gerar(C, original, cache: Path, ultimos: Path, saida: Path, coleta: str) -> None:
    n = salvar(saida, "series", {"gerado_em": coleta, "s": series(cache, coleta), "contadores": contadores(ultimos, cache)}, gz=True)
    n += salvar(saida, "orgaos", {"gerado_em": coleta, **orgaos(C)}, gz=True)
    a = auditar(original, maximo=400)
    emp = json.loads((cache / "alertas_empresas.json").read_text("utf-8"))
    L = alertas(C, a, emp)
    mud = C.d.get("/v2/mudancas") or []
    aud = {"gerado_em": a["gerado_em"], "copia_de": a["copia_de"], "consultas": a["consultas"], "aviso": a["aviso"], "mudancas": mud,
           "ocorrencias": [{**{k: v for k, v in x.items() if k != "exemplos"}, "exemplos": x["exemplos"][:3]} for x in a["ocorrencias"]], "regras": REGRAS, "alertas": L}
    n += salvar(saida, "conferencia", aud, gz=True)
    n += salvar(saida, "fontes", {"gerado_em": coleta, **fontes(cache, C)}, gz=True)
    print("extra:", len(L), "pontos a conferir", dict(Counter(x["t"] for x in L)), round(n / 1e6, 2), "MB")
