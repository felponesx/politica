"""Aba "Multas": multas e penalidades que agências aplicam a empresas reguladas (concessões, setor financeiro).

Uso:
    python -m scripts.multas [--so-resumo]      # baixa as fontes e grava app/dados/multas.json
    MULTAS_CACHE=/pasta                         # guarda os arquivos baixados (retoma sem baixar de novo; apague para atualizar)

Fontes (todas dados abertos, sem chave):
  * ANEEL — Auto de Infração (energia: distribuidoras, transmissoras, geradoras; ANEEL e agências estaduais conveniadas).
    Cada linha é um auto: valor lançado, decisão em 1º grau ("juízo") e da Diretoria, valor depois da decisão.
  * ANTT — Penalidades (ferrovias, SUFER): autos de infração das concessionárias, decisão de 1ª e 2ª instância, pagamento e situação do processo.
  * Banco Central — Processo Administrativo Sancionador, penalidades aplicadas (API OData Olinda): multa de 1ª e 2ª instância e situação (multa paga, vencida...).
  * ANTT — SIFAMA, autos de infração do transporte rodoviário de passageiros e de cargas: só contagens por tipo de infração, estado e mês (não traz empresa nem valor).

Regras: só PESSOA JURÍDICA (CNPJ com 14 dígitos; CPF nunca entra); o valor é do tipo que a fonte diz (lançado, após decisão, pago) e tipos diferentes NUNCA se somam
entre fontes; "sem valor" fica nulo, nunca zero; multa aplicada não é multa paga nem prova de dívida (pode ter sido cancelada, reduzida ou estar na Justiça).
"""
from __future__ import annotations

import csv
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

UA = "Mozilla/5.0 (BRASILMais; painel de dados publicos)"
SAIDA = Path(__file__).resolve().parent.parent / "app" / "dados" / "multas.json"
CACHE = Path(os.environ["MULTAS_CACHE"]) if os.environ.get("MULTAS_CACHE") else None

URL_ANEEL = "https://dadosabertos.aneel.gov.br/dataset/4d690c9d-8158-4b04-ae44-7d3de8616271/resource/f221158a-93a3-423f-b794-4312b6985a24/download/auto-infracao.csv"
URL_ANTT_PACOTE = "https://dados.antt.gov.br/api/3/action/package_show?id={}"
URL_BCB = "https://olinda.bcb.gov.br/olinda/servico/Gepad_QuadroPenalidades/versao/v1/odata/QuadroGeralProcessoAdministrativoSancionador"
ANTT_FERRO = "controle-de-penalidades-aplicadas"
ANTT_ROD = {"passageiros": "sifama-autos-de-infracao-passageiros", "cargas": "sifama-autos-de-infracao-cargas"}
ANOS_ROD = range(2018, 2030)

PAGAS_BCB = {"MULTA PAGA"}


def log(*a):
    print(*a, file=sys.stderr, flush=True)


# ------------------------------------------------------------------ utilidades
def baixar(url: str, tentativas: int = 4, timeout: int = 150) -> bytes:
    if CACHE:
        CACHE.mkdir(parents=True, exist_ok=True)
        arq = CACHE / re.sub(r"[^A-Za-z0-9]+", "_", url)[-120:]
        if arq.exists():
            return arq.read_bytes()
    ultimo = None
    for t in range(tentativas):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"}), timeout=timeout) as r:
                dados = r.read()
            if CACHE:
                arq.write_bytes(dados)
            return dados
        except urllib.error.HTTPError as e:
            ultimo = e
            if e.code in (404, 403):
                break
            time.sleep(4 * (t + 1))
        except Exception as e:
            ultimo = e
            time.sleep(4 * (t + 1))
    raise RuntimeError(f"não consegui baixar {url}: {ultimo}")


def numero(v) -> float | None:
    """Número no padrão brasileiro ("1.234,56") ou já numérico; vazio vira None (nunca 0)."""
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).strip().replace("R$", "").replace(" ", "")
    if not s:
        return None
    if "," in s:
        s = s.replace(".", "").replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


def so_digitos(s) -> str:
    return re.sub(r"\D", "", str(s or ""))


def cnpj_ok(s) -> str | None:
    d = so_digitos(s)
    return d if len(d) == 14 else None


