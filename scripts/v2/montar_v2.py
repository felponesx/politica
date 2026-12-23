"""Monta a pasta completa da V2 (página, dados corrigidos e mídia), pronta para abrir no navegador ou subir como artefato.

    python3 -m scripts.v2.montar_v2 <copia_original> <correcoes.jsonx> <pasta_ultimos> <saida> [--partes 128] [--rapido]

A cópia original é só lida. As respostas corrigidas (scripts/v2/aplicar_copia.py) entram no lugar das antigas, em qualquer arquivo em que
apareçam; partes, pacotes e respostas grandes vão comprimidos ({"__z": gzip em base64}); as chaves são redistribuídas em menos partes.
"""
from __future__ import annotations

import base64
import gzip
import hashlib
import json
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from .cpf import limpar_json

RAIZ = Path(__file__).resolve().parents[2]
GRANDE = 150_000
LIMITE_ARQUIVOS, LIMITE_BYTES = 512, 256 * 1024 * 1024


def fnv(s: str) -> int:
    h = 0x811C9DC5
    for ch in s:
        h = ((h ^ ord(ch)) * 0x01000193) & 0xFFFFFFFF
    return h


def j(v) -> str:
    return json.dumps(v, ensure_ascii=False, separators=(",", ":"))


def grava(t: tuple[str, str, int]) -> int:
    arq, s, nivel = t
    s, _ = limpar_json(s)                               # nenhum CPF sai na V2
    if len(s) > 4000:
        b = j({"__z": base64.b64encode(gzip.compress(s.encode("utf-8"), nivel, mtime=0)).decode("ascii")})
        if len(b) < len(s):
            s = b
    p = Path(arq)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(s, "utf-8")
    return p.stat().st_size


def montar(base: Path, correcoes: Path, ultimos: Path, saida: Path, partes: int = 128, nivel: int = 9) -> dict:
    d = base / "dados"
    m = json.loads((d / "manifest.json").read_text("utf-8"))
    if saida.exists():
        if not (saida / ".v2").exists():
            raise SystemExit(f"{saida} já existe e não foi criada por este programa; escolha outra pasta")
        shutil.rmtree(saida)
    (saida / "dados").mkdir(parents=True)
    (saida / ".v2").write_text("pasta gerada por scripts/v2/montar_v2.py\n")
    novo = json.loads(correcoes.read_text("utf-8"))
    chaves: dict[str, object] = {}
    for n in range(m["shards"]):
        f = d / f"s{n}.json"
        if f.exists():
            chaves.update(json.loads(f.read_text("utf-8")))
    trabalhos: list[tuple[str, str, int]] = []
    usados: set[str] = set()

    def guarda(v):
        """valor novo: grande vai num arquivo só dele, com o marcador no lugar"""
        s = j(v)
        if len(s) <= GRANDE:
            return v
        nome = "g/" + hashlib.sha256(s.encode("utf-8")).hexdigest()[:8] + ".json"
        if nome not in usados:
            usados.add(nome)
            trabalhos.append((str(saida / "dados" / nome), s, nivel))
        return {"__arquivo": nome}

    pronto = {k: guarda(v) for k, v in novo.items() if not k.startswith("/v2/")}
    nos_pacotes: set[str] = set()
    refs: set[str] = set()

    def ref(v):
        if isinstance(v, dict) and "__arquivo" in v:
            refs.add(v["__arquivo"])

    for arq, p in m["pacotes"].items():
        x = json.loads((d / arq).read_text("utf-8"))
        # pacote que promete chave que não tem faz o site procurar à toa: vale o que está no arquivo
        for k in list(x):
            if k in pronto:
                x[k] = pronto[k]
            ref(x[k])
        if arq.startswith("p/famosos-fotos-"):
            n = arq[len("p/famosos-fotos-"):-5]
            for v in x.values():
                v["__sprite"]["url"] = f"dados/p/famosos-fotos-{n}.webp"
        p["chaves"] = [k for k in x if not k.startswith("__")]
        nos_pacotes.update(k for k in x if not p.get("telas"))
        trabalhos.append((str(saida / "dados" / arq), j(x), nivel))
    for k, v in pronto.items():
        if k in chaves or k not in nos_pacotes:
            chaves[k] = v
    P: list[dict] = [{} for _ in range(partes)]
    for k in sorted(chaves):
        ref(chaves[k])
        P[fnv(k) % partes][k] = chaves[k]
    for n, x in enumerate(P):
        trabalhos.append((str(saida / "dados" / f"s{n}.json"), j(x), nivel))
    falta = []
    for g in sorted(refs - usados):
        if (d / g).exists():
            trabalhos.append((str(saida / "dados" / g), (d / g).read_text("utf-8"), nivel))
        else:
            falta.append(g)
    m["shards"] = partes
    m["v2"] = {"respostas_corrigidas": len(pronto), "montado_de": m["gerado_em"]}
    trabalhos.append((str(saida / "dados" / "manifest.json"), j(m), 0))
    with ProcessPoolExecutor() as ex:
        list(ex.map(grava, trabalhos, chunksize=4))
    (saida / "dados" / "manifest.json").write_text(j(m), "utf-8")
    for n in ("noticias.json", "contadores_externos.json"):
        o = ultimos / n if (ultimos / n).exists() else d / n
        if o.exists():
            shutil.copy(o, saida / "dados" / n)
    for f in sorted((RAIZ / "site/dados/p").glob("famosos-fotos-*.webp")):
        shutil.copy(f, saida / "dados" / "p" / f.name)
    shutil.copytree(RAIZ / "site-v2/dados/v2", saida / "dados/v2")
    shutil.copytree(base / "midia", saida / "midia")
    for x in ("index.html", "css", "js"):
        o = RAIZ / "site-v2" / x
        (shutil.copytree if o.is_dir() else shutil.copy)(o, saida / x)
    A = [f for f in saida.rglob("*") if f.is_file() and f.name != ".v2"]
    return {"arquivos": len(A), "MB": round(sum(f.stat().st_size for f in A) / 1048576, 1), "respostas_corrigidas": len(pronto),
            "marcadores_sem_arquivo": falta, "maior_MB": round(max(f.stat().st_size for f in A) / 1048576, 1)}


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    n = int(sys.argv[sys.argv.index("--partes") + 1]) if "--partes" in sys.argv else 128
    a = [x for x in a if not x.isdigit()]
    r = montar(Path(a[0]), Path(a[1]), Path(a[2]), Path(a[3]), n, 6 if "--rapido" in sys.argv else 9)
    print(r)
    if r["arquivos"] > LIMITE_ARQUIVOS or r["MB"] * 1048576 > LIMITE_BYTES:
        raise SystemExit("passou do limite do artefato (512 arquivos, 256 MiB)")
