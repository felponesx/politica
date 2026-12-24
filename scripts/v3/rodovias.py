"""Acidentes nas rodovias federais por estado (aba "Acidentes por estado" de Catástrofes), a partir do banco onde rodou a coleta `prf-pessoas`.

    DATABASE_URL=sqlite:///banco_de_teste.db python3 -m scripts.coletar prf-pessoas anos=6
    DATABASE_URL=sqlite:///banco_de_teste.db python3 -m scripts.v3.rodovias

Grava site-v3/dados/rodovias.json com as mesmas respostas da API (`GET /catastrofes/rodovias[?ano=]`).
"""
from __future__ import annotations

import json
from pathlib import Path

from app import catastrofes
from app.db import SessionLocal

SAIDA = Path(__file__).resolve().parents[2] / "site-v3/dados/rodovias.json"


def main() -> None:
    with SessionLocal() as db:
        padrao = catastrofes.rodovias(db)
        if not padrao:
            raise SystemExit("Sem dados: rode antes a coleta prf-pessoas neste banco.")
        saida = {"/catastrofes/rodovias": padrao}
        for ano in padrao["anos"]:
            saida[f"/catastrofes/rodovias?ano={ano}"] = catastrofes.rodovias(db, ano)
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":"), default=str), "utf-8")
    print({k: (v.get("total") or {}) if isinstance(v.get("total"), dict) else v.get("acidentes") for k, v in saida.items()}, SAIDA.stat().st_size)


if __name__ == "__main__":
    main()
