"""Coletas complementares da V2 (sem banco): guardam a resposta bruta em cache e só depois a transformam.

    python -m scripts.v2.coletar especiais  <cache>          # Transferegov: transferências especiais (emendas Pix)
    python -m scripts.v2.coletar dca        <cache> [ano]    # SICONFI: despesa por função e receita de cada prefeitura
    python -m scripts.v2.coletar transferencias <cache>      # Tesouro: transferências constitucionais por município
    python -m scripts.v2.coletar idhm|comex|series <cache>   # IPEAData, Comex Stat, Banco Central (SGS)

Regras: cada pedido é conferido pelo conteúdo (não só pelo HTTP 200), há espera e nova tentativa, a coleta retoma de
onde parou e nada do que já foi baixado é apagado. Nenhum CPF é pedido nem guardado.
"""
from __future__ import annotations

import gzip
import json
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import httpx

AGENTE = {"User-Agent": "Mozilla/5.0 (compatible; coletor-de-dados-abertos)"}
ESPECIAIS = "https://api.transferegov.gestao.gov.br/transferenciasespeciais/"
# só as colunas usadas; a conta bancária do beneficiário não é pedida
TABELAS = {
    "plano_acao_especial": ("id_plano_acao", None),
    "empenho_especial": ("id_empenho", None),
    "documento_habil_especial": ("id_dh", "id_dh,numero_documento_habil,descricao_situacao_dh,data_emissao_dh,valor_dh,id_empenho"),
    "ordem_pagamento_ordem_bancaria_especial": ("id_op_ob", "id_op_ob,numero_ordem_bancaria,descricao_situacao_op,data_emissao_ob,id_dh"),
    "executor_especial": ("id_executor", "id_plano_acao,id_executor,cnpj_executor,nome_executor,objeto_executor,vl_custeio_executor,vl_investimento_executor"),
    "relatorio_gestao_especial": ("id_relatorio_gestao", "id_relatorio_gestao,situacao_relatorio_gestao,id_plano_acao"),
    "programa_especial": ("id_programa", None),
}
SICONFI = "https://apidatalake.tesouro.gov.br/ords/siconfi/tt/"


def pedir(cli: httpx.Client, url: str, params=None, tentativas: int = 6, confere=lambda r: True, metodo="GET", aceita_404=False, **kw):
    """GET/POST com nova tentativa crescente. `confere` valida o CONTEÚDO; resposta que não confere conta como falha."""
    ultimo = None
    for n in range(tentativas):
        try:
            r = cli.request(metodo, url, params=params, **kw)
            if r.status_code == 404 and aceita_404:
                return None
            if r.status_code in (200, 206) and confere(r):
                return r
            ultimo = f"HTTP {r.status_code}, {len(r.content)} bytes"
            espera = float(r.headers.get("retry-after") or 0)
        except httpx.HTTPError as e:
            ultimo, espera = repr(e), 0
        time.sleep(max(espera, min(60, 2 ** n)))
    raise RuntimeError(f"{url} {params}: {ultimo}")


def gravar(caminho: Path, dado) -> None:
    caminho.parent.mkdir(parents=True, exist_ok=True)
    tmp = caminho.with_suffix(".tmp")
    with gzip.open(tmp, "wt", encoding="utf-8") as f:
        json.dump(dado, f, ensure_ascii=False)
    tmp.replace(caminho)


def ler(caminho: Path):
    with gzip.open(caminho, "rt", encoding="utf-8") as f:
        return json.load(f)


def especiais(cache: Path) -> None:
    with httpx.Client(headers=AGENTE, timeout=90) as cli:
        for tab, (chave, colunas) in TABELAS.items():
            alvo = cache / "especiais" / f"{tab}.json.gz"
            if alvo.exists():
                print(tab, "já baixada")
                continue
            r = pedir(cli, ESPECIAIS + tab, {"limit": 1}, headers={"Prefer": "count=exact"})
            total = int(r.headers["content-range"].split("/")[1])
            linhas, ultimo = [], None
            while True:  # página pela chave (não por deslocamento): uma linha nova no meio não faz pular nem repetir
                p = {"limit": 1000, "order": f"{chave}.asc"}
                if colunas:
                    p["select"] = colunas
                if ultimo is not None:
                    p[chave] = f"gt.{ultimo}"
                lote = pedir(cli, ESPECIAIS + tab, p, confere=lambda x: x.text[:1] == "[").json()
                if not lote:
                    break
                linhas += lote
                ultimo = lote[-1][chave]
            chaves = {x[chave] for x in linhas}
            if len(chaves) < total * 0.995:
                raise RuntimeError(f"{tab}: vieram {len(chaves)} de {total}")
            for x in linhas:  # conta bancária não interessa e não fica guardada
                for k in [k for k in x if "conta_plano" in k or "agencia" in k]:
                    x.pop(k)
            gravar(alvo, linhas)
            print(tab, len(linhas), "linhas; a fonte diz", total, flush=True)


