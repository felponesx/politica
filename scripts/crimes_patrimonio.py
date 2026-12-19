"""Roubos e furtos (patrimônio) por município, mês e estado — gera app/dados/crimes_patrimonio.json.

Três bases, cada uma com o que ela de fato publica (nada é estimado nem misturado entre elas):

- SÃO PAULO — SSP-SP, "SPDadosCriminais_AAAA.xlsx" (um registro por boletim de ocorrência):
  https://www.ssp.sp.gov.br/estatistica (roubo de veículo, furto de veículo, roubo de carga, roubo - outros, furto - outros),
  por município (COD IBGE), mês da estatística, período do dia, tipo de local e rua/bairro. Celular NÃO aparece separado
  (cai em "roubo - outros"); recuperação de bens não existe nessa base.
- RIO DE JANEIRO — ISP-RJ, "BaseDPEvolucaoMensalCisp.csv" (uma linha por delegacia e mês, desde 2003):
  https://www.ispdados.rj.gov.br/ — roubo de celular, furto de celular, roubo/furto de veículo, roubo de carga,
  roubo de transeunte e VEÍCULOS RECUPERADOS (recuperacao_veiculos), por município (mcirc = código IBGE).
- BRASIL — Sinesp VDE (Ministério da Justiça), "bancovde-AAAA.xlsx": base mensal por município enviada pelas
  secretarias estaduais: roubo de veículo, furto de veículo e roubo de carga, em todos os estados. Não traz celular
  nem recuperados. O município vem pelo NOME (casado ao código IBGE pelo nome dentro da UF; o que não casa é contado).

Denominador: população do Censo 2022 (IBGE, SIDRA tabela 9514). Para anos antes de 2022 a taxa usa a mesma população
(estimativa grosseira; a tela avisa).

Uso:
    python -m scripts.crimes_patrimonio --baixar --dir /caminho/dados_brutos --saida app/dados/crimes_patrimonio.json
"""
from __future__ import annotations

import argparse
import csv
import io
import json
import re
import subprocess
import sys
import unicodedata
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

import openpyxl

SP_URL = "https://www.ssp.sp.gov.br/assets/estatistica/transparencia/spDados/SPDadosCriminais_{ano}.xlsx"
SINESP_URL = ("https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica/estatistica/download/"
              "dnsp-base-de-dados/bancovde-{ano}.xlsx/@@download/file")
RJ_URL = "https://www.ispdados.rj.gov.br/Arquivos/BaseDPEvolucaoMensalCisp.csv"
IBGE_MUN_URL = "https://servicodados.ibge.gov.br/api/v1/localidades/estados/{uf}/municipios"
SIDRA_POP_URL = "https://apisidra.ibge.gov.br/values/t/9514/n6/all/v/93/p/2022"
UFS_IBGE = [11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 32, 33, 35, 41, 42, 43, 50, 51, 52, 53]
COD_UF = {11: "RO", 12: "AC", 13: "AM", 14: "RR", 15: "PA", 16: "AP", 17: "TO", 21: "MA", 22: "PI", 23: "CE", 24: "RN",
          25: "PB", 26: "PE", 27: "AL", 28: "SE", 29: "BA", 31: "MG", 32: "ES", 33: "RJ", 35: "SP", 41: "PR", 42: "SC",
          43: "RS", 50: "MS", 51: "MT", 52: "GO", 53: "DF"}

CATS_SP = ["roubo_veiculo", "furto_veiculo", "roubo_carga", "roubo_outros", "furto_outros"]
NATUREZA_SP = {"ROUBO DE VEICULO": "roubo_veiculo", "FURTO DE VEICULO": "furto_veiculo",
               "ROUBO DE CARGA": "roubo_carga", "ROUBO - OUTROS": "roubo_outros", "FURTO - OUTROS": "furto_outros"}
CATS_RJ = ["roubo_celular", "furto_celular", "roubo_veiculo", "furto_veiculos", "roubo_carga", "roubo_transeunte",
           "recuperacao_veiculos"]
EVENTOS_SINESP = {"roubo de veiculo": "roubo_veiculo", "furto de veiculo": "furto_veiculo",
                  "roubo de carga": "roubo_carga"}
CATS_SINESP = ["roubo_veiculo", "furto_veiculo", "roubo_carga"]
RJ_NOVO_ANO = 2018  # série mensal da RJ desde 2018 (o arquivo vai até 2003; o resto não cabe no site)
RUA_LIMITE = 150    # ruas por categoria guardadas (as de maior contagem)


