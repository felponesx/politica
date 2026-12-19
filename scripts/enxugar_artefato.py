"""Enxuga uma cópia BAIXADA do artefato publicado (dados/ e midia/), sem mudar o que as telas mostram.

Uso:  python -m scripts.enxugar_artefato <pasta_da_copia> [--midia site/midia] [--aplicar]

Sem --aplicar só mostra o que faria. Com --aplicar grava os arquivos mudados na própria pasta e escreve
<pasta>/enxugar_relatorio.json com a lista de arquivos alterados, criados e removidos (para publicar).

O que faz:
1. Tira das partes s<N> as chaves que também estão num pacote SEM restrição de tela (manifest.pacotes[..].telas vazio):
   o site lê esses pacotes primeiro em qualquer tela, então a cópia na parte nunca é usada.
2. Tira as respostas que nenhuma tela pede (NAO_USADAS) das partes, dos pacotes, do manifest e o arquivo g/ delas
   quando ninguém mais aponta para ele.
3. Prêmios: as imagens de midia/premios/*.webp vão para dentro da resposta /premios (data URI) num arquivo g/ só
   dela, e os 36+ arquivos de imagem deixam de ser publicados (o limite do artefato é de 512 arquivos).
   O site usa prmSrc() para aceitar o data URI ou o caminho antigo.
4. Tira do manifest os campos que o site não lê (contagem, consultas, bytes).
"""
from __future__ import annotations

import base64
import glob
import hashlib
import json
import os
import re
import sys

# rotas que nenhuma tela do site pede (conferido em 17/12/2026 procurando o caminho no index.html)
NAO_USADAS = ("/ocorrencias", "/caged", "/acidentes-rodovias", "/escandalos-fila", "/fidelidade",
              "/doadores", "/diarios-oficiais", "/empresas-setores")
MANIFEST_SEM_USO = ("contagem", "consultas", "bytes")


def _dump(o) -> str:
    return json.dumps(o, ensure_ascii=False, separators=(",", ":"))


def _nao_usada(k: str) -> bool:
    cam = k.split("?")[0].split("#")[0]
    return any(cam == p or cam.startswith(p + "/") for p in NAO_USADAS)


def _arquivos_g(o, acc: set):
    if isinstance(o, dict):
        a = o.get("__arquivo")
        if isinstance(a, str):
            acc.add(a)
        for v in o.values():
            _arquivos_g(v, acc)
    elif isinstance(o, list):
        for v in o:
            _arquivos_g(v, acc)


def enxugar(pasta: str, midia: str | None = None) -> dict:
    dados = os.path.join(pasta, "dados")
    man_arq = os.path.join(dados, "manifest.json")
    man = json.load(open(man_arq, encoding="utf-8"))
    partes = {f: json.load(open(f, encoding="utf-8")) for f in glob.glob(os.path.join(dados, "s*.json"))}
    pacotes = {f: json.load(open(f, encoding="utf-8")) for f in glob.glob(os.path.join(dados, "p", "*.json"))}
    mudou, criados, removidos = set(), set(), set()
    antes = {f: len(_dump(d).encode()) for f, d in {**partes, **pacotes}.items()}

    # 1. cópias repetidas
    livres = set()
    for arq, p in (man.get("pacotes") or {}).items():
        if not p.get("telas"):
            livres.update(p.get("chaves") or [])
    for f, d in partes.items():
        for k in [k for k in d if k in livres]:
            del d[k]
            mudou.add(f)

    # 2. respostas sem tela
    g_soltos = set()
    for f, d in {**partes, **pacotes}.items():
        for k in [k for k in d if _nao_usada(k)]:
            _arquivos_g(d[k], g_soltos)
            del d[k]
            mudou.add(f)
    for p in (man.get("pacotes") or {}).values():
        if p.get("chaves"):
            p["chaves"] = [k for k in p["chaves"] if not _nao_usada(k)]
    for campo in ("totais", "bases"):
        if isinstance(man.get(campo), dict):
            for k in [k for k in man[campo] if _nao_usada(k)]:
                del man[campo][k]

    # 3. imagens dos prêmios dentro da resposta /premios
    if midia:
        for f, d in {**pacotes, **partes}.items():
            v = d.get("/premios")
            if not isinstance(v, dict) or "__arquivo" in v:
                continue
            s = _dump(v)
            nomes = sorted(set(re.findall(r'"(premios/[\w-]+\.webp)"', s)))
            if not nomes:
                continue
            for n in nomes:
                arq = os.path.join(midia, n)
                if os.path.exists(arq):
                    uri = "data:image/webp;base64," + base64.b64encode(open(arq, "rb").read()).decode()
                    s = s.replace(f'"{n}"', f'"{uri}"')
                    removidos.add("midia/" + n)
            corpo = s.encode()
            nome_g = "g/" + hashlib.sha256(corpo).hexdigest()[:8] + ".json"
            os.makedirs(os.path.join(dados, "g"), exist_ok=True)
            open(os.path.join(dados, nome_g), "wb").write(corpo)
            criados.add("dados/" + nome_g)
            d["/premios"] = {"__arquivo": nome_g}
            mudou.add(f)

    # g/ que ninguém mais aponta
    usados = set()
    for d in list(partes.values()) + list(pacotes.values()):
        _arquivos_g(d, usados)
    for g in g_soltos - usados:
        removidos.add("dados/" + g)

    for campo in MANIFEST_SEM_USO:
        man.pop(campo, None)

    depois = {f: len(_dump(d).encode()) for f, d in {**partes, **pacotes}.items()}
    rel = {
        "alterados": sorted(os.path.relpath(f, pasta) for f in mudou) + ["dados/manifest.json"],
        "criados": sorted(criados),
        "removidos": sorted(removidos),
        "bytes_economizados_dados": sum(antes[f] - depois[f] for f in mudou),
    }
    return {"rel": rel, "partes": partes, "pacotes": pacotes, "man": man, "mudou": mudou}


def main(argv: list[str]) -> None:
    if not argv:
        print(__doc__)
        sys.exit(1)
    pasta = argv[0]
    midia = argv[argv.index("--midia") + 1] if "--midia" in argv else None
    r = enxugar(pasta, midia)
    if "--aplicar" in argv:
        for f in r["mudou"]:
            d = r["partes"][f] if f in r["partes"] else r["pacotes"][f]
            open(f, "w", encoding="utf-8").write(_dump(d))
        open(os.path.join(pasta, "dados", "manifest.json"), "w", encoding="utf-8").write(_dump(r["man"]))
        for f in r["rel"]["removidos"]:
            if f.startswith("dados/") and os.path.exists(os.path.join(pasta, f)):
                os.remove(os.path.join(pasta, f))
        json.dump(r["rel"], open(os.path.join(pasta, "enxugar_relatorio.json"), "w"), ensure_ascii=False, indent=1)
    print(json.dumps(r["rel"], ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main(sys.argv[1:])
