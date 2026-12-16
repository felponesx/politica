"""Grava na cópia estática o guia da reforma tributária: a chave /reforma-tributaria dentro de p/geral.json (sem criar arquivo novo: o Artifact está no limite de arquivos).

Uso: python -m scripts.reforma_copia [site/dados]
Precisa de app/dados/reforma_tributaria.json. Atualiza o manifest (pacotes["p/geral.json"].chaves). Se o pacote não existir, cria p/reforma.json.
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

os.environ.setdefault("LIMITE_REQ_POR_MINUTO", "0")
os.environ.setdefault("LIMITE_PESADO_POR_MINUTO", "0")

from app import reforma_tributaria  # noqa: E402

CHAVE = "/reforma-tributaria"


def gravar(pasta: Path) -> None:
    guia = reforma_tributaria.guia()
    if guia is None:
        raise SystemExit("Sem app/dados/reforma_tributaria.json. Rode: python -m scripts.gera_reforma_dados")
    man = json.loads((pasta / "manifest.json").read_text(encoding="utf-8"))
    pacotes = man.setdefault("pacotes", {})
    arq = "p/geral.json" if "p/geral.json" in pacotes else "p/reforma.json"
    caminho = pasta / arq
    d = json.loads(caminho.read_text(encoding="utf-8")) if caminho.exists() else {}
    d[CHAVE] = guia
    caminho.parent.mkdir(exist_ok=True)
    caminho.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    p = pacotes.setdefault(arq, {"chaves": []})
    p["chaves"] = sorted(set(p["chaves"]) | {CHAVE})
    (pasta / "manifest.json").write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{arq}: chave {CHAVE} gravada ({caminho.stat().st_size // 1024} KB no pacote)")


if __name__ == "__main__":
    gravar(Path(sys.argv[1] if len(sys.argv) > 1 else "site/dados"))
