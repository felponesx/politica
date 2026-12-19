"""Multas e penalidades aplicadas por agências a empresas reguladas: leitura de app/dados/multas.json (gerado por scripts/multas.py).

Regras que valem para toda a aba:
  * só PESSOA JURÍDICA (CNPJ de 14 dígitos); CPF nunca entra; a ANTT ferroviária identifica a concessionária pela sigla que a própria agência usa;
  * o valor é do tipo que a fonte diz (lançado no auto, depois da decisão, pago) e tipos diferentes nunca se somam entre fontes;
  * valor ausente fica nulo ("não informado"), nunca zero; multa aplicada não é multa paga: pode ter sido reduzida, cancelada ou estar na Justiça;
  * aparecer numa lista de multas não indica, sozinho, irregularidade atual da empresa (a multa pode ser antiga e já resolvida).
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

ARQ = Path(__file__).resolve().parent / "dados" / "multas.json"

AVISO = ("Multas e penalidades que agências reguladoras (ANEEL, ANTT, Banco Central, ANAC, ANS, ANP) aplicaram a empresas, como cada uma publica em dados abertos. "
         "Valor lançado ou aplicado não é valor pago: a multa pode ser reduzida, cancelada ou estar na Justiça, e cada fonte informa o pagamento de um jeito (ou não informa). "
         "Os valores de fontes diferentes não se somam. Aparecer aqui não indica, sozinho, irregularidade atual da empresa.")

FONTES_FALTANDO = [
    {"nome": "Anatel — multas (PADO)", "motivo": "Não achamos arquivo aberto com empresa e valor; só painéis e processos no SEI."},
    {"nome": "ANTAQ, ANA, CVM", "motivo": "Ainda não integradas: a CVM publica processo sancionador sem valor de multa; ANTAQ e ANA não foram investigadas."},
    {"nome": "Multas contratuais por atraso de obra", "motivo": "O PNCP e o ObrasGov não publicam multas contratuais; o atraso das obras federais aparece em Obras."},
    {"nome": "Multas de trânsito", "motivo": "São de pessoas, não de empresas reguladas, e não entram."},
]


@lru_cache(maxsize=1)
def _dados() -> dict | None:
    if not ARQ.exists():
        return None
    return json.loads(ARQ.read_text(encoding="utf-8"))


def recarregar() -> None:
    _dados.cache_clear()


def base() -> dict | None:
    """O arquivo inteiro (listas compactas); a tela filtra e ordena no navegador."""
    d = _dados()
    return None if d is None else {**d, "aviso": AVISO, "faltando": FONTES_FALTANDO}


def _top(d: dict, fonte: str, chave: int, n: int = 6) -> list:
    ents = [[i, e] for i, e in enumerate(d["ents"]) if e[2] == fonte and e[chave]]
    ents.sort(key=lambda x: -x[1][chave])
    return [[i, e[0], e[1], e[3], e[4], e[5], e[6]] for i, e in ents[:n]]


def resumo() -> dict | None:
    """Só os números e os maiores de cada fonte (a Visão geral não precisa da base inteira)."""
    d = _dados()
    if d is None:
        return None
    return {
        "gerado": d["gerado"], "avisos": d["avisos"], "fontes": d["fontes"], "aviso": AVISO, "faltando": FONTES_FALTANDO,
        "aneel": d["aneel"]["resumo"], "ferro": d["ferro"]["resumo"], "bcb": d["bcb"]["resumo"], "rod": d["rod"],
        "anac": d["anac"]["resumo"], "ans": d["ans"]["resumo"], "anp": d["anp"]["resumo"],
        "top": {"aneel": _top(d, "aneel", 4), "ferro": _top(d, "ferro", 4), "bcb": _top(d, "bcb", 5),
                "anac": _top(d, "anac", 5), "ans": _top(d, "ans", 5), "anp": _top(d, "anp", 4)},
    }


def empresa(i: int) -> dict | None:
    """Uma empresa (ou concessionária) com todos os seus autos/processos."""
    d = _dados()
    if d is None or not 0 <= i < len(d["ents"]):
        return None
    e = d["ents"][i]
    f = e[2]
    cols = d[f]["colunas"]
    linhas = [dict(zip(cols, l)) for l in d[f]["linhas"] if l[0] == i]
    return {"id": i, "nome": e[0], "cnpj": e[1], "fonte": f, "autos": e[3], "valor_lancado": e[4], "valor_final": e[5], "pago": e[6], "ano_de": e[7], "ano_ate": e[8], "linhas": linhas}
