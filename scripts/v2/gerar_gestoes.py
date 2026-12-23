"""Gestões (presidente, governadores e prefeitos): quem foi eleito e em que período governou.

Presidentes: lista curada com as datas de posse e saída da galeria oficial da Presidência. Governadores e prefeitos: resultado
oficial do TSE que está na base. Troca no meio do mandato (renúncia, cassação, morte, licença) NÃO está na base de resultados e
isso é dito na tela. Os números do período são do lugar, não obra de uma pessoa: o cálculo só recorta a série pelas datas.
"""
from __future__ import annotations

import datetime as dt
from collections import defaultdict
from pathlib import Path

from .comum import UFS, ler_gz, salvar

GALERIA = "https://www.gov.br/planalto/pt-br/conheca-a-presidencia/biblioteca-da-pr"
# nome, início, fim (None = em exercício), observação
PRESIDENTES = [
    ["Fernando Henrique Cardoso", "1995-01-01", "1998-12-31", "1º mandato"], ["Fernando Henrique Cardoso", "1999-01-01", "2002-12-31", "2º mandato"],
    ["Luiz Inácio Lula da Silva", "2003-01-01", "2006-12-31", "1º mandato"], ["Luiz Inácio Lula da Silva", "2007-01-01", "2010-12-31", "2º mandato"],
    ["Dilma Rousseff", "2011-01-01", "2014-12-31", "1º mandato"], ["Dilma Rousseff", "2015-01-01", "2016-08-31", "2º mandato, encerrado pelo impeachment; afastada desde 12/05/2016"],
    ["Michel Temer", "2016-08-31", "2018-12-31", "assumiu após o impeachment; interino desde 12/05/2016"], ["Jair Bolsonaro", "2019-01-01", "2022-12-31", "mandato único"],
    ["Luiz Inácio Lula da Silva", "2023-01-01", None, "3º mandato, até 05/01/2027 (EC 111/2021)"],
]
FINAL = {"ELEITO", "2º TURNO", "ELEITO POR QP", "ELEITO POR MÉDIA"}


def presidentes(C) -> list:
    """Vencedores das eleições para presidente que estão na cópia: [ano, nome, partido, sq, turno, % dos votos válidos]."""
    r = []
    for ano in range(1994, 2027, 4):
        for turno in (1, 2):
            v = C[f"/eleicoes/{ano}/BR?cargo=PRESIDENTE&turno={turno}"]
            e = (v or {}).get("eleitos") or []
            if len(e) == 1:
                r.append([ano, e[0]["nome"], e[0]["partido"], e[0]["sq_candidato"], turno, e[0]["percentual"]])
    return r


def governadores(C) -> dict:
    out = {}
    for u in UFS:
        l = []
        for ano in (2002, 2006, 2010, 2014, 2018, 2022, 2026):
            v = None
            for t in (2, 1):
                r = C[f"/eleicoes/{ano}/{u}?cargo=GOVERNADOR&turno={t}"] or C[f"/eleicoes/{ano}/{u}?turno={t}&cargo=GOVERNADOR"]
                e = [x for x in (r or {}).get("eleitos") or [] if (x.get("situacao") or "").upper() == "ELEITO"]
                if len(e) == 1:
                    v = [ano, e[0]["nome"], e[0]["partido"], str(e[0]["sq_candidato"]), t, e[0].get("percentual")]
                    break
            if v:
                l.append(v)
        out[u] = l
    return out


def prefeitos(C, M) -> dict:
    d = defaultdict(dict)
    for u in UFS:
        for ano in (2012, 2016, 2020, 2024):
            for t in (1, 2):
                m = C[f"/eleicoes/{ano}/{u}/mapa?cargo=PREFEITO&turno={t}"]
                for x in m or []:
                    i = x.get("codigo_ibge") or M.achar(u, x["municipio"])
                    v = x.get("vencedor")
                    if i and v:
                        # vencedor do 1º turno só vale onde não houve 2º turno (o 2º, lido depois, substitui)
                        d[str(i)][ano] = [v["nome"], v["partido"], v.get("percentual"), str(v.get("sq_candidato") or ""), t]
    return {i: [[a, *v] for a, v in sorted(x.items())] for i, x in d.items()}


