"""Grava na cópia estática o guia da reforma tributária e as regras da calculadora de impostos: as chaves /reforma-tributaria e /tributos/calculadora dentro de p/geral.json (sem criar arquivo novo: o Artifact está no limite de arquivos).

Uso: python -m scripts.reforma_copia [site/dados]
Precisa de app/dados/reforma_tributaria.json e app/dados/calculadora_tributos.json. Atualiza o manifest (pacotes["p/geral.json"].chaves). Se o pacote não existir, cria p/reforma.json.
"""
from __future__ import annotations

import base64, gzip, json
import os
import sys
from pathlib import Path

os.environ.setdefault("LIMITE_REQ_POR_MINUTO", "0")
os.environ.setdefault("LIMITE_PESADO_POR_MINUTO", "0")

from app import calculadora_tributos, reforma_tributaria  # noqa: E402

CHAVE = "/reforma-tributaria"
CHAVE_CALC = "/tributos/calculadora"
CHAVE_OCUP = "/tributos/ocupacoes"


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
    calc = calculadora_tributos.regras()
    if calc is not None:
        d[CHAVE_CALC] = calc
    ocup = calculadora_tributos.ocupacoes()
    if ocup is not None:  # ~1.800 itens: vai comprimido (gzip em base64) e o site abre no navegador
        bruto = json.dumps(ocup, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        d[CHAVE_OCUP] = {"__gz": base64.b64encode(gzip.compress(bruto, 9)).decode("ascii")}
    caminho.parent.mkdir(exist_ok=True)
    caminho.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    p = pacotes.setdefault(arq, {"chaves": []})
    p["chaves"] = sorted(set(p["chaves"]) | {CHAVE} | ({CHAVE_CALC} if calc is not None else set()) | ({CHAVE_OCUP} if ocup is not None else set()))
    (pasta / "manifest.json").write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{arq}: chaves {CHAVE} e {CHAVE_CALC} gravadas ({caminho.stat().st_size // 1024} KB no pacote)")


if __name__ == "__main__":
    gravar(Path(sys.argv[1] if len(sys.argv) > 1 else "site/dados"))
