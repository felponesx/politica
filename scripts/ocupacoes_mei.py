"""Lê o Anexo XI da Resolução CGSN 140 (ocupações permitidas ao MEI, com o CNAE de cada uma)
e grava app/dados/ocupacoes_mei.json.

Uso: python -m scripts.ocupacoes_mei <anexo_xi.txt>
  (o texto sai de: pdftotext -layout anexo_xi.pdf anexo_xi.txt; PDF em
   https://www8.receita.fazenda.gov.br/simplesnacional/arquivos/manual/anexo_xi.pdf)
"""
import json, re, sys
from pathlib import Path

CNAE = re.compile(r"(\d{3,4}-\d/\d{2})")
SAIDA = Path(__file__).resolve().parent.parent / "app" / "dados" / "ocupacoes_mei.json"
FONTE = "https://www8.receita.fazenda.gov.br/simplesnacional/arquivos/manual/anexo_xi.pdf"


def ler(texto):
    linhas = texto.splitlines()
    saida, atual, tabela = [], None, "A"
    for ln in linhas:
        if "TABELA B" in ln:
            tabela = "B"
        m = CNAE.search(ln)
        if m and ln[:m.start()].strip() and not ln.strip().startswith("OCUPA"):
            esq = ln[:m.start()].strip()
            dir_ = ln[m.end():]
            # ISS e ICMS: duas letras S/N no fim da linha
            sn = re.findall(r"\b([SN])\b\s*$", dir_.rstrip()) or []
            fim = re.search(r"\s([SN])\s+([SN])\s*$", dir_)
            atual = {"ocupacao": esq, "cnae": m.group(1), "desc": dir_[:fim.start()].strip() if fim else dir_.strip(),
                     "iss": fim.group(1) if fim else None, "icms": fim.group(2) if fim else None, "tabela": tabela}
            saida.append(atual)
        elif atual and ln.strip() and not ln.strip().startswith(("TABELA", "OCUPA", "ANEXO", "(")):
            # continuação: ocupação (coluna esquerda) e/ou descrição do CNAE (coluna do meio)
            esq, meio = ln[:61].strip(), ln[61:].strip()
            if esq and ln[:3].strip():
                atual["ocupacao"] += " " + esq
            if meio:
                atual["desc"] += " " + re.sub(r"\s+[SN]\s+[SN]\s*$", "", meio)
    return saida


def limpar(o):
    n = re.sub(r"\s+", " ", o["ocupacao"]).strip()
    n = re.sub(r"\s+INDEPENDENTE\s*$", "", n)
    o["ocupacao"] = n
    o["desc"] = re.sub(r"\s+", " ", o["desc"]).strip()
    return o


if __name__ == "__main__":
    rows = [limpar(o) for o in ler(Path(sys.argv[1]).read_text(encoding="utf-8"))]
    SAIDA.write_text(json.dumps({"fonte": FONTE, "itens": rows}, ensure_ascii=False, indent=0), encoding="utf-8")
    print(len(rows), "ocupações")
