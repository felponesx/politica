"""Monta a V3: uma página só (index.html com o estilo e o programa dentro, como no original) sobre os dados corrigidos.

    python3 -m scripts.v3.montar_v3 <pasta_montada_v2> <saida> [--so-pagina]

Os dados e as fotos vêm da montagem da V2 (scripts/v2/montar_v2.py: respostas corrigidas, sem CPF, comprimidas), menos a pasta das
telas novas da V2, e passam pelos consertos de dados_v3.py. A pasta de origem só é lida.
"""
from __future__ import annotations

import base64
import gzip
import json
import re
import shutil
import sys
from pathlib import Path

from scripts.v3 import dados_v3

RAIZ = Path(__file__).resolve().parents[2]
SITE = RAIZ / "site-v3"


def pagina() -> str:
    h = (SITE / "index.html").read_text("utf-8")

    def css(m):
        return "<style>\n" + (SITE / m.group(1)).read_text("utf-8") + "\n</style>"

    def js(m):
        t = (SITE / m.group(1)).read_text("utf-8")
        if re.search(r"</script", t, re.I):
            raise SystemExit(f"{m.group(1)} tem </script> no texto: quebraria a página")
        return "<script>\n" + t + "\n</script>"

    h = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">', css, h)
    h = re.sub(r'<script src="(js/[^"]+)"></script>', js, h)
    if re.search(r'(?:src|href)="(?:js|css)/', h):
        raise SystemExit("sobrou arquivo de fora da página")
    return h


def ler_v2(nome: str) -> dict:
    d = json.loads((RAIZ / f"site-v2/dados/v2/{nome}.json").read_text("utf-8"))
    return json.loads(gzip.decompress(base64.b64decode(d["__gz"]))) if "__gz" in d else d


def contadores(arq: Path) -> None:
    """Gastômetro: a leitura do Gasto Brasil feita à parte (a do robô falhou) entra quando é mais nova que a do arquivo."""
    d = json.loads(arq.read_text("utf-8"))
    g = ler_v2("series")["contadores"]["gasto"]
    if g["quando"] > ((d.get("gastometro") or {}).get("ao_vivo") or {}).get("quando", ""):
        d["gastometro"] = {"por_segundo": g["taxa"], "total_base": g["base"], "ano": g["ano"], "data_base": g["quando"][:10], "fonte": f"{g['fonte']} — {g['link']}",
                           "referencia_url": g["link"], "nota": g["nota"], "base": "contagem do Gasto Brasil (CACB/ACSP)", "por_esfera": {"U": g["uniao"], "EM": g["outros"]},
                           "ao_vivo": {"base": g["base"], "quando": g["quando"], "taxa": g["taxa"]}}
    arq.unlink()                                        # grava um arquivo novo
    arq.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), "utf-8")


def contratos_a_conferir() -> dict:
    d = ler_v2("conferencia")
    return {"contratos": [{"id": int(a["l"].split("/")[1]), "v": a["v"], "m": a["m"]} for a in d["alertas"] if a["t"] == "contrato-valor"]}


def montar(origem: Path, saida: Path, so_pagina: bool) -> dict:
    rel = {}
    if not so_pagina:
        if saida.exists():
            if not (saida / ".v3").exists():
                raise SystemExit(f"{saida} já existe e não foi criada por este programa")
            shutil.rmtree(saida)
        saida.mkdir(parents=True)
        (saida / ".v3").write_text("pasta gerada por scripts/v3/montar_v3.py\n")
        shutil.copytree(origem / "dados", saida / "dados", ignore=shutil.ignore_patterns("v2"))
        shutil.copytree(origem / "midia", saida / "midia")
        contadores(saida / "dados/contadores_externos.json")
        rel["dados"] = dados_v3.corrigir(saida / "dados")
    (saida / "dados/conferir.json").write_text(json.dumps(contratos_a_conferir(), ensure_ascii=False, separators=(",", ":")), "utf-8")
    (saida / "index.html").write_text(pagina(), "utf-8")
    A = [f for f in saida.rglob("*") if f.is_file() and f.name != ".v3"]
    return {**rel, "arquivos": len(A), "MB": round(sum(f.stat().st_size for f in A) / 1048576, 1), "pagina_KB": round((saida / "index.html").stat().st_size / 1024)}


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    print(json.dumps(montar(Path(a[0]), Path(a[1]), "--so-pagina" in sys.argv), ensure_ascii=False))
