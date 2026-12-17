"""Rotas da aba Roubos e furtos (app/roubos.py). Sem o arquivo gerado, respondem 404 com o comando para gerá-lo."""
from fastapi import APIRouter, HTTPException

from app import roubos

router = APIRouter(tags=["Roubos e furtos"])
_SEM = "Sem dados. Rode: python -m scripts.crimes_patrimonio --dir <pasta dos brutos> --baixar"


@router.get("/roubos/base")
def roubos_base():
    """Tudo (séries mensais por município, ruas, horários, locais e população): a tela calcula no navegador."""
    r = roubos.base()
    if r is None:
        raise HTTPException(404, _SEM)
    return r


@router.get("/roubos/resumo")
def roubos_resumo():
    r = roubos.resumo()
    if r is None:
        raise HTTPException(404, _SEM)
    return r