def limpa(s) -> str:
    return " ".join(str(s or "").split())


def nome_limpo(s) -> str:
    """Nome de empresa sem o ' -' solto que algumas fontes deixam no fim."""
    return re.sub(r"\s*-\s*$", "", limpa(s))


MINUSCULAS = {"de", "da", "do", "das", "dos", "e", "em", "para", "a", "o"}
SIGLAS = {"s/a", "s.a.", "s.a", "ltda", "ltda.", "me", "epp", "sa", "cvm", "dtvm", "ccvm", "bv", "bm", "pj"}


def nome_bonito(nome: str) -> str:
    """Nomes em CAIXA ALTA viram Título (as siglas S.A. e LTDA ficam em maiúsculas). Nomes que já têm minúsculas ficam como vieram."""
    n = limpa(nome)
    if not n or not n.isupper():
        return n
    saida = []
    for i, p in enumerate(n.split(" ")):
        b = p.lower()
        if b in SIGLAS:
            saida.append(p.upper())
        elif b in MINUSCULAS and i:
            saida.append(b)
        else:
            saida.append(b.capitalize())
    return " ".join(saida)


def data_iso(s) -> str | None:
    s = str(s or "").strip()
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})", s)
    if m:
        return f"{m.group(1)}-{m.group(2)}-{m.group(3)}"
    m = re.match(r"^(\d{2})/(\d{2})/(\d{4})", s)
    if m:
        return f"{m.group(3)}-{m.group(2)}-{m.group(1)}"
    return None


def ano_de(d: str | None) -> int | None:
    return int(d[:4]) if d and d[:4].isdigit() else None


# ------------------------------------------------------------------ ANEEL
def ler_aneel(texto: str) -> list[dict]:
    """Autos de infração da ANEEL. Só pessoa jurídica (CNPJ de 14 dígitos)."""
    rd = csv.DictReader(io.StringIO(texto.lstrip("﻿")), delimiter=";")
    saida = []
    for r in rd:
        cnpj = cnpj_ok(r.get("NumCPFCNPJAgenteFiscalizado"))
        if not cnpj:
            continue
        v = numero(r.get("VlrPenalidade"))
        apos_dir, apos_juizo = numero(r.get("VlrMultaAposDiretoria")), numero(r.get("VlrMultaAposJuizo"))
        dec_dir, dec_juizo = limpa(r.get("DscDecisaoCompletaDiretoria")), limpa(r.get("DscDecisaoCompletaJuizo"))
        if r.get("DatDecisaoDiretoria") or dec_dir or apos_dir is not None:
            instancia, decisao, apos = "Diretoria", dec_dir, apos_dir
        elif r.get("DatDecisaoJuizo") or dec_juizo or apos_juizo is not None:
            instancia, decisao, apos = "1º grau", dec_juizo, apos_juizo
        else:
            instancia, decisao, apos = None, "", None
        saida.append({
            "nome": nome_limpo(r.get("NomAgenteFiscalizado")), "cnpj": cnpj, "data": data_iso(r.get("DatLavraturaAutoInfracao")),
            "agente": limpa(r.get("SigAgenteFiscalizador")), "natureza": limpa(r.get("NomNaturezaFiscalizacao")),
            "tipo": limpa(r.get("DscTipoPenalidade")), "valor": v, "apos": apos, "instancia": instancia, "decisao": decisao,
            "enquadramento": limpa(r.get("DscEnquadramentoAI"))[:160], "auto": limpa(r.get("NumAutoInfracao")),
        })
    return saida


# ------------------------------------------------------------------ ANTT ferrovias
DECISOES_OK = {"multa", "advertência", "cancelamento", "pendente", "não aplicável", "suspenso"}
SITUACOES_OK = ["ARQUIVADO", "JUDICIALIZADO", "EM TRÂMITE", "SUSPENSÃO ADMINISTRATIVA", "SUSPENSO"]


def decisao_ok(v) -> str:
    """Só os rótulos que a ANTT usa; qualquer texto solto (linhas quebradas do arquivo) vira 'outro'."""
    d = limpa(v).lower()
    return d if d in DECISOES_OK else ("outro" if d else "")


def situacao_ok(v) -> str:
    s = limpa(v).upper()
    return next((o for o in SITUACOES_OK if s.startswith(o[:14])), "OUTRO" if s else "")


