"""Consertos nos dados da cópia, feitos ao montar a V3 (a cópia de origem nunca é alterada: cada arquivo mexido é regravado na pasta de saída).

1. CPF: documento de 11 dígitos válido em campo de fornecedor é de pessoa física. O número sai (fica `pessoa_fisica: true`) e a ficha
   `/empresas/<CPF>` deixa de existir. O CPF escrito no meio de um nome ou texto ("FULANO DE TAL 12345678909") também sai.
2. Resposta de erro guardada em pacote (ex.: "/concursos" 404 em p/geral.json) escondia a resposta boa de outro pacote: a de erro sai.
3. Composição dos partidos: a resposta da cópia estava toda vazia; é recontada das listas oficiais que a própria cópia traz
   (deputados e senadores em exercício; eleitos do TSE).
4. Acidentes por estado (PRF): respostas prontas em site-v3/dados/rodovias.json.
5. Bancada na ficha de cada estado: recontada só com quem está no cargo (a resposta guardada somava 526 deputados).
6. Obra com valor suspeito vai para o fim da lista; leilão de prefeitura sai dos concursos; imagem de prêmio toda preta sai.
"""
from __future__ import annotations

import base64
import gzip
import json
import re
from collections import Counter
from pathlib import Path

from scripts.v2.cpf import valido

EXTRAS = Path(__file__).resolve().parents[2] / "site-v3/dados"
CAMPO_DOC = re.compile(r"cnpj|cpf|documento", re.I)
NO_TEXTO = re.compile(r" ?(?<![\d.,/\-])\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?![\d/])")
CARGOS = {"assembleia": "DEPUTADO ESTADUAL,DEPUTADO DISTRITAL", "governador": "GOVERNADOR", "prefeito": "PREFEITO", "presidente": "PRESIDENTE"}


def ler(arq: Path):
    d = json.loads(arq.read_text("utf-8"))
    if isinstance(d, dict) and "__z" in d:
        return json.loads(gzip.decompress(base64.b64decode(d["__z"]))), True
    return d, False


def gravar(arq: Path, d, comprimido: bool) -> None:
    t = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
    if comprimido:
        t = json.dumps({"__z": base64.b64encode(gzip.compress(t.encode("utf-8"), 9, mtime=0)).decode("ascii")})
    arq.unlink(missing_ok=True)                        
    arq.write_text(t, "utf-8")


def eh_cpf(v) -> bool:
    return isinstance(v, str) and bool(re.fullmatch(r"[\d.\-/ ]{11,14}", v)) and valido(re.sub(r"\D", "", v))


def texto_sem_cpf(t: str) -> tuple[str, int]:
    """CPF válido no meio de um texto com letras (um código só de números, como o do candidato no TSE, não é mexido)."""
    n = 0

    def troca(m):
        nonlocal n
        if not valido(re.sub(r"\D", "", m[0])):
            return m[0]
        n += 1
        return ""
    novo = NO_TEXTO.sub(troca, t) if re.search(r"[A-Za-zÀ-ÿ]", t) else t
    return (re.sub(r"\s+(CPF|C\.P\.F\.?)?\s*(?=$|[,;)])", "", novo).strip() if n else t), n


def sem_cpf(v) -> int:
    """Apaga CPF dos campos de documento e do meio dos textos, em qualquer profundidade (inclusive respostas comprimidas). Devolve quantos saíram."""
    n = 0
    if isinstance(v, dict):
        if isinstance(v.get("__gz"), str):
            x = json.loads(gzip.decompress(base64.b64decode(v["__gz"])))
            n = sem_cpf(x)
            if n:
                v["__gz"] = base64.b64encode(gzip.compress(json.dumps(x, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), 9, mtime=0)).decode("ascii")
            return n
        for k in list(v):
            if isinstance(v[k], str):
                v[k], t = texto_sem_cpf(v[k])
                n += t
            if CAMPO_DOC.search(k) and eh_cpf(v[k]):
                v[k] = None
                v["pessoa_fisica"] = True
                n += 1
            else:
                n += sem_cpf(v[k])
    elif isinstance(v, list):
        for i, x in enumerate(v):
            if isinstance(x, str):
                v[i], t = texto_sem_cpf(x)
                n += t
            else:
                n += sem_cpf(x)
    return n


