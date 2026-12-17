"""Grava na cópia estática a aba Roubos e furtos num pacote só dela: p/roubos.json.

Uso: python -m scripts.roubos_copia [site/dados]
Chaves: /roubos/base (tudo, comprimido em gzip/base64 `{"__gz": …}`, como em Multas) e /roubos/resumo.
Precisa de app/dados/crimes_patrimonio.json (python -m scripts.crimes_patrimonio). Não mexe nas partes s<N>.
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

from app import roubos  # noqa: E402

ARQ = "p/roubos.json"
TELAS = ["roubos"]


def gravar(pasta: Path) -> None:
    base = roubos.base()
    if base is None:
        raise SystemExit("Sem app/dados/crimes_patrimonio.json. Rode: python -m scripts.crimes_patrimonio")
    bruto = json.dumps(base, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    d = {"/roubos/base": {"__gz": base64.b64encode(gzip.compress(bruto, 9)).decode("ascii")},
         "/roubos/resumo": roubos.resumo()}
    (pasta / ARQ).parent.mkdir(exist_ok=True)
    (pasta / ARQ).write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    man = json.loads((pasta / "manifest.json").read_text(encoding="utf-8"))
    man.setdefault("pacotes", {})[ARQ] = {"chaves": sorted(d), "telas": TELAS}
    (pasta / "manifest.json").write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"gravado {pasta / ARQ} ({(pasta / ARQ).stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    gravar(Path(sys.argv[1] if len(sys.argv) > 1 else "site/dados"))