def ler_antt_ferro(texto: str) -> list[dict]:
    """Penalidades ferroviárias (SUFER). valor_final: 2ª instância se manteve multa; 0 se cancelou ou converteu em advertência; senão a 1ª (em recurso ou sem recurso)."""
    rd = csv.reader(io.StringIO(texto), delimiter=";")
    cab = next(rd)
    ix = {limpa(c).lower().replace("ç", "c").replace("ã", "a").replace("�", "c"): i for i, c in enumerate(cab)}

    def col(*nomes):
        for n in nomes:
            for k, i in ix.items():
                if k.startswith(n):
                    return i
        raise ValueError(f"ANTT: coluna {nomes} não achada em {list(ix)[:10]}")

    i_proc, i_conc, i_trecho = col("processo_numero"), col("concessionaria"), col("trecho")
    i_ai, i_data, i_disp = col("n_ai_ni"), col("data_auto"), col("dispositivo")
    i_d1, i_v1, i_d2, i_v2 = col("decisao_1_instancia"), col("valor_penalidade_decisao_1"), col("decisao_2_instancia"), col("valor_penalidade_decisao_2")
    i_pg, i_vpg, i_sit = col("pagamento"), col("valor_pagamento"), col("situa")
    saida = []
    for r in rd:
        if len(r) <= i_sit:
            continue
        d1, d2 = decisao_ok(r[i_d1]), decisao_ok(r[i_d2])
        v1, v2, pago = numero(r[i_v1]), numero(r[i_v2]), numero(r[i_vpg])
        multa1 = d1 == "multa"
        if d2 == "multa" and v2:
            final = v2
        elif d2.startswith("cancel") or d2.startswith("advert"):
            final = 0.0 if multa1 else None
        elif multa1:
            final = v1
        else:
            final = None
        saida.append({
            "nome": limpa(r[i_conc]), "trecho": limpa(r[i_trecho]), "processo": limpa(r[i_proc]), "auto": limpa(r[i_ai]), "data": data_iso(r[i_data]),
            "dispositivo": limpa(r[i_disp])[:170], "d1": d1, "v1": v1 if multa1 else None, "d2": d2, "v2": v2 if (d2 == "multa") else None,
            "pago": pago if pago else None, "pagamento": limpa(r[i_pg]).lower(), "situacao": situacao_ok(r[i_sit]), "final": final,
            "mudou_2a": (multa1 and (d2.startswith("cancel") or d2.startswith("advert"))),
            "valor_cancelado": v1 if (multa1 and (d2.startswith("cancel") or d2.startswith("advert"))) else None,
        })
    return saida


# ------------------------------------------------------------------ Banco Central
def ler_bcb(linhas: list[dict]) -> list[dict]:
    """Penalidades do BC em PAS. Só CNPJ; (PAS, CNPJ) repetido conta uma vez. valor_final: multa da 2ª instância se houve; 0 se a 2ª diz 'não houve penalidade'."""
    vistos, saida = set(), []
    for r in linhas:
        cnpj = cnpj_ok(r.get("CPF_CNPJ"))
        if not cnpj:
            continue
        chave = (r.get("PAS"), cnpj)
        if chave in vistos:
            continue
        vistos.add(chave)
        t1, t2 = limpa(r.get("Tipo_penalidade_1_instancia")).upper(), limpa(r.get("Tipo_penalidade_2_instancia")).upper()
        v1, v2 = numero(r.get("Valor_da_multa_1_instancia")), numero(r.get("Valor_da_multa_2_instancia"))
        if t2 == "MULTA" and v2 is not None:
            final = v2
        elif t2 == "NÃO HOUVE PENALIDADE":
            final = 0.0
        elif t1 == "MULTA":
            final = v1
        else:
            final = None
        saida.append({
            "nome": nome_limpo(r.get("Nome")), "cnpj": cnpj, "pas": str(r.get("PAS") or ""), "data": data_iso(r.get("Data_da_decisao_1_instancia")),
            "t1": t1, "v1": v1 if t1 == "MULTA" else None, "recurso": limpa(r.get("Apresentou_recurso")).upper() == "SIM", "t2": t2,
            "v2": v2 if t2 == "MULTA" else None, "situacao": limpa(r.get("Situacao")).upper(), "final": final,
        })
    return saida


