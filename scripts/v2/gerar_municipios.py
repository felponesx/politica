"""Ficha de cada município (uma pasta por estado): gasto por área (empenhado → liquidado → pago), transferências por tipo e emendas Pix."""
from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

from .comum import arred, salvar
from .gerar_transferencias import TIPOS

EST = {"Despesas Empenhadas": 0, "Despesas Liquidadas": 1, "Despesas Pagas": 2}
CHAVE = ["empenhada", "liquidada", "paga"]


def ler_dca(cache: Path, ano: int = 2025) -> dict:
    """{ibge: {"tot": {empenhada, liquidada, paga}, "fun": {código: [emp, liq, pago]}}}. Confere se as funções somam o total."""
    f = cache / "dca" / f"{ano}-I-E.jsonl"
    out, nomes, fora = {}, {}, []
    if not f.exists():
        return {}
    for ln in f.read_text("utf-8").splitlines():
        try:
            d = json.loads(ln)
        except json.JSONDecodeError:
            continue
        v = d.get("v") or {}
        t = v.get("Despesas Exceto Intraorçamentárias")
        i = str(d["id"])
        if len(i) != 7 or not t:
            continue
        tot = {CHAVE[j]: arred(t.get(k)) for k, j in EST.items()}
        fun = {}
        for nome, x in v.items():
            if len(nome) > 5 and nome[:2].isdigit() and nome[2:5] == " - ":
                nomes[nome[:2]] = nome[5:]
                fun[nome[:2]] = [arred(x.get(k)) for k in EST]
        s = sum(x[2] or 0 for x in fun.values())
        # ordem lógica: pago ≤ liquidado ≤ empenhado; e as funções precisam somar o total
        ok = (tot["paga"] or 0) <= (tot["liquidada"] or 0) + 1 and (tot["liquidada"] or 0) <= (tot["empenhada"] or 0) + 1
        if not tot["paga"] or abs(s - tot["paga"]) > max(1, 0.001 * tot["paga"]) or not ok:
            fora.append(i)
            if not tot["paga"]:
                continue
        out[i] = {"tot": tot, "fun": fun}
    return {"mun": out, "nomes": nomes, "a_conferir": fora}


def gerar(saida: Path, M, transf: dict, pix: dict, dca: dict, coleta: str) -> None:
    por_uf = defaultdict(dict)
    n = 0
    for m in M.lista:
        i = m["id"]
        t = transf["mun"].get(i) or {}
        d = dca.get("mun", {}).get(i) if dca else None
        por_uf[m["uf"]][i] = {"t": {a: [arred(g.get(k)) if k in g else None for k in TIPOS] for a, g in sorted(t.items())} or None,
                              "d": [list(d["tot"].values()), d["fun"]] if d else None, "p": pix["mun"].get(i)}
    for uf, x in por_uf.items():
        n += salvar(saida, f"mun/{uf}", {"tipos": TIPOS, "funcoes": dca.get("nomes", {}) if dca else {}, "m": x}, gz=True)
    print("municípios", len(M.lista), "MB", round(n / 1e6, 2), "DCA a conferir", len(dca.get("a_conferir", [])) if dca else None)
