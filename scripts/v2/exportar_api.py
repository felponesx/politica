"""Lê respostas da API do projeto direto do banco configurado (sem servidor) e guarda num JSON {chave: resposta}.

    DATABASE_URL=sqlite:////caminho/x.db python3 -m scripts.v2.exportar_api saida.json /ensino /igc "/ensino/redes?uf=SP"

`{UF}` na rota vira os 27 estados. Resposta que não for 200 é mostrada e NÃO é gravada.
"""
import json
import sys

from fastapi.testclient import TestClient

from app.main import app

UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split()


def main() -> None:
    saida, rotas = sys.argv[1], sys.argv[2:]
    rotas = [r.replace("{UF}", u) for r in rotas for u in (UFS if "{UF}" in r else [""])]
    out = {}
    with TestClient(app) as c:
        for r in rotas:
            x = c.get(r)
            if x.status_code == 200:
                out[r] = x.json()
            else:
                print("sem resposta:", r, x.status_code, x.text[:120])
    json.dump(out, open(saida, "w", encoding="utf-8"), ensure_ascii=False)
    print(len(out), "respostas", {k: len(json.dumps(v)) for k, v in list(out.items())[:12]})


main()