def _dca_resumo(itens: list[dict], anexo: str) -> dict:
    """Só o que o site usa: totais e funções (I-E) ou receitas de topo e transferências (I-C), por estágio."""
    saida: dict = {"pop": None, "inst": None, "v": {}}
    for x in itens:
        saida["pop"], saida["inst"] = x.get("populacao"), x.get("instituicao")
        conta, col, val = x.get("conta") or "", x.get("coluna") or "", x.get("valor")
        if val is None:
            continue
        if anexo.endswith("I-E"):
            if conta[2:5] == " - " or conta.startswith("Despesas"):
                saida["v"].setdefault(conta, {})[col] = val
        else:
            cod = conta.split(" - ")[0].strip()
            nivel = cod.rstrip("0.")
            if conta.startswith("RECEITAS") or len(nivel) <= 7 and cod[:1] in "1279" or "FPM" in conta or "Participação dos Municípios" in conta:
                saida["v"].setdefault(conta, {})[col] = val
    return saida


def dca(cache: Path, ano: int = 2025, ritmo: float = 0.55) -> None:
    """Contas anuais (DCA) de cada prefeitura. `ritmo` = segundos entre pedidos (todos os fios juntos)."""
    trava, prox = threading.Lock(), [time.monotonic()]

    def vez():
        with trava:
            agora = time.monotonic()
            quando = max(agora, prox[0])
            prox[0] = quando + ritmo
        time.sleep(max(0, quando - agora))

    with httpx.Client(headers=AGENTE, timeout=60, limits=httpx.Limits(max_connections=6)) as cli:
        alvo = cache / "dca" / "entes.json.gz"
        if not alvo.exists():
            gravar(alvo, pedir(cli, SICONFI + "entes", confere=lambda r: len(r.json()["items"]) > 5000).json()["items"])
        entes = [e for e in ler(alvo) if e["esfera"] == "M"]
        for anexo in ("DCA-Anexo I-E", "DCA-Anexo I-C"):
            arq = cache / "dca" / f"{ano}-{anexo[-3:]}.jsonl"
            feitos = {json.loads(x)["id"] for x in arq.read_text("utf-8").splitlines()} if arq.exists() else set()
            faltam = [e for e in entes if e["cod_ibge"] not in feitos]
            print(anexo, "faltam", len(faltam), flush=True)
            esc = threading.Lock()

            def um(e):
                vez()
                try:
                    r = pedir(cli, SICONFI + "dca", {"an_exercicio": ano, "no_anexo": anexo, "id_ente": e["cod_ibge"]},
                              confere=lambda r: "items" in r.json())
                    itens = r.json()["items"]
                    if r.json().get("hasMore"):
                        raise RuntimeError("resposta com mais páginas")
                except Exception as erro:  # noqa: BLE001 - registra e segue; a próxima execução tenta de novo
                    print("falhou", e["cod_ibge"], str(erro)[:120], flush=True)
                    return
                with esc, arq.open("a", encoding="utf-8") as f:
                    f.write(json.dumps({"id": e["cod_ibge"], **_dca_resumo(itens, anexo)}, ensure_ascii=False) + "\n")

            with ThreadPoolExecutor(5) as ex:
                list(ex.map(um, faltam))
            print(anexo, "fim", flush=True)


def transferencias(cache: Path) -> None:
    ck = "https://www.tesourotransparente.gov.br/ckan/api/3/action/package_show"
    with httpx.Client(headers=AGENTE, timeout=120, follow_redirects=True) as cli:
        rec = pedir(cli, ck, {"id": "transferencias-constitucionais-para-municipios"}).json()["result"]["resources"]
        gravar(cache / "transf" / "recursos.json.gz", [{k: x.get(k) for k in ("id", "name", "url", "last_modified")} for x in rec])
        for x in rec:
            if not x["url"].endswith(".csv") or not any(a in x["name"] + x["url"] for a in ("2024", "2025", "2026")):
                continue
            alvo = cache / "transf" / f"{x['id']}.csv"
            if alvo.exists():
                continue
            r = pedir(cli, x["url"], confere=lambda r: len(r.content) > 10000 and b"<html" not in r.content[:300].lower())
            alvo.write_bytes(r.content)
            print(x["name"], len(r.content), flush=True)