def baixar_bcb() -> list[dict]:
    linhas, skip = [], 0
    while True:
        d = json.loads(baixar(f"{URL_BCB}?$top=5000&$skip={skip}&$format=json"))["value"]
        linhas += d
        if len(d) < 5000:
            return linhas
        skip += 5000
        time.sleep(0.5)


# ------------------------------------------------------------------ ANTT rodoviária (contagens)
def ler_antt_rod(texto: str, escopo_padrao: str) -> list[dict]:
    rd = csv.DictReader(io.StringIO(texto.lstrip("﻿")), delimiter=";")
    saida = []
    for r in rd:
        n = numero(r.get("quantidade_autos"))
        if n is None:
            continue
        saida.append({"escopo": limpa(r.get("escopo_autuacao")).replace(" ? ", " – ") or escopo_padrao, "mes": limpa(r.get("mes")).upper(), "uf": limpa(r.get("uf")).upper()[:2],
                      "descricao": limpa(r.get("descricao_infracao"))[:200].replace(" ? ", " – "), "codigo": limpa(r.get("codigo_infracao")), "n": int(n)})
    return saida


def baixar_antt_rod() -> tuple[list[dict], list[str]]:
    todas, avisos = [], []
    for tipo, pacote in ANTT_ROD.items():
        meta = json.loads(baixar(URL_ANTT_PACOTE.format(pacote)))["result"]
        for res in meta["resources"]:
            m = re.search(r"(20\d\d)", res["name"])
            if res["format"] != "CSV" or not m or int(m.group(1)) not in ANOS_ROD:
                continue
            try:
                texto = baixar(res["url"]).decode("cp1252", "replace")
                for l in ler_antt_rod(texto, tipo):
                    l["ano"], l["tipo"] = int(m.group(1)), tipo
                    todas.append(l)
            except Exception as e:  # um ano que falha não derruba o resto
                avisos.append(f"ANTT rodoviária {tipo} {m.group(1)}: {e}")
    return todas, avisos


# ------------------------------------------------------------------ agregação
def soma(itens, chave) -> float | None:
    v = [chave(i) for i in itens if chave(i) is not None]
    return round(sum(v), 2) if v else None


def por_ano(itens, ano, valor, outros=None) -> list[list]:
    d = defaultdict(lambda: [0, 0.0, 0])
    for i in itens:
        a = ano(i)
        if a is None:
            continue
        d[a][0] += 1
        v = valor(i)
        if v is not None:
            d[a][1] += v
            d[a][2] += 1
    return [[a, d[a][0], round(d[a][1], 2), d[a][2]] for a in sorted(d)]


