"""Rotas da aba Reforma tributária (app/reforma_tributaria.py) e da calculadora de impostos (app/calculadora_tributos.py)."""
from fastapi import APIRouter, Body, HTTPException, Query

from app import calculadora_tributos, reforma_tributaria

router = APIRouter(tags=["Reforma tributária"])


@router.get("/reforma-tributaria")
def reforma_tributaria_guia():
    """Guia curado: o que muda, alíquotas por ano, reduções, Imposto Seletivo, calendário, leis, obrigações e o destino de cada tributo (cada item com fonte)."""
    d = reforma_tributaria.guia()
    if d is None:
        raise HTTPException(404, "Sem dados. Rode: python -m scripts.gera_reforma_dados")
    return d


@router.get("/tributos/calculadora")
def tributos_calculadora():
    """Regras da calculadora de impostos, ano a ano (2026 a 2033): tipos de contribuinte, atividades, MEI, Simples (tabelas da LC 123 e da LC 214), lucro presumido,
    IR e INSS da pessoa física, CBS e IBS, linha do tempo. Cada regra traz a fonte oficial; o que não foi fixado vem como null."""
    d = calculadora_tributos.regras()
    if d is None:
        raise HTTPException(404, "Sem dados. Rode: python -m scripts.gera_calculadora_tributos")
    return d


@router.get("/tributos/ocupacoes")
def tributos_ocupacoes():
    """Profissões e atividades para a calculadora: ocupações permitidas ao MEI (Anexo XI da Resolução CGSN 140), subclasses da CNAE do IBGE e profissões comuns ligadas a uma subclasse.
    Cada item: [nome, CNAE, atividade da calculadora, MEI (c comércio, s serviços, a ambos, k caminhoneiro, vazio = não pode), fonte (m, c, p), palavras extras de busca]."""
    d = calculadora_tributos.ocupacoes()
    if d is None:
        raise HTTPException(404, "Sem dados. Rode: python -m scripts.ocupacoes_calc")
    return d


@router.get("/tributos/receita/aliquotas")
def tributos_receita_aliquotas(data: str = Query(..., description="AAAA-MM-DD"), uf: int | None = Query(None, ge=11, le=53, description="código IBGE do estado"),
                               municipio: int | None = Query(None, ge=1000000, le=9999999, description="código IBGE do município")):
    """Alíquotas de referência da CBS e do IBS numa data, pela calculadora oficial da Receita (RECEITA_CALC_URL)."""
    try:
        return calculadora_tributos.aliquotas(data, uf, municipio)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    except calculadora_tributos.ReceitaIndisponivel as e:
        raise HTTPException(503, f"Calculadora da Receita fora do ar: {e}") from e


@router.post("/tributos/receita/regime-geral")
def tributos_receita_regime_geral(corpo: dict = Body(...)):
    """Cálculo da CBS, do IBS e do Imposto Seletivo por item, repassado à calculadora oficial da Receita (formato dela). Nada é guardado."""
    if len((corpo.get("itens") or [])) > 50:
        raise HTTPException(422, "No máximo 50 itens por cálculo.")
    try:
        return calculadora_tributos.regime_geral(corpo)
    except calculadora_tributos.ReceitaIndisponivel as e:
        raise HTTPException(503, f"Calculadora da Receita fora do ar: {e}") from e
