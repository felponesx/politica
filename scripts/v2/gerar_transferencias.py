"""Transferências constitucionais aos municípios (Tesouro Nacional) → por município, ano e tipo.

Regras (conferidas nos arquivos, 23/12/2026):
- 2025 tem os 12 meses e 5.570 municípios; 2026 vai de janeiro a setembro. Só eles entram.
- 2024 NÃO entra: jan, fev, ago, out e nov vêm sem o 3º decêndio e setembro vem em centavos (sem a vírgula). Usar esses
  arquivos daria um total errado; o ano aparece como "fonte incompleta".
- FPM vem líquido do Fundeb; a linha FUNDEB/DEDU é o valor que foi descontado (não é dinheiro recebido) e fica fora.
- Fundeb com origem em ICMS, IPVA e ITCMD é imposto estadual redistribuído, não repasse da União: fica separado.
"""
from __future__ import annotations

import csv
from collections import defaultdict
from pathlib import Path

GRUPO = {"FPM": "FPM", "FPM 1%": "FPM", "ITR": "ITR", "CIDE-Combustíveis": "Outros", "IOF-Ouro": "Outros", "LC 176/2020 (ADO25)": "Outros", "Royalties": "Royalties"}
FUNDEB_UNIAO = {"COUN VAAF", "COUN VAAR", "COUN VAAT", "FPE", "FPM", "IPI-EXP", "ITR"}
FUNDEB_ESTADO = {"ICMS", "IPVA", "ITCMD", "ICME"}
TIPOS = ["FPM", "Fundeb (parte federal)", "Royalties", "ITR", "Outros", "Fundeb (impostos estaduais)"]
ANOS = {"2025": 12, "2026": 9}


def num(x: str) -> float:
    x = x.strip()
    return float(x.replace(".", "").replace(",", ".")) if "," in x else float(x or 0)


def grupo(item: str, transf: str) -> str | None:
    if transf in ("FUNDEB", "AJUSTE FUNDEB"):
        i = item.replace("AJUSTE FUNDEB ", "COUN ").strip()
        if i == "DEDU":
            return None
        if i in FUNDEB_ESTADO:
            return "Fundeb (impostos estaduais)"
        return "Fundeb (parte federal)"
    return GRUPO.get(transf, "Outros")


def ler(pasta: Path, M) -> dict:
    """{ibge: {ano: {tipo: valor}}} + meses vistos por ano."""
    d: dict = defaultdict(lambda: defaultdict(lambda: defaultdict(float)))
    meses, sem = defaultdict(set), defaultdict(float)
    for f in sorted(pasta.glob("*.csv")):
        with open(f, encoding="latin-1", newline="") as h:
            r = csv.reader(h, delimiter=";")
            next(r)
            for ln in r:
                if len(ln) < 9 or ln[2] not in ANOS:
                    continue
                g = grupo(ln[7], ln[8])
                if not g:
                    continue
                v = num(ln[4]) + num(ln[5]) + num(ln[6])
                meses[ln[2]].add(ln[3])
                i = M.achar(ln[1], ln[0])
                if not i:
                    sem[(ln[1], ln[0])] += v
                    continue
                d[i][ln[2]][g] += v
    faltam = {a: n - len(meses[a]) for a, n in ANOS.items() if len(meses[a]) < n}
    if faltam:
        raise SystemExit(f"meses faltando nas transferências: {faltam}")
    return {"mun": d, "sem": dict(sem)}
