"""Gera a base da V2 (dados/v2/*.json) a partir da cópia dos dados e do cache das coletas.

    python3 -m scripts.v2.gerar <pasta_da_copia> <cache> <saida> [partes…]     partes: empresas extra indicadores
"""
from __future__ import annotations

import datetime as dt
import json
import sys
from pathlib import Path

from . import gerar_empresas, gerar_especiais, gerar_extra, gerar_gestoes, gerar_indicadores, gerar_municipios, gerar_politicos, gerar_transferencias
from .comum import salvar, Copia, Municipios, ler_gz


def main() -> None:
    copia, cache, saida = map(Path, sys.argv[1:4])
    partes = sys.argv[4:] or ["empresas", "extra", "indicadores"]
    hoje = dt.date.today().isoformat()
    C = Copia(copia)
    M = Municipios(C, ler_gz(cache / "dca" / "entes.json.gz"))
    novos = json.loads((cache.parent / "novos_aplicar.jsonx").read_text("utf-8"))     # feito por aplicar_copia
    C.d.update(novos)
    if "empresas" in partes:
        r = gerar_empresas.gerar(C, cache, saida, hoje)
        (cache / "alertas_empresas.json").write_text(json.dumps(r["alertas"], ensure_ascii=False), "utf-8")
    if "extra" in partes:
        gerar_politicos.gerar(C, cache, saida, hoje)
        gerar_gestoes.gerar(C, cache, saida, M, hoje)
        gerar_extra.gerar(C, Copia(copia), cache, cache.parent / "ultimos", saida, hoje)
    if "indicadores" in partes:
        pix = gerar_especiais.gerar(cache, saida, M, hoje)
        T = gerar_transferencias.ler(cache / "transf", M)
        if T["sem"]:
            print("transferências sem município:", T["sem"])
        soma = [round(sum((m.get("2025") or m.get(2025) or {}).get(k) or 0 for m in T["mun"].values())) for k in gerar_transferencias.TIPOS]
        salvar(saida, "transferencias", {"tipos": gerar_transferencias.TIPOS, "ano": 2025, "total": soma, "cidades": len(T["mun"])})
        dca = gerar_municipios.ler_dca(cache)
        gerar_municipios.gerar(saida, M, T, pix, dca, hoje)
        K = gerar_indicadores.montar(C, cache, M, T, pix, dca.get("mun", {}), novos)
        gerar_indicadores.gravar(K, M, cache, saida, hoje, {"uniao": gerar_indicadores.uniao(C, cache)})


main()