def idhm(cache: Path) -> None:
    with httpx.Client(headers=AGENTE, timeout=120, follow_redirects=True) as cli:
        r = pedir(cli, "https://www.ipeadata.gov.br/api/odata4/ValoresSerie(SERCODIGO='ADH_IDHM')", confere=lambda r: len(r.json()["value"]) > 5000)
        gravar(cache / "idhm.json.gz", r.json()["value"])
        print("idhm", len(r.json()["value"]))


def comex(cache: Path) -> None:
    saida = {}
    with httpx.Client(headers=AGENTE, timeout=120) as cli:
        for fluxo in ("export", "import"):
            for ini, fim in (("2016-01", "2025-12"), ("2026-01", "2026-11")):
                corpo = {"flow": fluxo, "monthDetail": False, "period": {"from": ini, "to": fim}, "filters": [], "details": ["state"], "metrics": ["metricFOB"]}
                r = pedir(cli, "https://api-comexstat.mdic.gov.br/general", metodo="POST", json=corpo, confere=lambda r: bool(r.json()["data"]["list"]))
                saida[f"{fluxo}:{ini}:{fim}"] = r.json()["data"]["list"]
                time.sleep(11)  # a API limita a frequência
    gravar(cache / "comex.json.gz", saida)
    print("comex", {k: len(v) for k, v in saida.items()})


SERIES = {"ipca_mensal": 433, "ipca_12m": 13522, "selic_meta": 432, "dolar": 1, "desemprego": 24369, "pib_12m": 4382,
          "pib_real_anual": 7326, "divida_bruta_pib": 13762, "salario_minimo": 1619, "inadimplencia_pf": 21084, "resultado_primario_12m_pib": 5793}


def series(cache: Path) -> None:
    saida = {}
    with httpx.Client(headers=AGENTE, timeout=90, follow_redirects=True) as cli:
        for nome, cod in SERIES.items():
            pontos = []
            for a in range(1994, 2027, 8):  # o SGS só aceita janelas de 10 anos nas séries diárias
                r = pedir(cli, f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados", {"formato": "json", "dataInicial": f"01/01/{a}", "dataFinal": f"31/12/{min(a + 7, 2026)}"},
                          confere=lambda r: r.text[:1] == "[", aceita_404=True)  # 404 = janela antes do início da série
                pontos += r.json() if r else []
                time.sleep(0.4)
            saida[nome] = {"codigo": cod, "pontos": [[p["data"], float(p["valor"])] for p in pontos if p.get("valor") not in (None, "")]}
            print(nome, len(saida[nome]["pontos"]), saida[nome]["pontos"][-1:], flush=True)
    gravar(cache / "series.json.gz", saida)


def economia(cache: Path) -> None:
    """Pontos de 2025 em diante das séries da tela Indicadores (mesmos códigos de app/collectors/bcb.py) e o Ibovespa."""
    from app.collectors.bcb import SERIES as S, _ibovespa
    saida = {}
    with httpx.Client(headers=AGENTE, timeout=90, follow_redirects=True) as cli:
        for nome, (cod, *_r, per) in S.items():
            if not cod:
                p = [[d.isoformat(), v] for d, v in _ibovespa() if d.year >= 2025]
            else:
                r = pedir(cli, f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados", {"formato": "json", "dataInicial": "01/01/2025", "dataFinal": "31/12/2026"}, confere=lambda r: r.text[:1] == "[")
                p = [[f"{x['data'][6:]}-{x['data'][3:5]}-{x['data'][:2]}", float(x["valor"])] for x in r.json() if x.get("valor") not in (None, "")]
                time.sleep(0.3)
            hoje = time.strftime("%Y-%m-%d")
            m = {}
            for d, v in p:
                if d <= hoje:
                    m[d[:7]] = v
            saida[nome] = m
            print(nome, len(m), list(m.items())[-1:], flush=True)
    gravar(cache / "economia.json.gz", saida)


if __name__ == "__main__":
    tarefa, pasta, *resto = sys.argv[1:]
    {"especiais": especiais, "dca": dca, "transferencias": transferencias, "idhm": idhm, "comex": comex, "series": series, "economia": economia}[tarefa](Path(pasta), *map(int, resto))
