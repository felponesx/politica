"""Quadro dos parlamentares: projetos de autoria, presença, voto com o partido e cota parlamentar por ano.

A cota vem dos arquivos anuais da Câmara (2023 a 2026) e do Senado (2025 e 2026), ligada pelo número oficial do deputado
(o mesmo do endereço da foto) ou, no Senado, pelo nome parlamentar, que é único entre os senadores em exercício.
"""
from __future__ import annotations

import csv
import io
import json
import re
import zipfile
from collections import defaultdict
from pathlib import Path

from .comum import arred, norm, salvar
from .gerar_empresas import valor_cota


def projetos(pasta: Path, ano: int) -> dict:
    """{número do deputado: {tipo: quantos}} — projetos em que é um dos autores (proponente), pelos arquivos anuais da Câmara."""
    g = pasta / f"autoria-{ano}.json"
    if g.exists():
        return json.loads(g.read_text("utf-8"))
    csv.field_size_limit(10**8)
    tipo = {}
    with open(pasta / f"proposicoes-{ano}.csv", encoding="utf-8-sig", newline="") as f:
        for x in csv.DictReader(f, delimiter=";"):
            if x["siglaTipo"] in ("PL", "PLP", "PEC", "PDL", "PRC") and int(x["ano"] or 0) == ano:
                tipo[x["id"]] = x["siglaTipo"]
    r = defaultdict(lambda: defaultdict(int))
    vistos = set()
    with open(pasta / f"proposicoesAutores-{ano}.csv", encoding="utf-8-sig", newline="") as f:
        for x in csv.DictReader(f, delimiter=";"):
            k = (x["idProposicao"], x["idDeputadoAutor"])
            if x["idDeputadoAutor"] and x["proponente"] == "1" and x["idProposicao"] in tipo and k not in vistos:
                vistos.add(k)
                r[x["idDeputadoAutor"]][tipo[x["idProposicao"]]] += 1
    g.write_text(json.dumps(r), "utf-8")
    return r


def cota_camara(f: Path) -> dict:
    r = defaultdict(float)
    z = zipfile.ZipFile(f)
    for x in csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]), "utf-8-sig"), delimiter=";"):
        if x["ideCadastro"]:
            r[x["ideCadastro"]] += valor_cota(x["vlrDocumento"], x["vlrLiquido"])
    return r


def cota_senado(f: Path) -> dict:
    r = defaultdict(float)
    linhas = f.read_text("latin-1").splitlines()
    k = next(i for i, l in enumerate(linhas[:5]) if "SENADOR" in l.upper())
    for x in csv.DictReader(linhas[k:], delimiter=";"):
        try:
            v = float((x["VALOR_REEMBOLSADO"] or "0").replace(".", "").replace(",", "."))
        except ValueError:
            continue
        r[norm(x["SENADOR"])] += v
    return r


def gerar(C, cache: Path, saida: Path, coleta: str) -> None:
    anos = [2023, 2024, 2025, 2026]
    cam = {a: cota_camara(cache / "cota" / f"{a}.zip") for a in anos}
    sen = {a: cota_senado(cache / "cota" / f"s{a}.csv") for a in (2025, 2026)}
    pr_ano = {a: projetos(cache / "prop", a) for a in anos}
    L = []
    for p in C["/parlamentares"]["itens"]:
        if p["casa"] not in ("camara", "senado"):
            continue
        a = C[f"/parlamentares/{p['id']}/atuacao"] or {}
        m = re.search(r"/(\d+)\.jpg", p.get("foto_url") or "")
        c = [arred(cam[y].get(m[1])) if m else None for y in anos] if p["casa"] == "camara" else [None, None] + [arred(sen[y].get(norm(p["nome"]))) for y in (2025, 2026)]
        pr, al = a.get("presenca") or {}, a.get("alinhamento") or {}
        pj = [sum(pr_ano[y].get(m[1], {}).get(t, 0) for t in ("PL", "PLP", "PEC")) for y in anos] if p["casa"] == "camara" and m else [None] * 4
        L.append([p["id"], p["nome"], p["partido"], p["uf"], p["casa"], 1 if p["em_exercicio"] else 0, pr.get("percentual"), pr.get("total"), al.get("percentual"), al.get("comparadas"), a.get("discursos_12_meses"), *c, *pj])
    n = salvar(saida, "politicos", {"cols": ["id", "nome", "partido", "uf", "casa", "exercicio", "presenca", "votacoes", "com_partido", "comparadas", "discursos", *[f"c{a}" for a in anos], *[f"p{a}" for a in anos]], "v": L, "gerado_em": coleta,
                                    "copia": "31/10/2026", "cota_ate": "23/12/2026"}, gz=True)
    print("políticos", len(L), "com cota 2026", sum(bool(x[-5]) for x in L), round(n / 1e6, 2), "MB")