def _erro(v) -> bool:
    return isinstance(v, dict) and v.get("__status", 200) >= 400


def _contar(itens: list[dict], fonte: str, ano: int | None = None) -> dict | None:
    if not itens:
        return None
    tot, por_uf = Counter(), {}
    for x in itens:
        p = x.get("partido") or "S/PARTIDO"
        tot[p] += 1
        por_uf.setdefault(x.get("uf"), Counter())[p] += 1
    d = {"partidos": dict(sorted(tot.items(), key=lambda t: -t[1])), "por_uf": {u: dict(c) for u, c in por_uf.items()}, "fonte": fonte}
    if ano:
        d.update(ano=ano, ufs_com_dados=sorted(u for u in por_uf if u))
    return d


def composicao(resposta) -> dict:
    """Mesma conta da API (`GET /partidos/composicao`), feita das listas da cópia."""
    parl = [x for x in resposta("/parlamentares")["itens"] if x.get("em_exercicio")]
    d = {"camara": _contar([x for x in parl if x["casa"] == "camara"], "Câmara dos Deputados"),
         "senado": _contar([x for x in parl if x["casa"] == "senado"], "Senado Federal")}
    for casa, cargo in CARGOS.items():
        r = resposta(f"/candidatos?cargo={cargo}&eleitos=true")
        it = (r or {}).get("itens") or []
        d[casa] = _contar(it, "TSE — candidatos eleitos", max((x["ano"] for x in it), default=None))
    return d


