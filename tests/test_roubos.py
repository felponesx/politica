"""Roubos e furtos: conta por 100 mil, último ano completo e comportamento sem arquivo gerado."""
import json

import pytest

from app import roubos


@pytest.fixture
def base_pequena(tmp_path, monkeypatch):
    d = {
        "fontes": {"sinesp": {"anos": [2025]}},
        "cats": {"sp": ["roubo_veiculo", "furto_veiculo", "roubo_carga", "roubo_outros", "furto_outros"],
                 "rj": ["roubo_celular", "furto_celular", "roubo_veiculo", "furto_veiculos", "roubo_carga",
                        "roubo_transeunte", "recuperacao_veiculos"],
                 "sinesp": ["roubo_veiculo", "furto_veiculo", "roubo_carga"]},
        "populacao": {"3500000": 100000},
        "nomes": {},
        "sp": {"mun_mes": {}, "total_mes": {"2025-01": [10, 0, 0, 0, 0], "2025-12": [30, 0, 0, 0, 0]},
               "periodo": {}, "local": {}, "ruas": {}},
        "rj": {"mun_mes": {}},
        "brasil": {"uf_mes": {"SP": {f"2025-{m:02d}": [100, 50, 5] for m in range(1, 13)},
                              "RJ": {"2025-01": [7, 1, 0]}},
                   "populacao_uf": {"SP": 1000000, "RJ": 500000}},
    }
    arq = tmp_path / "crimes.json"
    arq.write_text(json.dumps(d), encoding="utf-8")
    monkeypatch.setattr(roubos, "ARQ", arq)
    roubos.base.cache_clear()
    yield d
    roubos.base.cache_clear()


def test_ultimo_ano_completo_ignora_ano_parcial(base_pequena):
    # RJ só tem janeiro: não conta como ano completo; SP tem 12 meses
    assert roubos._ano_completo_sinesp(base_pequena) == 2025


def test_taxa_por_100_mil_usa_populacao_do_estado(base_pequena):
    r = roubos.resumo()
    sp = r["brasil"]["por_uf"]["SP"]
    assert sp["n"]["roubo_veiculo"] == 1200  # 12 meses x 100
    assert sp["por_100k"]["roubo_veiculo"] == 120.0  # 1.200 / 1.000.000 x 100 mil
    assert sp["populacao"] == 1000000


def test_uf_sem_ano_completo_nao_recebe_taxa_inventada(base_pequena):
    # RJ só tem janeiro de 2025: não é "zero", é "não informado" (nada de soma parcial)
    r = roubos.resumo()
    rj = r["brasil"]["por_uf"]["RJ"]
    assert rj["n"] is None
    assert rj["por_100k"] is None


def test_avisos_dizem_o_que_a_base_nao_tem(base_pequena):
    r = roubos.resumo()
    texto = " ".join(r["avisos"])
    assert "celular" in texto and "modelo" in texto and "recuperados" in texto.lower()


def test_sem_arquivo_responde_nenhum(tmp_path, monkeypatch):
    monkeypatch.setattr(roubos, "ARQ", tmp_path / "nao_existe.json")
    roubos.base.cache_clear()
    assert roubos.base() is None
    assert roubos.resumo() is None
    roubos.base.cache_clear()
