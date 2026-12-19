"""Grava na cópia estática a aba Multas num pacote só dela: p/multas.json.

Uso: python -m scripts.multas_copia [site/dados]
Chaves: /multas/base (todos os autos, em colunas, comprimido em gzip/base64 `{"__gz": …}`; o site descomprime no navegador, como em Pesquisas) e /multas/resumo.
Precisa de app/dados/multas.json (python -m scripts.multas). Não mexe nas partes s<N>: a tela lê só o pacote (telas multas e multaempresa).
"""
from __future__ import annotations

import base64
import gzip
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("LIMITE_REQ_POR_MINUTO", "0")
os.environ.setdefault("LIMITE_PESADO_POR_MINUTO", "0")

from app import multas  # noqa: E402

ARQ = "p/multas.json"
TELAS = ["multas", "multaempresa"]


def gravar(pasta: Path) -> None:
    base, resumo = multas.base(), multas.resumo()
    if base is None:
        raise SystemExit("Sem app/dados/multas.json. Rode: python -m scripts.multas")
    # Em colunas (um array por campo) o gzip acha muito mais repetição do que em linhas; o site refaz as linhas (mlBase).
    for f in ("aneel", "ferro", "bcb", "anac", "ans", "anp"):
        linhas = base[f].pop("linhas")
        base[f]["cols"] = [list(c) for c in zip(*linhas)]
    base.pop("rod", None)  # já vai no resumo
    bruto = json.dumps(base, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    d = {"/multas/base": {"__gz": base64.b64encode(gzip.compress(bruto, 9)).decode("ascii")}, "/multas/resumo": resumo}
    (pasta / ARQ).parent.mkdir(exist_ok=True)
    (pasta / ARQ).write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    man = json.loads((pasta / "manifest.json").read_text(encoding="utf-8"))
    man.setdefault("pacotes", {})[ARQ] = {"chaves": sorted(d), "telas": TELAS}
    (pasta / "manifest.json").write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{ARQ}: {len(d)} chaves, {(pasta / ARQ).stat().st_size // 1024} KB")


if __name__ == "__main__":
    gravar(Path(sys.argv[1] if len(sys.argv) > 1 else "site/dados"))
