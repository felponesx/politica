"""Aba Reforma tributária: todo item precisa de fonte oficial https; sem fonte é descartado."""
from fastapi.testclient import TestClient

from app import reforma_tributaria as rt
from app.main import app


def test_todo_item_tem_fonte():
    d = rt.guia()
    assert d is not None
    for lista, campo in rt._LISTAS.items():
        assert d[lista], lista
        assert all(x[campo].startswith("https://") for x in d[lista]), lista
    assert d["reducoes"]["fonte"].startswith("https://") and d["imposto_seletivo"]["fonte"].startswith("https://")


def test_descarta_item_sem_fonte(monkeypatch, tmp_path):
    arq = tmp_path / "r.json"
    arq.write_text('{"destaques":[{"rotulo":"a","fonte":""},{"rotulo":"b","fonte":"https://x"}],"leis":[{"sigla":"x"}],"reducoes":{"fonte":""}}', encoding="utf-8")
    monkeypatch.setattr(rt, "ARQ", arq)
    rt.recarregar()
    try:
        d = rt.guia()
        assert [x["rotulo"] for x in d["destaques"]] == ["b"]
        assert d["leis"] == [] and "reducoes" not in d
    finally:
        monkeypatch.undo()
        rt.recarregar()


def test_numeros_principais():
    d = rt.guia()
    assert any(x["valor"] == "10,5%" for x in d["destaques"])
    anos = {x["ano"]: x for x in d["aliquotas_anos"]}
    assert "0,9%" in anos["2026"]["cbs"] and "0,1%" in anos["2026"]["ibs"]
    # split payment não pode virar fato com data
    assert any("Split payment" in x["titulo"] for x in d["pendencias"])
    assert not any("split" in x["titulo"].lower() for x in d["calendario"])


def test_rota():
    c = TestClient(app)
    r = c.get("/reforma-tributaria")
    assert r.status_code == 200 and r.json()["imposto_seletivo"]["itens"]