def norm(t) -> str:
    t = unicodedata.normalize("NFKD", str(t or "")).encode("ascii", "ignore").decode()
    return re.sub(r"\s+", " ", t).strip().upper()


def baixar(url: str, destino: Path) -> Path:
    """Baixa com retomada (curl -C -) e nova tentativa. Não grava arquivo parcial como pronto."""
    destino.parent.mkdir(parents=True, exist_ok=True)
    for tentativa in range(4):
        r = subprocess.run(["curl", "-sS", "-L", "-C", "-", "-m", "1200", "-A", "Mozilla/5.0", "-o", str(destino), url],
                           capture_output=True, text=True)
        if r.returncode == 0 and destino.exists() and destino.stat().st_size > 0:
            return destino
        print(f"  tentativa {tentativa + 1} falhou ({r.stderr.strip()[:120]}), tentando de novo", file=sys.stderr)
    raise RuntimeError(f"Não baixou {url}")


# ---------------- SÃO PAULO ----------------

def _achar(cab: list[str], *nomes: str):
    """Índice da primeira coluna cujo nome (sem acento/caixa) bate exatamente com um dos `nomes`; None se não houver.
    Os arquivos da SSP mudam nomes de coluna entre anos (ex.: CIDADE x NOME_MUNICIPIO, CD_IBGE x COD IBGE)."""
    alvos = [norm(n) for n in nomes]
    for alvo in alvos:
        for i, c in enumerate(cab):
            if norm(c) == alvo:
                return i
    return None


def _obrig(cab: list[str], *nomes: str) -> int:
    i = _achar(cab, *nomes)
    if i is None:
        raise KeyError(" / ".join(nomes))
    return i


def agregar_sp(caminho: Path, acc: dict) -> int:
    """Soma um arquivo SPDadosCriminais (todas as abas de dados) no acumulador `acc`. Devolve linhas lidas."""
    try:
        wb = openpyxl.load_workbook(caminho, read_only=True, data_only=True)
    except Exception as erro:  # arquivo baixado cortado ou página de erro no lugar da planilha
        print(f"  {caminho.name} não é planilha válida ({erro.__class__.__name__}); pulado", file=sys.stderr)
        return 0
    lidas = 0
    for aba in wb.sheetnames:
        if "CAMPOS" in norm(aba):
            continue
        ws = wb[aba]
        linhas = ws.iter_rows(values_only=True)
        cab = [str(c or "") for c in next(linhas)]
        i = {"nat": _obrig(cab, "NATUREZA_APURADA"), "ibge": _obrig(cab, "COD IBGE", "CD_IBGE"),
             "mun": _obrig(cab, "NOME_MUNICIPIO", "CIDADE"), "ano": _obrig(cab, "ANO_ESTATISTICA"),
             "mes": _obrig(cab, "MES_ESTATISTICA"), "per": _obrig(cab, "DESC_PERIODO", "DESCR_PERIODO"),
             "tipo": _achar(cab, "DESCR_TIPOLOCAL"), "bairro": _obrig(cab, "BAIRRO"),
             "logr": _obrig(cab, "LOGRADOURO")}
        for r in linhas:
            lidas += 1
            cat = NATUREZA_SP.get(norm(r[i["nat"]]))
            if not cat:
                continue
            ibge = str(r[i["ibge"]] or "").strip()
            ano, mes = r[i["ano"]], r[i["mes"]]
            if not ibge.isdigit() or not ano or not mes:
                continue
            ano, mes = int(ano), int(mes)
            mun = norm(r[i["mun"]])
            acc["sp_mes"][ibge][f"{ano}-{mes:02d}"][cat] += 1
            acc["sp_nome"][ibge] = mun
            acc["sp_per"][cat][norm(r[i["per"]]) or "NULL"] += 1
            if cat in ("roubo_veiculo", "roubo_carga", "roubo_outros"):
                if i["tipo"] is not None:
                    acc["sp_local"][cat][norm(r[i["tipo"]]) or "NULL"] += 1
                logr = norm(r[i["logr"]])
                if logr and logr not in ("NULL", "") and "VEDA" not in logr and "NAO INFORMADO" not in logr:
                    acc["sp_rua"][cat][(mun, norm(r[i["bairro"]]), logr)] += 1
    return lidas


# ---------------- RIO DE JANEIRO ----------------