def montar(aneel, ferro, bcb, rod, avisos=None, hoje=None) -> dict:
    hoje = hoje or date.today().isoformat()
    ents: list[list] = []   # [nome, cnpj, fonte, n, valor_lancado, valor_final, pago, ano_min, ano_max]
    ent_id: dict = {}

    def entidade(fonte, nome, cnpj=None, setor=None):
        k = (fonte, cnpj or nome.upper())
        if k not in ent_id:
            ent_id[k] = len(ents)
            ents.append({"nome": nome, "cnpj": cnpj, "f": fonte, "nomes": Counter(), "n": 0, "lanc": 0.0, "fin": 0.0, "nfin": 0, "pago": 0.0, "npago": 0, "ano": [9999, 0]})
        e = ents[ent_id[k]]
        e["nomes"][nome] += 1
        return ent_id[k]

    # ---- ANEEL
    nat_idx, dec_idx = {}, {}
    rows_a = []
    for a in aneel:
        i = entidade("aneel", a["nome"], a["cnpj"])
        e = ents[i]
        e["n"] += 1
        if a["valor"] is not None:
            e["lanc"] += a["valor"]
        if a["apos"] is not None:
            e["fin"] += a["apos"]
            e["nfin"] += 1
        an = ano_de(a["data"])
        if an:
            e["ano"] = [min(e["ano"][0], an), max(e["ano"][1], an)]
        n = nat_idx.setdefault(a["natureza"] or "Não informada", len(nat_idx))
        d = dec_idx.setdefault((a["decisao"] or "")[:60], len(dec_idx))
        rows_a.append([i, a["data"], n, a["tipo"], a["valor"], a["apos"], a["instancia"], d, a["agente"], a["auto"]])
    # ---- ANTT ferrovias
    rows_f = []
    for f in ferro:
        i = entidade("ferro", f["nome"])
        e = ents[i]
        e["n"] += 1
        if f["v1"] is not None:
            e["lanc"] += f["v1"]
        if f["final"] is not None:
            e["fin"] += f["final"]
            e["nfin"] += 1
        if f["pago"] is not None:
            e["pago"] += f["pago"]
            e["npago"] += 1
        an = ano_de(f["data"])
        if an:
            e["ano"] = [min(e["ano"][0], an), max(e["ano"][1], an)]
        rows_f.append([i, f["data"], f["trecho"], f["auto"], f["dispositivo"], f["d1"], f["v1"], f["d2"], f["v2"], f["pago"], f["situacao"], f["final"], f["processo"]])
    # ---- BCB
    sit_idx = {}
    rows_b = []
    for b in bcb:
        i = entidade("bcb", nome_bonito(b["nome"]), b["cnpj"])
        e = ents[i]
        e["n"] += 1
        if b["v1"] is not None:
            e["lanc"] += b["v1"]
        if b["final"] is not None:
            e["fin"] += b["final"]
            e["nfin"] += 1
        if b["situacao"] in PAGAS_BCB and b["final"]:
            e["pago"] += b["final"]
            e["npago"] += 1
        an = ano_de(b["data"])
        if an:
            e["ano"] = [min(e["ano"][0], an), max(e["ano"][1], an)]
        s = sit_idx.setdefault(b["situacao"], len(sit_idx))
        rows_b.append([i, b["pas"], b["data"], b["t1"], b["v1"], 1 if b["recurso"] else 0, b["t2"], b["v2"], s, b["final"]])

    # entidades finais (nome mais frequente; ANEEL/ANTT em caixa normal)
    ents_out = []
    for e in ents:
        nome = e["nomes"].most_common(1)[0][0]
        ents_out.append([nome_bonito(nome) if e["f"] != "ferro" else nome, e["cnpj"], e["f"], e["n"], round(e["lanc"], 2) if e["lanc"] else None,
                         round(e["fin"], 2) if e["nfin"] else None, round(e["pago"], 2) if e["npago"] else None,
                         e["ano"][0] if e["ano"][1] else None, e["ano"][1] or None])

    # ---- resumos por fonte
    res_a = {
        "autos": len(aneel), "empresas": sum(1 for e in ents if e["f"] == "aneel"), "com_valor": sum(1 for a in aneel if a["valor"] is not None),
        "valor_lancado": soma(aneel, lambda a: a["valor"]), "decididos": sum(1 for a in aneel if a["instancia"]),
        "com_valor_apos": sum(1 for a in aneel if a["apos"] is not None), "valor_apos": soma(aneel, lambda a: a["apos"]),
        "lancado_dos_com_valor_apos": soma([a for a in aneel if a["apos"] is not None], lambda a: a["valor"]),
        "por_ano": por_ano(aneel, lambda a: ano_de(a["data"]), lambda a: a["valor"]),
        "por_tipo": Counter(a["tipo"] or "Não informado" for a in aneel).most_common(8),
        "por_agente": [[k, n, round(sum(a["valor"] or 0 for a in aneel if (a["agente"] or "—") == k), 2)] for k, n in Counter(a["agente"] or "—" for a in aneel).most_common(12)],
    }
    por_nat = defaultdict(lambda: [0, 0.0])
    for a in aneel:
        k = a["natureza"] or "Não informada"
        por_nat[k][0] += 1
        por_nat[k][1] += a["valor"] or 0
    res_a["por_natureza"] = sorted(([k, v[0], round(v[1], 2)] for k, v in por_nat.items()), key=lambda x: -x[2])[:14]

    def conta(itens, f):
        return sum(1 for i in itens if f(i))

    res_f = {
        "autos": len(ferro), "concessionarias": sum(1 for e in ents if e["f"] == "ferro"), "multas_1a": conta(ferro, lambda f: f["d1"] == "multa"),
        "valor_1a": soma(ferro, lambda f: f["v1"]), "valor_2a": soma(ferro, lambda f: f["v2"]), "valor_final": soma(ferro, lambda f: f["final"]),
        "pago": soma(ferro, lambda f: f["pago"]), "autos_pagos": conta(ferro, lambda f: f["pago"]),
        "mudaram_2a": conta(ferro, lambda f: f["mudou_2a"]), "valor_cancelado_2a": soma(ferro, lambda f: f["valor_cancelado"]),
        "por_ano": por_ano(ferro, lambda f: ano_de(f["data"]), lambda f: f["v1"]),
        "por_situacao": [[k, n, soma([f for f in ferro if f["situacao"] == k], lambda f: f["final"])] for k, n in Counter(f["situacao"] for f in ferro).most_common(6)],
        "por_decisao_1a": Counter(f["d1"].capitalize() or "—" for f in ferro).most_common(6),
    }
    res_b = {
        "processos": len(bcb), "empresas": sum(1 for e in ents if e["f"] == "bcb"), "multas": conta(bcb, lambda b: b["t1"] == "MULTA"),
        "valor_1a": soma(bcb, lambda b: b["v1"]), "valor_final": soma(bcb, lambda b: b["final"]), "com_recurso": conta(bcb, lambda b: b["recurso"]),
        "por_ano": por_ano(bcb, lambda b: ano_de(b["data"]), lambda b: b["final"]),
        "por_tipo": Counter(b["t1"] or "—" for b in bcb).most_common(8),
        "por_situacao": [[k, n, soma([b for b in bcb if b["situacao"] == k], lambda b: b["final"])] for k, n in Counter(b["situacao"] for b in bcb).most_common(12)],
    }
    # ---- rodoviária
    res_r = {"autos": sum(r["n"] for r in rod), "anos": sorted({r["ano"] for r in rod})}
    por_uf = Counter()
    por_ano_tipo = defaultdict(Counter)
    por_desc = defaultdict(Counter)
    for r in rod:
        if r["uf"]:
            por_uf[(r["uf"], r["tipo"])] += r["n"]
        por_ano_tipo[r["ano"]][r["tipo"]] += r["n"]
        por_desc[(r["tipo"], r["descricao"])][r["ano"]] += r["n"]
    res_r["por_uf"] = {t: {uf: n for (uf, tt), n in por_uf.items() if tt == t} for t in ANTT_ROD}
    res_r["por_ano"] = {str(a): dict(c) for a, c in sorted(por_ano_tipo.items())}
    por_escopo = defaultdict(Counter)
    for r in rod:
        por_escopo[r["tipo"]][r["escopo"]] += r["n"]
    res_r["por_escopo"] = {t: por_escopo[t].most_common(8) for t in ANTT_ROD}
    res_r["top_infracoes"] = {t: sorted(([d, sum(c.values())] for (tt, d), c in por_desc.items() if tt == t), key=lambda x: -x[1])[:15] for t in ANTT_ROD}

    return {
        "gerado": hoje,
        "avisos": avisos or [],
        "fontes": FONTES,
        "naturezas": list(nat_idx), "decisoes": list(dec_idx), "situacoes_bcb": list(sit_idx),
        "ents": ents_out,
        "aneel": {"colunas": COLS_ANEEL, "linhas": rows_a, "resumo": res_a},
        "ferro": {"colunas": COLS_FERRO, "linhas": rows_f, "resumo": res_f},
        "bcb": {"colunas": COLS_BCB, "linhas": rows_b, "resumo": res_b},
        "rod": res_r,
    }


