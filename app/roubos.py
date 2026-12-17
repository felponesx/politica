"""Roubos e furtos (patrimônio) por município, mês e estado: lê app/dados/crimes_patrimonio.json,
gerado por `python -m scripts.crimes_patrimonio` (fontes e limites estão no próprio arquivo, em "fontes" e "metodo").

Regras desta aba: cada número vem de uma base e NÃO se soma entre bases (SSP-SP, ISP-RJ e Sinesp têm recortes e
definições próprias); "não informado" é diferente de zero; taxas são por 100 mil habitantes do Censo 2022.
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

ARQ = Path(__file__).parent / "dados" / "crimes_patrimonio.json"

AVISO = ("Roubo não é o mesmo que furto (roubo tem violência ou grave ameaça). Os números são de registro de "
         "ocorrência: nem toda vítima registra, e registro maior pode significar mais denúncia, não mais crime. "
         "Estar num ranking não indica responsabilidade de quem vive ou circula ali.")
AVISO_CELULAR = ("Roubo de celular só é separado no Rio (ISP-RJ). A SSP-SP não separa celular: ele está em "
                 "\"roubo - outros\". Nenhuma base aberta traz marca ou modelo de celular nem de carro roubado.")
AVISO_RECUPERADOS = ("Veículos recuperados existem só no Rio (ISP-RJ). São veículos recuperados no período, não "
                     "necessariamente os roubados no mesmo período.")


@lru_cache(maxsize=1)
def base() -> dict | None:
    if not ARQ.exists():
        return None
    return json.loads(ARQ.read_text(encoding="utf-8"))


def _ano_completo_sinesp(d: dict) -> int | None:
    """Último ano com os 12 meses em todas as UFs que têm dado (o ano corrente fica de fora)."""
    meses = d.get("brasil", {}).get("uf_mes", {})
    if not meses:
        return None
    anos = {}
    for uf_meses in meses.values():
        for mes in uf_meses:
            anos.setdefault(mes[:4], set()).add(mes)
    completos = [int(a) for a, m in anos.items() if len(m) == 12]
    return max(completos) if completos else None


def resumo() -> dict | None:
    d = base()
    if d is None:
        return None
    ano = _ano_completo_sinesp(d)
    cats_s = d["cats"]["sinesp"]
    # Sinesp: soma por UF no último ano completo; população = soma dos municípios desse ano (mesma base do numerador)
    por_uf = {}
    for uf, meses in d["brasil"]["uf_mes"].items():
        do_ano = [m for m in meses if ano and m.startswith(str(ano))]
        if len(do_ano) != 12:  # UF sem os 12 meses do ano: não informado (nunca soma parcial como se fosse ano)
            por_uf[uf] = {"n": None, "populacao": 0}
            continue
        tot = [0] * len(cats_s)
        for mes in do_ano:
            tot = [a + b for a, b in zip(tot, meses[mes])]
        por_uf[uf] = {"n": dict(zip(cats_s, tot)), "populacao": 0}
    for uf, p_uf in d["brasil"].get("populacao_uf", {}).items():
        if uf in por_uf:
            por_uf[uf]["populacao"] = p_uf
    for x in por_uf.values():
        p = x["populacao"] or None
        x["populacao"] = p
        x["por_100k"] = None if x["n"] is None else {k: (round(v * 100000 / p, 1) if p else None) for k, v in x["n"].items()}
    # SSP-SP e ISP-RJ: totais do último ano completo, cada um com as próprias categorias
    cats_sp, cats_rj = d["cats"]["sp"], d["cats"]["rj"]
    sp_tot = [0] * len(cats_sp)
    for mes, vals in d.get("sp", {}).get("total_mes", {}).items():
        if ano and mes.startswith(str(ano)):
            sp_tot = [a + b for a, b in zip(sp_tot, vals)]
    rj_tot = [0] * len(cats_rj)
    for meses in d.get("rj", {}).get("mun_mes", {}).values():
        for mes, vals in meses.items():
            if ano and mes.startswith(str(ano)):
                rj_tot = [a + b for a, b in zip(rj_tot, vals)]
    return {
        "ano": ano,
        "fontes": d.get("fontes", {}),
        "avisos": [AVISO, AVISO_CELULAR, AVISO_RECUPERADOS],
        "brasil": {"cats": cats_s, "por_uf": por_uf},
        "sp": {"ano": ano, "total": dict(zip(cats_sp, sp_tot))},
        "rj": {"ano": ano, "total": dict(zip(cats_rj, rj_tot))},
        "gerado_em": d.get("gerado_em"),
    }