def agregar_rj(caminho: Path, acc: dict) -> int:
    bruto = caminho.read_bytes()
    texto = bruto.decode("utf-8-sig") if bruto[:3] == b"\xef\xbb\xbf" else bruto.decode("latin-1")
    lidas = 0
    for lin in csv.DictReader(io.StringIO(texto), delimiter=";"):
        lidas += 1
        ano = lin.get("ano") or ""
        mes = lin.get("mes") or ""
        ibge = (lin.get("mcirc") or "").strip()
        if not (ano.isdigit() and mes.isdigit() and ibge.isdigit()) or int(ano) < RJ_NOVO_ANO:
            continue
        chave = f"{int(ano)}-{int(mes):02d}"
        v = acc["rj_mes"][ibge][chave]
        for j, cat in enumerate(CATS_RJ):
            col = {"roubo_celular": "roubo_celular", "furto_celular": "furto_celular", "roubo_veiculo": "roubo_veiculo",
                   "furto_veiculos": "furto_veiculos", "roubo_carga": "roubo_carga",
                   "roubo_transeunte": "roubo_transeunte", "recuperacao_veiculos": "recuperacao_veiculos"}[cat]
            try:
                v[j] += int(float((lin.get(col) or "0").replace(",", ".")))
            except ValueError:
                pass
        acc["rj_nome"][ibge] = (lin.get("munic") or "").strip()
    return lidas


# ---------------- BRASIL (Sinesp) ----------------

def agregar_sinesp(caminho: Path, ano: int, acc: dict) -> int:
    """Soma por UF e mês (só a abrangência "Estadual"; a "Polícia Federal" fica de fora para não contar em dobro).
    Nas bases de 2021 a 2025 o município vem como "NÃO INFORMADO" para roubo e furto de veículo e roubo de carga:
    por isso o Sinesp dá estado e mês, não município. O valor é a coluna "total" (confere com a SSP-SP em SP)."""
    try:
        wb = openpyxl.load_workbook(caminho, read_only=True, data_only=True)
    except Exception as erro:
        print(f"  {caminho.name} não é planilha válida ({erro.__class__.__name__}); pulado", file=sys.stderr)
        return 0
    ws = wb[wb.sheetnames[0]]
    linhas = ws.iter_rows(values_only=True)
    cab = [norm(c) for c in next(linhas)]
    i = {c: cab.index(norm(c)) for c in ("uf", "evento", "data_referencia", "total")}
    i_ab = cab.index(norm("abrangencia")) if norm("abrangencia") in cab else None
    eventos = {norm(k): v for k, v in EVENTOS_SINESP.items()}
    lidas = 0
    for r in linhas:
        lidas += 1
        cat = eventos.get(norm(r[i["evento"]]))
        if not cat:
            continue
        if i_ab is not None and norm(r[i_ab]) != "ESTADUAL":
            continue
        dt = r[i["data_referencia"]]
        if not hasattr(dt, "month") or dt.year != ano:
            continue
        uf = norm(r[i["uf"]])[:2]
        v = r[i["total"]]
        if isinstance(v, (int, float)):
            acc["sinesp"][uf][f"{ano}-{dt.month:02d}"][CATS_SINESP.index(cat)] += v
    return lidas


def populacao_censo(pasta: Path) -> dict:
    arq = pasta / "sidra_pop_2022.json"
    dados = json.loads(arq.read_text(encoding="utf-8"))[1:]
    return {r["D1C"]: int(r["V"]) for r in dados if str(r.get("V", "")).isdigit()}


# ---------------- montagem ----------------