COLS_ANEEL = ["ent", "data", "natureza", "tipo", "valor_lancado", "valor_apos_decisao", "instancia", "decisao", "agente", "auto"]
COLS_FERRO = ["ent", "data", "trecho", "auto", "dispositivo", "decisao_1a", "valor_1a", "decisao_2a", "valor_2a", "pago", "situacao", "valor_final", "processo"]
COLS_BCB = ["ent", "pas", "data", "tipo_1a", "valor_1a", "recurso", "tipo_2a", "valor_2a", "situacao", "valor_final"]
COLS_ENT = ["nome", "cnpj", "fonte", "autos", "valor_lancado", "valor_final", "pago", "ano_de", "ano_ate"]

FONTES = [
    {"id": "aneel", "nome": "ANEEL — Autos de infração", "setor": "Energia elétrica", "quem": "ANEEL e agências estaduais conveniadas (AGERGS, ARPE, ARSESP…)",
     "url": "https://dadosabertos.aneel.gov.br/dataset/auto-de-infracao", "valor": "valor lançado no auto; valor depois da decisão (1º grau ou Diretoria) quando há",
     "traz": "empresa, CNPJ, data, natureza da fiscalização, decisão e valor depois do recurso", "nao_traz": "se a multa foi paga",
     "aviso": "O valor lançado é o do auto de infração. Quando a empresa recorre, o valor pode cair ou o auto ser cancelado; só aparece o valor depois da decisão onde a ANEEL informa."},
    {"id": "ferro", "nome": "ANTT — Penalidades (ferrovias)", "setor": "Ferrovias (concessões)", "quem": "Superintendência de Transporte Ferroviário (SUFER) da ANTT",
     "url": "https://dados.antt.gov.br/dataset/controle-de-penalidades-aplicadas", "valor": "valor da multa na 1ª e na 2ª instância; pagamento registrado",
     "traz": "concessionária (sigla), trecho, dispositivo do contrato infringido, decisões, valor pago e situação do processo", "nao_traz": "CNPJ da concessionária",
     "aviso": "A concessionária aparece pela sigla que a ANTT usa. 'Judicializado' quer dizer que há ação na Justiça; o valor segue só como registrado pela ANTT."},
    {"id": "bcb", "nome": "Banco Central — Penalidades em PAS", "setor": "Mercado financeiro", "quem": "Banco Central do Brasil (Processo Administrativo Sancionador)",
     "url": "https://dadosabertos.bcb.gov.br/dataset/processo-administrativo-sancionador---penalidades-aplicadas", "valor": "multa de 1ª e 2ª instância; situação (paga, vencida, em cobrança…)",
     "traz": "nome e CNPJ (só pessoas jurídicas entram aqui), data da decisão, recurso e situação da multa", "nao_traz": "valor pago em reais (só a situação)",
     "aviso": "Só entram empresas (CNPJ). O valor 'final' é o da 2ª instância quando houve recurso decidido; 'Multa paga' é a situação que o BC informa, sem o valor recebido."},
    {"id": "rod", "nome": "ANTT — Autos de infração rodoviários (SIFAMA)", "setor": "Transporte rodoviário de passageiros e de cargas", "quem": "ANTT",
     "url": "https://dados.antt.gov.br/dataset/sifama-autos-de-infracao-passageiros", "valor": "só quantidade de autos (não há valor nem empresa)",
     "traz": "quantidade de autos por tipo de infração, estado e mês", "nao_traz": "empresa, valor, decisão",
     "aviso": "São contagens de autos lavrados, não de multas confirmadas nem pagas."},
]


