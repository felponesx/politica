"""Rotas da aba Multas (app/multas.py). Sem o arquivo gerado, respondem 404 com o comando para gerá-lo."""
from fastapi import APIRouter, HTTPException

from app import multas

router = APIRouter(tags=["Multas"])
_SEM = "Sem dados. Rode: python -m scripts.multas"


def _ok(r):
    if r is None:
        raise HTTPException(404, _SEM)
    return r


@router.get("/multas/base")
def multas_base():
    """Tudo (listas compactas): a tela filtra e ordena no navegador."""
    return _ok(multas.base())


@router.get("/multas/resumo")
def multas_resumo():
    return _ok(multas.resumo())


@router.get("/multas/empresa/{i}")
def multas_empresa(i: int):
    _ok(multas.base())
    r = multas.empresa(i)
    if r is None:
        raise HTTPException(404, "Empresa não encontrada")
    return r
