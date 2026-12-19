"""Calculadora de impostos (Reforma tributária › Calculadora): regras curadas em app/dados/calculadora_tributos.json (scripts/gera_calculadora_tributos.py) e
ponte com a calculadora oficial da CBS e do IBS da Receita Federal (código aberto, github.com/ReceitaFederal/calculadora-rtc-regime-regular).

O cálculo é feito no navegador (funciona também na cópia estática). O servidor só entrega as regras e repassa à Receita as consultas de alíquota e o cálculo
por item (NCM/NBS), com cache e tempo limite. Nada da pessoa é guardado.
"""
from __future__ import annotations

import json
import re
import time
from functools import lru_cache
from pathlib import Path

import httpx

from app.config import settings

ARQ = Path(__file__).resolve().parent / "dados" / "calculadora_tributos.json"
ARQ_OCUP = Path(__file__).resolve().parent / "dados" / "ocupacoes_tributos.json"
_CACHE: dict[str, tuple[float, object]] = {}
CACHE_SEG = 3600
TIMEOUT = 15.0


def _https(v) -> bool:
    return isinstance(v, str) and v.startswith("https://")


@lru_cache(maxsize=1)
def _dados() -> dict | None:
    if not ARQ.exists():
        return None
    d = json.loads(ARQ.read_text(encoding="utf-8"))
    d["linha"] = [x for x in d.get("linha", []) if _https(x.get("fonte"))]
    d["sem_data"] = [x for x in d.get("sem_data", []) if _https(x.get("fonte"))]
    d["perfis"] = [x for x in d.get("perfis", []) if _https(x.get("fonte"))]
    return d


def recarregar() -> None:
    _dados.cache_clear()
    _ocupacoes.cache_clear()


@lru_cache(maxsize=1)
def _ocupacoes() -> dict | None:
    if not ARQ_OCUP.exists():
        return None
    d = json.loads(ARQ_OCUP.read_text(encoding="utf-8"))
    ativ = {a["id"] for a in (regras() or {}).get("atividades", [])}
    d["itens"] = [i for i in d["itens"] if i[2] in ativ and i[4] in d["fontes"]]  # só o que a calculadora sabe calcular
    return d


def ocupacoes() -> dict | None:
    """Catálogo de profissões e atividades (MEI Anexo XI, CNAE do IBGE): [nome, cnae, atividade, mei, fonte, palavras extras]."""
    return _ocupacoes()


def regras() -> dict | None:
    return _dados()


class ReceitaIndisponivel(Exception):
    pass


def _base() -> str:
    return settings.receita_calc_url.rstrip("/")


def _get(caminho: str, params: dict) -> object:
    chave = caminho + "?" + "&".join(f"{k}={v}" for k, v in sorted(params.items()))
    agora = time.time()
    if chave in _CACHE and agora - _CACHE[chave][0] < CACHE_SEG:
        return _CACHE[chave][1]
    erro = None
    for n in range(3):  # a versão on-line às vezes devolve resposta vazia: tenta de novo
        try:
            r = httpx.get(_base() + caminho, params=params, timeout=TIMEOUT)
            r.raise_for_status()
            v = r.json()
            break
        except (httpx.HTTPError, ValueError) as e:
            erro = e
            time.sleep(0.5 * (n + 1))
    else:
        raise ReceitaIndisponivel(str(erro)[:200]) from erro
    _CACHE[chave] = (agora, v)
    return v


DATA = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def aliquotas(data: str, uf: int | None = None, municipio: int | None = None) -> dict:
    """Alíquotas de referência da CBS (União), do IBS estadual e do IBS municipal numa data, pela API de dados abertos da Receita."""
    if not DATA.match(data):
        raise ValueError("data no formato AAAA-MM-DD")
    out = {"data": data, "fonte": _base(), "versao": _get("/dados-abertos/versao", {}),
           "cbs": _get("/dados-abertos/aliquota-uniao", {"data": data})}
    if uf:
        out["ibs_uf"] = _get("/dados-abertos/aliquota-uf", {"data": data, "codigoUf": int(uf)})
    if municipio:
        out["ibs_municipio"] = _get("/dados-abertos/aliquota-municipio", {"data": data, "codigoMunicipio": int(municipio)})
    out["aviso"] = ("Base da calculadora oficial da Receita Federal. A versão on-line é de testes (homologação): para anos com alíquota ainda não fixada "
                    "em lei, ela traz números provisórios.")
    return out


def regime_geral(corpo: dict) -> dict:
    """Repassa à calculadora oficial um cálculo por item (POST /regime-geral). O corpo segue o formato da Receita (itens com NCM/NBS, CST, cClassTrib, base de cálculo)."""
    try:
        r = httpx.post(_base() + "/regime-geral", json=corpo, timeout=TIMEOUT)
    except httpx.HTTPError as e:
        raise ReceitaIndisponivel(str(e)[:200]) from e
    if r.status_code >= 500:
        raise ReceitaIndisponivel(f"HTTP {r.status_code}")
    try:
        return {"status": r.status_code, "resposta": r.json(), "fonte": _base()}
    except ValueError as e:
        # a versão on-line de testes barra cálculos (POST) com uma página "Request Rejected": só o programa da Receita rodando no PC calcula
        raise ReceitaIndisponivel("a calculadora respondeu sem dados (a versão on-line da Receita recusa cálculos; rode o programa da Receita no PC "
                                  "e aponte RECEITA_CALC_URL para ele)") from e