def main(so_resumo=False):
    avisos = []
    log("ANEEL")
    aneel = ler_aneel(baixar(URL_ANEEL).decode("utf-8", "replace"))
    log("  autos PJ:", len(aneel))
    log("ANTT ferrovias")
    meta = json.loads(baixar(URL_ANTT_PACOTE.format(ANTT_FERRO)))["result"]
    url_f = next(r["url"] for r in meta["resources"] if r["format"] == "CSV")
    ferro = ler_antt_ferro(baixar(url_f).decode("cp1252", "replace"))
    log("  autos:", len(ferro))
    log("Banco Central")
    bcb = ler_bcb(baixar_bcb())
    log("  processos PJ:", len(bcb))
    log("ANTT rodoviária")
    rod, av = baixar_antt_rod()
    avisos += av
    log("  linhas:", len(rod))
    doc = montar(aneel, ferro, bcb, rod, avisos)
    if so_resumo:
        print(json.dumps({k: doc[k]["resumo"] if isinstance(doc[k], dict) and "resumo" in doc[k] else None for k in ("aneel", "ferro", "bcb")}, ensure_ascii=False, indent=1)[:6000])
        return
    SAIDA.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    log("gravado", SAIDA, SAIDA.stat().st_size // 1024, "KB; entidades:", len(doc["ents"]))


if __name__ == "__main__":
    main(so_resumo="--so-resumo" in sys.argv)
