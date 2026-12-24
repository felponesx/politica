"""V3 do site (site-v3/ + scripts/v3): consertos nos dados da cópia, código das telas e página montada. Não usa rede nem banco."""
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

from scripts.v3 import dados_v3

RAIZ = Path(__file__).resolve().parents[1]
V3 = RAIZ / "site-v3"
CPF, CPF_PONTOS = "52998224725", "529.982.247-25"          # número de teste, válido só no cálculo do dígito


def test_cpf_sai_do_campo_e_do_texto():
    d = {"documento": CPF, "nome": f"FULANO DE TAL {CPF}", "itens": [{"cnpj": CPF_PONTOS}, f"MARIA {CPF_PONTOS}"]}
    assert dados_v3.sem_cpf(d) == 4
    assert d["documento"] is None and d["pessoa_fisica"] is True and d["nome"] == "FULANO DE TAL"
    assert "529" not in json.dumps(d)


def test_cnpj_codigo_de_candidato_e_valores_ficam():
    d = {"cnpj": "00394460000141", "sq_candidato": "50000608572", "objeto": "Contrato 12345/2026 de R$ 1.234.567,89", "valor": 52998224725}
    antes = json.loads(json.dumps(d))
    assert dados_v3.sem_cpf(d) == 0 and d == antes


def test_composicao_conta_so_quem_esta_no_cargo():
    parl = {"itens": [{"casa": "camara", "uf": "SP", "partido": "A", "em_exercicio": True}, {"casa": "camara", "uf": "SP", "partido": "B", "em_exercicio": False},
                      {"casa": "senado", "uf": "SP", "partido": "A", "em_exercicio": True}]}
    c = dados_v3.composicao(lambda k: parl if k == "/parlamentares" else {"itens": []})
    assert c["camara"]["partidos"] == {"A": 1} and c["senado"]["por_uf"] == {"SP": {"A": 1}} and c["prefeito"] is None


def test_telas_existem_e_menu_e_o_do_original():
    pag = (V3 / "index.html").read_text("utf-8")
    arqs = re.findall(r'src="(js/[^"]+)"', pag)
    assert "js/21-clareza.js" in arqs and all((V3 / a).is_file() for a in arqs)
    nav = lambda t: re.findall(r'\["([a-z]+)","([^"]+)"', re.search(r"const NAV=\[(.+?)\];", t, re.S)[1])
    novo = nav("\n".join((V3 / a).read_text("utf-8") for a in arqs))
    original = [x for x in nav((RAIZ / "site/index.html").read_text("utf-8")) if x[0] != "robos"]      # "Robôs e auditoria" não existe no artefato
    assert novo and novo == original


@pytest.mark.skipif(not shutil.which("node"), reason="precisa do node")
@pytest.mark.parametrize("arq", sorted((V3 / "js").glob("*.js")), ids=lambda a: a.name)
def test_codigo_sem_erro_de_escrita(arq):
    r = subprocess.run(["node", "--check", str(arq)], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[:400]


def test_sem_chave_no_codigo_publicado():
    for a in (V3 / "js").glob("*.js"):
        t = a.read_text("utf-8")
        assert not re.search(r"(?<![\w+/=])(AIza[\w-]{30,}|sk-[\w-]{20,}|pplx-\w{20,}|ghp_\w{20,}|IGQ\w{20,})", t), a.name
