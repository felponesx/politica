"""Reforma tributária do consumo (CBS, IBS e Imposto Seletivo): guia curado em app/dados/reforma_tributaria.json (gerado por scripts/gera_reforma_dados.py).

Regras: todo item tem link de fonte oficial (Planalto, Senado, Câmara, Receita); item sem fonte é descartado ao carregar; o que não tem data oficial (ex.: split payment)
aparece em "pendências", nunca como fato; não há valor estimado pelo BRASIL+ (as estimativas citadas são as do governo e do TCU, com a fonte).
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

ARQ = Path(__file__).resolve().parent / "dados" / "reforma_tributaria.json"

# lista -> campo que guarda o link da fonte
_LISTAS = {"destaques": "fonte", "estimativas": "fonte", "o_que_muda": "fonte", "como_funciona": "fonte", "aliquotas_anos": "fonte", "calendario": "fonte",
           "leis": "url", "obrigacoes": "fonte", "pendencias": "fonte", "tributos": "fonte", "novos": "fonte"}


def _https(v) -> bool:
    return isinstance(v, str) and v.startswith("https://")


@lru_cache(maxsize=1)
def _dados() -> dict | None:
    if not ARQ.exists():
        return None
    d = json.loads(ARQ.read_text(encoding="utf-8"))
    for lista, campo in _LISTAS.items():
        d[lista] = [x for x in d.get(lista, []) if _https(x.get(campo))]
    for sec in ("reducoes", "imposto_seletivo"):
        if not _https((d.get(sec) or {}).get("fonte")):
            d.pop(sec, None)
    if not _https(d.get("documentos_fonte")):
        d["documentos_fiscais"] = []
    return d


def recarregar() -> None:
    _dados.cache_clear()


def guia() -> dict | None:
    return _dados()