def montar(pasta: Path, anos_sp: list[int], anos_sinesp: list[int]) -> dict:
    acc = {"sinesp": defaultdict(lambda: defaultdict(lambda: [0] * len(CATS_SINESP))), "sp_mes": defaultdict(lambda: defaultdict(Counter)), "sp_nome": {}, "sp_per": defaultdict(Counter),
           "sp_local": defaultdict(Counter), "sp_rua": defaultdict(Counter),
           "rj_mes": defaultdict(lambda: defaultdict(lambda: [0] * len(CATS_RJ))), "rj_nome": {}}
    fontes = {"sp": {"anos": [], "linhas": 0}, "rj": {"linhas": 0}, "sinesp": {"anos": [], "linhas": 0}}
    for ano in anos_sp:
        arq = pasta / f"ssp{ano}.xlsx"
        if arq.exists():
            print(f"SP {ano}…", file=sys.stderr)
            lidas = agregar_sp(arq, acc)
            if lidas:
                fontes["sp"]["linhas"] += lidas
                fontes["sp"]["anos"].append(ano)
    rj = pasta / "isp.csv"
    if rj.exists():
        print("RJ…", file=sys.stderr)
        fontes["rj"]["linhas"] = agregar_rj(rj, acc)
    for ano in anos_sinesp:
        arq = pasta / f"sinesp{ano}.xlsx"
        if arq.exists():
            print(f"Sinesp {ano}…", file=sys.stderr)
            lidas = agregar_sinesp(arq, ano, acc)
            if lidas:  # arquivo inválido não conta como ano com dado
                fontes["sinesp"]["linhas"] += lidas
                fontes["sinesp"]["anos"].append(ano)

    pop = populacao_censo(pasta)
    brasil_uf_mes = {uf: {mes: v for mes, v in sorted(meses.items())} for uf, meses in acc["sinesp"].items()}
    pop_uf = defaultdict(int)
    for cod, p in pop.items():
        pop_uf[COD_UF[int(cod[:2])]] += p
    populacao_uf = dict(pop_uf)

    nomes = {}
    sp_mun = {}
    for cod, meses in acc["sp_mes"].items():
        nomes[cod] = [acc["sp_nome"].get(cod, ""), "SP"]
        sp_mun[cod] = {mes: [c[k] for k in CATS_SP] for mes, c in sorted(meses.items())}
    rj_mun = {}
    for cod, meses in acc["rj_mes"].items():
        nomes[cod] = [acc["rj_nome"].get(cod, ""), "RJ"]
        rj_mun[cod] = {mes: v for mes, v in sorted(meses.items())}

    ruas = {}
    for cat, cont in acc["sp_rua"].items():
        ruas[cat] = [[m, b, l, n] for (m, b, l), n in cont.most_common(RUA_LIMITE)]

    sp_total_mes = defaultdict(lambda: [0] * len(CATS_SP))
    for meses in sp_mun.values():
        for mes, vals in meses.items():
            for j, v in enumerate(vals):
                sp_total_mes[mes][j] += v

    return {
        "gerado_em": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "fontes": {
            "sp": {"nome": "SSP-SP — Dados criminais (SPDadosCriminais, boletins de ocorrência)",
                   "url": SP_URL.format(ano="AAAA"), "anos": fontes["sp"]["anos"], "linhas": fontes["sp"]["linhas"]},
            "rj": {"nome": "ISP-RJ — Evolução mensal por delegacia (CISP)", "url": RJ_URL,
                   "anos": f"{RJ_NOVO_ANO}–último mês", "linhas": fontes["rj"]["linhas"]},
            "sinesp": {"nome": "Sinesp VDE — base mensal (Ministério da Justiça), por estado e mês",
                       "url": SINESP_URL.format(ano="AAAA"), "anos": fontes["sinesp"]["anos"],
                       "linhas": fontes["sinesp"]["linhas"]},
            "populacao": {"nome": "IBGE — Censo 2022, população residente (SIDRA 9514)", "url": SIDRA_POP_URL},
        },
        "cats": {"sp": CATS_SP, "rj": CATS_RJ, "sinesp": CATS_SINESP},
        "populacao": pop,
        "nomes": nomes,
        "sp": {"mun_mes": sp_mun, "total_mes": {m: v for m, v in sorted(sp_total_mes.items())},
               "periodo": {c: dict(v.most_common()) for c, v in acc["sp_per"].items()},
               "local": {c: dict(v.most_common(15)) for c, v in acc["sp_local"].items()},
               "ruas": ruas},
        "rj": {"mun_mes": rj_mun},
        "brasil": {"uf_mes": brasil_uf_mes, "populacao_uf": populacao_uf},
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dir", required=True, help="pasta com os arquivos brutos")
    ap.add_argument("--saida", default="app/dados/crimes_patrimonio.json")
    ap.add_argument("--baixar", action="store_true", help="baixa o que faltar na pasta")
    ap.add_argument("--anos-sp", default="2022,2023,2024,2025")
    ap.add_argument("--anos-sinesp", default="2018,2019,2020,2021,2022,2023,2024,2025")
    a = ap.parse_args(argv)
    pasta = Path(a.dir)
    anos_sp = [int(x) for x in a.anos_sp.split(",") if x]
    anos_sinesp = [int(x) for x in a.anos_sinesp.split(",") if x]
    if a.baixar:
        for ano in anos_sp:
            baixar(SP_URL.format(ano=ano), pasta / f"ssp{ano}.xlsx")
        for ano in anos_sinesp:
            baixar(SINESP_URL.format(ano=ano), pasta / f"sinesp{ano}.xlsx")
        baixar(RJ_URL, pasta / "isp.csv")
        baixar(SIDRA_POP_URL, pasta / "sidra_pop_2022.json")
    dados = montar(pasta, anos_sp, anos_sinesp)
    Path(a.saida).parent.mkdir(parents=True, exist_ok=True)
    Path(a.saida).write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"gravado {a.saida} ({Path(a.saida).stat().st_size / 1024:.0f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
