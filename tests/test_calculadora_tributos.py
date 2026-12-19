"""Calculadora de impostos: regras curadas (app/dados/calculadora_tributos.json), tabelas do Simples e ponte com a calculadora da Receita."""
import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app import calculadora_tributos
from app.main import app

cli = TestClient(app)


def _d():
    r = cli.get("/tributos/calculadora")
    assert r.status_code == 200
    return r.json()


def test_rota_e_anos():
    d = _d()
    assert d["anos"][0] == "2026" and d["anos"][-1] == "2033"
    assert {p["id"] for p in d["perfis"]} == {"nano", "pfae", "mei", "simples", "presumido", "real"}
    assert all(p["fonte"].startswith("https://") for p in d["perfis"])
    assert all(x["fonte"].startswith("https://") for x in d["linha"] + d["sem_data"])


def test_mei_limites_da_lei():
    d = _d()
    assert d["mei"]["2026"]["limite"] == 81000
    assert d["mei"]["2027"]["limite"] == 110000  # LC 238/2026
    assert d["mei"]["2028"]["limite"] == 140000


def test_simples_tabelas_somam_100_e_trazem_cbs_a_partir_de_2027():
    d = _d()["simples_anexos"]["anos"]
    for ano, anexos in d.items():
        for rom, t in anexos.items():
            assert len(t["aliquotas"]) == 6, (ano, rom)
            for rep in t["reparticao"]:
                assert 99 <= sum(rep.values()) <= 101, (ano, rom, rep)
    assert "COFINS" in d["2026"]["I"]["reparticao"][0]
    assert "CBS" in d["2027"]["I"]["reparticao"][0] and "COFINS" not in d["2027"]["I"]["reparticao"][0]
    assert "ICMS" not in d["2033"]["I"]["reparticao"][0] and d["2033"]["I"]["reparticao"][0]["IBS"] == 34.0
    # Anexo I, 3ª faixa: 9,5% com R$ 13.860 a deduzir (LC 123)
    f3 = d["2027"]["I"]["aliquotas"][2]
    assert (f3["ate"], f3["aliquota"], f3["deduzir"]) == (720000.0, 9.5, 13860.0)


def test_cbs_nao_fixada_fica_nula():
    c = _d()["cbs_ibs"]
    assert c["2027"]["cbs"] == 10.4 and c["2027"]["ibs"] == 0.1
    for a in ("2028", "2029", "2033"):
        assert c[a]["cbs"] is None


def test_receita_aliquotas_com_resposta_simulada(monkeypatch):
    calculadora_tributos._CACHE.clear()
    respostas = {"/dados-abertos/versao": {"versaoDb": "V0074"}, "/dados-abertos/aliquota-uniao": {"aliquotaReferencia": 11.3},
                 "/dados-abertos/aliquota-uf": {"aliquotaReferencia": 0.05}}

    def falso_get(url, params=None, timeout=None):
        for k, v in respostas.items():
            if url.endswith(k):
                return httpx.Response(200, json=v, request=httpx.Request("GET", url))
        return httpx.Response(404, request=httpx.Request("GET", url))
    monkeypatch.setattr(calculadora_tributos.httpx, "get", falso_get)
    r = cli.get("/tributos/receita/aliquotas", params={"data": "2027-03-01", "uf": 35})
    assert r.status_code == 200
    assert r.json()["cbs"]["aliquotaReferencia"] == 11.3 and r.json()["ibs_uf"]["aliquotaReferencia"] == 0.05
    assert cli.get("/tributos/receita/aliquotas", params={"data": "03/2027"}).status_code == 422


def test_receita_fora_do_ar(monkeypatch):
    calculadora_tributos._CACHE.clear()
    monkeypatch.setattr(calculadora_tributos.time, "sleep", lambda s: None)

    def falha(url, params=None, timeout=None):
        raise httpx.ConnectError("sem rede")
    monkeypatch.setattr(calculadora_tributos.httpx, "get", falha)
    assert cli.get("/tributos/receita/aliquotas", params={"data": "2027-03-01"}).status_code == 503


