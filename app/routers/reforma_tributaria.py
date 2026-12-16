"""Rota da aba Reforma tributária (app/reforma_tributaria.py)."""
from fastapi import APIRouter, HTTPException

from app import reforma_tributaria

router = APIRouter(tags=["Reforma tributária"])


@router.get("/reforma-tributaria")
def reforma_tributaria_guia():
    """Guia curado: o que muda, alíquotas por ano, reduções, Imposto Seletivo, calendário, leis, obrigações e o destino de cada tributo (cada item com fonte)."""
    d = reforma_tributaria.guia()
    if d is None:
        raise HTTPException(404, "Sem dados. Rode: python -m scripts.gera_reforma_dados")
    return d
