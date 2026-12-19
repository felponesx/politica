"""Lê do texto oficial (Planalto) as tabelas do Simples Nacional: alíquota, parcela a deduzir e repartição de cada faixa, por anexo e por ano.

- Hoje (até 31/12/2026): Anexos I a V da LC 123/2006, redação de 2018.
- 2027 em diante: Anexos XVIII a XXII da LC 214/2025 (com a redação da LC 227/2026), que substituem os da LC 123 a partir de 1º/1/2027 (LC 214, art. 519 e art. 544, III):
  em 2027 e 2028 PIS e Cofins viram CBS; de 2029 a 2032 o ICMS e o ISS passam aos poucos para o IBS; a partir de 2033 só IBS.

Uso: python -m scripts.simples_anexos <lc123.md> <lc214.md>   (o texto em Markdown de cada lei, de qualquer leitor de página: o Planalto barra robôs comuns)
Grava app/dados/simples_anexos.json. Quando o Planalto republicar uma tabela, a redação que aparece por último no texto é a que vale (a da LC 227 vem depois da original).
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ARQ = Path(__file__).resolve().parent.parent / "app" / "dados" / "simples_anexos.json"
ROMANOS = ["I", "II", "III", "IV", "V"]
FONTE_123 = "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"
FONTE_214 = "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm#anexo18"


def _num(t: str) -> float | None:
    t = t.replace("(\\*)", "").replace("*", "").strip()
    m = re.search(r"-?\d[\d.]*,\d+|\d+", t)
    if not m or t in ("-", "–"):
        return None
    return float(m.group(0).replace(".", "").replace(",", "."))


def _celulas(linha: str) -> list[str]:
    return [c.strip() for c in linha.strip().strip("|").split("|")]


def _limpa(s: str) -> str:
    s = re.sub(r"<br>", " ", s)
    s = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", s)
    s = re.sub(r"~~[^~]*~~", "", s, flags=re.S)  # texto revogado
    return s


def _ler_bloco(linhas: list[str], ano_inicial: int) -> dict:
    """Percorre as linhas de um anexo e devolve {ano: {"aliquotas": [...], "reparticao": {...}, "iss_max": x}}."""
    out: dict[int, dict] = {}
    ano = ano_inicial
    i = 0
    while i < len(linhas):
        ln = linhas[i]
        m = re.search(r"ano[s]?-calend[áa]rio[s]?\s+(\d{4})", ln)
        if m:
            ano = int(m.group(1))
        if "Valor a Deduzir" in ln:
            faixas = []
            j = i + 1
            while j < len(linhas) and len(faixas) < 6:
                c = _celulas(linhas[j])
                if len(c) >= 3 and re.match(r"\d", c[0]) and "Faixa" in c[0]:
                    faixas.append({"ate": _num(c[1].split(" a ")[-1]), "aliquota": _num(c[2]), "deduzir": _num(c[3]) or 0.0})
                j += 1
            out.setdefault(ano, {})["aliquotas"] = faixas
            i = j
            continue
        if "Repartição" in ln and "Faixa" in ln:
            j = i + 1
            while j < len(linhas) and not re.search(r"IRPJ", linhas[j]):
                j += 1
            cab = [c for c in _celulas(linhas[j]) if c]
            cab = [re.sub(r"\s*\(\\?\*\)", "", c).replace("Cofins", "COFINS").strip() for c in cab]
            linhas_rep = []
            k = j + 1
            while k < len(linhas) and len(linhas_rep) < 6:
                c = _celulas(linhas[k])
                if c and re.match(r"\d+\s*a?ª?\s*Faixa", c[0].replace(" ", "")) or (c and re.match(r"\dª Faixa|\da Faixa", c[0])):
                    vals = [_num(x) for x in c[1:1 + len(cab)]]
                    linhas_rep.append({cab[n]: vals[n] for n in range(len(cab)) if n < len(vals) and vals[n] is not None})
                k += 1
            out.setdefault(ano, {})["reparticao"] = linhas_rep
            i = k
            continue
        m = re.search(r"m[áa]ximo devido ao ISS ser[áa] de ([\d,]+)%", ln)
        if m:
            out.setdefault(ano, {})["iss_max"] = float(m.group(1).replace(",", "."))
        i += 1
    return out


def _anexos_214(texto: str) -> dict:
    texto = _limpa(texto)
    ini = [m.start() for m in re.finditer(r"ANEXO XVIII", texto)][-1]
    fim = texto.find("ANEXO XXIII", ini)
    bloco = texto[ini:fim]
    partes = re.split(r"\nANEXO X(?:VIII|IX|X|XI|XII)\b", "\n" + bloco)[1:]
    if len(partes) != 5:
        raise SystemExit(f"esperava 5 anexos na LC 214, achei {len(partes)}")
    res = {}
    for rom, p in zip(ROMANOS, partes):
        res[rom] = _ler_bloco(p.split("\n"), 2027)
    return res


def _anexos_123(texto: str) -> dict:
    texto = _limpa(texto)
    res = {}
    pos = [m.start() for m in re.finditer(r"(?i)vig[êe]ncia: 01/01/2018", texto)]
    if len(pos) < 5:
        raise SystemExit(f"esperava 5 anexos de 2018 na LC 123, achei {len(pos)}")
    for rom, p in zip(ROMANOS, pos[:5]):
        fim = texto.find("ANEXO", p + 50)
        linhas = texto[p:fim].split("\n")
        # a LC 123 no Planalto põe cada célula numa linha: remonta as tabelas em linhas "| a | b |"
        res[rom] = _ler_123(linhas)
    return res


def _ler_123(linhas: list[str]) -> dict:
    cel = [x.strip() for x in linhas if x.strip() and not x.strip().startswith("[")]
    out = {"aliquotas": [], "reparticao": []}
    i = 0
    while i < len(cel):
        if re.match(r"\d\s*a\s*Faixa|\daFaixa", cel[i]) and i + 1 < len(cel) and ("Até" in cel[i + 1] or cel[i + 1].startswith("De ")):
            out["aliquotas"].append({"ate": _num(cel[i + 1].split(" a ")[-1]), "aliquota": _num(cel[i + 2]), "deduzir": _num(cel[i + 3]) or 0.0})
            i += 4
            continue
        if cel[i] == "IRPJ" and not out["reparticao"]:
            cab = []
            j = i
            while not re.match(r"\d\s*a\s*Faixa|\daFaixa", cel[j]):
                cab.append(re.sub(r"\s*\(\\?\*\)", "", cel[j]).replace("Cofins", "COFINS").strip())
                j += 1
            while j < len(cel) and len(out["reparticao"]) < 6:
                if re.match(r"\d\s*a\s*Faixa|\daFaixa", cel[j]):
                    vals = [_num(x) for x in cel[j + 1:j + 1 + len(cab)]]
                    out["reparticao"].append({cab[n]: vals[n] for n in range(len(cab)) if vals[n] is not None})
                    j += 1 + len(cab)
                else:
                    j += 1
            i = j
            continue
        m = re.search(r"m[áa]ximo devido ao ISS ser[áa] de ([\d,]+)%", cel[i])
        if m:
            out["iss_max"] = float(m.group(1).replace(",", "."))
        i += 1
    return {2018: out}


def _conferir(res: dict) -> None:
    for periodo, anexos in res.items():
        for rom, anos in anexos.items():
            for ano, t in anos.items():
                if len(t.get("aliquotas") or []) not in (0, 6):
                    raise SystemExit(f"{periodo} anexo {rom} {ano}: {len(t['aliquotas'])} faixas")
                for n, r in enumerate(t.get("reparticao") or []):
                    s = sum(r.values())
                    if not 99.0 <= s <= 101.0:
                        raise SystemExit(f"{periodo} anexo {rom} {ano} faixa {n + 1}: repartição soma {s}")


def montar(md123: str, md214: str) -> dict:
    atual = _anexos_123(md123)
    futuro = _anexos_214(md214)
    res = {"atual": atual, "lc214": futuro}
    _conferir(res)
    # por ano civil: a tabela de alíquotas e a de repartição que valem em cada ano (a de alíquotas de 2029 vale até que outra apareça)
    anos = {}
    for rom in ROMANOS:
        anos.setdefault("2026", {})[rom] = {"aliquotas": atual[rom][2018]["aliquotas"], "reparticao": atual[rom][2018]["reparticao"],
                                            "iss_max": atual[rom][2018].get("iss_max")}
        ali = rep = None
        iss = None
        for ano in range(2027, 2034):
            t = futuro[rom].get(ano, {})
            ali = t.get("aliquotas") or ali
            rep = t.get("reparticao") or rep
            if t.get("reparticao"):
                iss = t.get("iss_max")
            anos.setdefault(str(ano), {})[rom] = {"aliquotas": ali, "reparticao": rep, "iss_max": iss}
    return {"fontes": {"2026": FONTE_123, "2027+": FONTE_214}, "anos": anos,
            "nota": "Tabelas copiadas do texto oficial. De 2027 em diante valem os Anexos XVIII a XXII da LC 214/2025 (redação da LC 227/2026), que substituem os da LC 123 (LC 214, art. 519 e 544, III)."}


if __name__ == "__main__":
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    d = montar(Path(sys.argv[1]).read_text(encoding="utf-8"), Path(sys.argv[2]).read_text(encoding="utf-8"))
    ARQ.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{ARQ}: {len(d['anos'])} anos")