def test_regime_geral_limita_itens_e_repassa(monkeypatch):
    assert cli.post("/tributos/receita/regime-geral", json={"itens": [{}] * 51}).status_code == 422

    def falso_post(url, json=None, timeout=None):
        assert url.endswith("/regime-geral")
        return httpx.Response(200, json={"objetos": [{"tribCalc": {}}]}, request=httpx.Request("POST", url))
    monkeypatch.setattr(calculadora_tributos.httpx, "post", falso_post)
    r = cli.post("/tributos/receita/regime-geral", json={"itens": [{"numero": 1}]})
    assert r.status_code == 200 and r.json()["status"] == 200


def test_pagina_recusada_vira_503(monkeypatch):
    def html(url, json=None, timeout=None):
        return httpx.Response(200, text="<html>Request Rejected</html>", request=httpx.Request("POST", url))
    monkeypatch.setattr(calculadora_tributos.httpx, "post", html)
    assert cli.post("/tributos/receita/regime-geral", json={"itens": [{"numero": 1}]}).status_code == 503


@pytest.mark.parametrize("campo", ["perfis", "atividades", "linha"])
def test_json_valido(campo):
    d = json.loads(calculadora_tributos.ARQ.read_text(encoding="utf-8"))
    assert d[campo]


# ---------- catálogo de profissões (busca por texto na calculadora) ----------
def _ocup():
    r = cli.get("/tributos/ocupacoes")
    assert r.status_code == 200
    return r.json()


def test_ocupacoes_fontes_e_formato():
    d = _ocup()
    ativ = {a["id"] for a in _d()["atividades"]}
    assert all(v.startswith("https://") for v in d["fontes"].values())
    assert set(d["fontes"]) == {"m", "c", "p"}
    for nome, cnae, a, mei, fonte, extra in d["itens"]:
        assert nome and len(cnae) == 7 and cnae.isdigit()
        assert a in ativ, (nome, a)
        assert mei in ("", "c", "s", "a", "k") and fonte in d["fontes"]


def test_ocupacoes_do_mei_do_anexo_xi():
    d = _ocup()
    mei = [i for i in d["itens"] if i[4] == "m"]
    assert len(mei) >= 450                       # o Anexo XI tem 470 ocupações
    assert all(i[3] for i in mei)                # toda ocupação da lista pode ser MEI
    nomes = " ".join(i[0].lower() for i in mei)
    for p in ("costureiro", "pedreiro", "sapateiro", "serralheiro", "borracheiro", "afiador" if False else "amolador"):
        assert p in nomes
    # caminhoneiro da Tabela B usa o limite próprio
    assert any(i[3] == "k" for i in mei)


def test_ocupacoes_profissoes_fora_do_mei_e_cnae():
    d = _ocup()
    por = {i[0]: i for i in d["itens"]}
    assert por["Engenheiro civil"][2] == "engenharia" and por["Engenheiro civil"][3] == ""   # engenharia não é MEI
    assert por["Advogado"][2] == "advocacia"
    assert sum(1 for i in d["itens"] if i[4] == "c") > 1000                                    # subclasses da CNAE
    # nada de banco, seguradora ou administração pública
    assert not any(i[1][:2] in ("64", "65", "84") for i in d["itens"])


def test_ocupacoes_servico_do_mei_vira_servico():
    por = {i[0]: i for i in _ocup()["itens"] if i[4] == "m"}
    costura = [i for n, i in por.items() if n.lower().startswith("costureiro(a) de roupas sob medida")][0]
    assert costura[3] == "s" and costura[2] == "servicos"   # a tabela do MEI diz: só ISS


def test_lucro_real_regras():
    d = _d()
    r = d["real"]
    assert r["pis"] == 1.65 and r["cofins"] == 7.6
    assert all(u.startswith("https://") for u in r["fontes"].values())
    assert d["presumido"]["limite"] == 78000000
    assert "não é calculado" not in next(p for p in d["perfis"] if p["id"] == "presumido")["texto"]
