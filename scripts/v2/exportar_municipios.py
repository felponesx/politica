"""Listas de saúde e de Bolsa Família/BPC de TODOS os municípios (a rota da API corta em 500: MG tem 853 e SP 645).

    DATABASE_URL=sqlite:////caminho/x.db python3 -m scripts.v2.exportar_municipios saida.json
"""
import json
import sys

from fastapi.encoders import jsonable_encoder

from app import lacunas, saude
from app.db import SessionLocal

UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split()
with SessionLocal() as db:
    out = {}
    for u in UFS:
        out[f"/saude/municipios?limit=500&uf={u}"] = {"uf": u, "itens": saude.municipios(db, u, 2000)}
        out[f"/social/municipios?limit=500&uf={u}"] = {"uf": u, "itens": lacunas.social_municipios(db, u, 2000)}
json.dump(jsonable_encoder(out), open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False)
print({k: len(v["itens"]) for k, v in out.items() if k.endswith(("MG", "SP", "AC"))}, sum(len(v["itens"]) for k, v in out.items() if "social" in k))