def corrigir(dados: Path) -> dict:
    man = json.loads((dados / "manifest.json").read_text("utf-8"))
    nomes = [f"s{i}.json" for i in range(man["shards"])] + list(man["pacotes"])
    A = {n: ler(dados / n) for n in nomes if (dados / n).exists()}
    mudou: set[str] = set()
    rel = {"cpf": 0, "fichas_cpf": [], "erros_que_escondiam": 0, "extras": []}

    # 1. CPF
    for n, (d, _) in A.items():
        if not isinstance(d, dict):
            continue
        for k in [k for k in d if re.fullmatch(r"/(empresas|fornecedores)/\d{11}", k) and valido(k.rsplit("/", 1)[1])]:
            del d[k]
            rel["fichas_cpf"].append(n)
            mudou.add(n)
        t = sem_cpf(d)
        if t:
            rel["cpf"] += t
            mudou.add(n)
    for arq in sorted((dados / "g").glob("*.json")):
        d, z = ler(arq)
        t = sem_cpf(d)
        if t:
            rel["cpf"] += t
            gravar(arq, d, z)

    # 2. respostas de erro que escondem uma boa
    boas = {k for d, _ in A.values() if isinstance(d, dict) for k, v in d.items() if not _erro(v)}
    for n, (d, _) in A.items():
        ruins = [k for k, v in d.items() if _erro(v) and k in boas] if isinstance(d, dict) else []
        for k in ruins:
            del d[k]
        if ruins:
            rel["erros_que_escondiam"] += len(ruins)
            mudou.add(n)

    # 3 e 4. respostas refeitas
    def resposta(k):
        for d, _ in A.values():
            if isinstance(d, dict) and k in d and not _erro(d[k]):
                v = d[k]
                return ler(dados / v["__arquivo"])[0] if isinstance(v, dict) and "__arquivo" in v else v
        return None
    novas = {"/partidos/composicao": composicao(resposta)}
    for arq in sorted(EXTRAS.glob("*.json")):
        novas.update(json.loads(arq.read_text("utf-8")))
    # obras com valor declarado impossível ("a conferir") vão para o fim da lista, que é por valor
    for n, (d, _) in A.items():
        if isinstance(d, dict) and isinstance(d.get("/obras"), dict):
            alvo = d["/obras"]
            arq = dados / alvo["__arquivo"] if "__arquivo" in alvo else None
            x, z = ler(arq) if arq else (alvo, False)
            x["itens"].sort(key=lambda o: bool(o.get("valor_suspeito")))
            if arq:
                gravar(arq, x, z)
            else:
                mudou.add(n)
    # bancada na ficha de cada estado: só quem está no cargo hoje (a resposta guardada contava também quem já saiu: 526 deputados)
    comp = novas["/partidos/composicao"]
    for n, (d, _) in A.items():
        for k, v in (d.items() if isinstance(d, dict) else ()):
            m = re.fullmatch(r"/estados/([A-Z]{2})/resumo", k)
            if not m or not isinstance(v, dict) or "bancada" not in v or not comp["camara"] or not comp["senado"]:
                continue
            certo = {"deputados": sum(comp["camara"]["por_uf"].get(m[1], {}).values()), "senadores": sum(comp["senado"]["por_uf"].get(m[1], {}).values())}
            if v["bancada"] != certo:
                v["bancada"] = certo
                rel["bancadas"] = rel.get("bancadas", 0) + 1
                mudou.add(n)
    # leilão de prefeitura que entrou na lista de concursos (o texto diz "empresas interessadas em participar do leilão")
    for n, (d, _) in A.items():
        c = d.get("/concursos") if isinstance(d, dict) else None
        if isinstance(c, dict) and c.get("itens"):
            fora = [x for x in c["itens"] if re.search(r"empresas interessadas em participar do leil", x.get("resumo") or "", re.I)]
            for x in fora:
                c["itens"].remove(x)
                c["total"] -= 1
                c["atos"][x["ato"]]["qtd"] -= 1
                c["areas"][x["area"]] -= 1
                c["esferas"][x["esfera"]] -= 1
                mudou.add(n)
            rel["leiloes_fora_dos_concursos"] = rel.get("leiloes_fora_dos_concursos", 0) + len(fora)
    # prêmios: figura transparente que virou um quadrado preto liso na conversão (menos de 600 letras em base64 não é foto)
    pr = resposta("/premios")
    if isinstance(pr, dict):
        for e in (e for c in pr["categorias"] for g in c["grupos"] for e in g["brasil"]):
            h = e.get("historia") or {}
            if str(h.get("imagem") or "").startswith("data:") and len(h["imagem"]) < 600:
                h["imagem"] = None
                rel["imagens_vazias"] = rel.get("imagens_vazias", 0) + 1
        for n, (d, _) in A.items():
            if isinstance(d, dict) and isinstance(d.get("/premios"), dict):
                if "__arquivo" in d["/premios"]:
                    arq = dados / d["/premios"]["__arquivo"]
                    gravar(arq, pr, ler(arq)[1])
                else:
                    d["/premios"] = pr
                    mudou.add(n)
    for k, v in novas.items():
        onde = [n for n, (d, _) in A.items() if isinstance(d, dict) and k in d] or ["p/geral.json"]
        for n in onde:
            A[n][0][k] = v
            mudou.add(n)
        rel["extras"].append(k)

    for n in mudou:
        gravar(dados / n, *A[n])
    # o índice dos pacotes diz só o que cada um tem de verdade
    for n, p in man["pacotes"].items():
        if n in A and isinstance(A[n][0], dict):
            tem = [k for k in A[n][0] if k.startswith("/")]
            p["chaves"] = [k for k in p["chaves"] if k in A[n][0]] + [k for k in tem if k not in set(p["chaves"])]
    man.pop("v2", None)
    gravar(dados / "manifest.json", man, False)
    rel["arquivos_regravados"] = len(mudou)
    rel["composicao"] = {c: sum(v["partidos"].values()) if v else None for c, v in novas["/partidos/composicao"].items()}
    return rel