def media(p, ini, fim, i=1):
    v = [x[i] for x in p if ini <= x[0] <= fim]
    return sum(v) / len(v) if v else None


def pontas(p, ini, fim):
    """[valor de partida, data, valor final, data]. Partida = último valor ANTES da posse (até 90 dias antes); sem ele, None."""
    antes, dentro = [x for x in p if x[0] < ini], [x for x in p if ini <= x[0] <= fim]
    de = antes[-1] if antes and (dt.date.fromisoformat(ini) - dt.date.fromisoformat(antes[-1][0])).days <= 90 else None
    ate = dentro[-1] if dentro else None
    return [de and de[1], de and de[0], ate and ate[1], ate and ate[0]]


def federal(cache: Path) -> list:
    S = {k: [(f"{d[6:]}-{d[3:5]}-{d[:2]}", v) for d, v in x["pontos"] if f"{d[6:]}-{d[3:5]}-{d[:2]}" <= dt.date.today().isoformat()] for k, x in ler_gz(cache / "series.json.gz").items()}
    out = []
    for nome, ini, fim, obs in PRESIDENTES:
        f = fim or "2099"
        ipca = [v for d, v in S["ipca_mensal"] if ini <= d <= f]
        ac = 1.0
        for v in ipca:
            ac *= 1 + v / 100
        pib = [(d[:4], v) for d, v in S["pib_real_anual"] if int(ini[:4]) <= int(d[:4]) <= int(f[:4]) and not (nome == "Michel Temer" and d[:4] == "2016")]
        rp = [x for x in S["resultado_primario_12m_pib"] if ini <= x[0] <= f]
        pt = {k: pontas(S[c], ini, f) for k, c in (("divida", "divida_bruta_pib"), ("desemprego", "desemprego"), ("dolar", "dolar"), ("selic", "selic_meta"), ("minimo", "salario_minimo"))}
        # salário mínimo real: valor no fim ÷ início, descontado o IPCA do período
        n = len(ipca)
        out.append({"nome": nome, "ini": ini, "fim": fim, "obs": obs, "fonte": GALERIA, "ano_dividido": "2016 entra na conta de Dilma Rousseff no PIB (dado anual)" if ini.startswith(("2015", "2016")) else None,
                    "m": {"ipca_ac": round((ac - 1) * 100, 1) if n else None, "ipca_aa": round((ac ** (12 / n) - 1) * 100, 2) if n else None, "meses": n,
                          "pib_media": round(sum(v for _, v in pib) / len(pib), 2) if pib else None, "pib_anos": [a for a, _ in pib],
                          **pt, "primario_medio": round(sum(-x[1] for x in rp) / len(rp), 2) if len(rp) >= 12 else None,
                          "minimo_real": round((pt["minimo"][2] / pt["minimo"][0] / ac - 1) * 100, 1) if pt["minimo"][0] and pt["minimo"][2] and n else None}})
    return out


def gerar(C, cache: Path, saida: Path, M, coleta: str) -> None:
    g, p = governadores(C), prefeitos(C, M)
    n = salvar(saida, "gestoes", {"gerado_em": coleta, "federal": federal(cache), "presidentes": presidentes(C), "governadores": g,
                                  "aviso": "O período mostra o que aconteceu enquanto a pessoa governava; não prova que foi por causa dela. Preços internacionais, decisões do Congresso, dos estados e do Banco Central e o que veio antes também pesam.",
                                  "limite": "Governadores e prefeitos: quem venceu a eleição, segundo o TSE. Trocas no meio do mandato (renúncia, cassação, morte, vice que assumiu) não estão nesta base."}, gz=True)
    n2 = 0
    por = defaultdict(dict)
    for i, v in p.items():
        if i in M.por_id:
            por[M.por_id[i]["uf"]][i] = v
    for u, v in por.items():
        n2 += salvar(saida, f"prefeitos/{u}", v, gz=True)
    print("gestões:", {u: len(v) for u, v in g.items()}, "prefeitos de", len(p), "municípios", round((n + n2) / 1e6, 2), "MB")
