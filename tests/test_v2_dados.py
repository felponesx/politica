"""V2 do site (site-v2/): integridade da base de indicadores, regras de dado e código das telas. Não usa rede nem banco."""
import base64
import gzip
import json
import math
import re
import shutil
import subprocess
from pathlib import Path

import pytest

from scripts.v2.cpf import limpar

RAIZ = Path(__file__).resolve().parents[1] / "site-v2"
BASE = RAIZ / "dados" / "v2"
UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split()


def le(nome):
    d = json.loads((BASE / f"{nome}.json").read_text("utf-8"))
    return json.loads(gzip.decompress(base64.b64decode(d["__gz"]))) if "__gz" in d else d


@pytest.fixture(scope="module")
def I():
    return le("indicadores")


@pytest.fixture(scope="module")
def M():
    return le("municipios")


def numeros(x):
    if isinstance(x, float):
        yield x
    elif isinstance(x, list):
        for y in x:
            yield from numeros(y)
    elif isinstance(x, dict):
        for y in x.values():
            yield from numeros(y)


def test_todo_arquivo_abre_e_nao_tem_numero_invalido_nem_cpf():
    arqs = sorted(BASE.rglob("*.json"))
    assert len(arqs) > 90
    for a in arqs:
        d = le(a.relative_to(BASE).with_suffix(""))
        assert d, a
        assert all(math.isfinite(n) for n in numeros(d)), a
        assert limpar(json.dumps(d, ensure_ascii=False))[1] == 0, f"CPF em {a}"


def test_limpeza_de_cpf():
    t, n = limpar('{"a":"FULANO DE TAL 52998224725","b":"processo 12345678901","c":"paga a 529.982.247-25 em maio","d":"52998224725"}')
    assert n == 2 and '"FULANO DE TAL"' in t and "12345678901" in t and "(CPF retirado)" in t


def test_indicador_tem_fonte_periodo_unidade_e_classe(I):
    ids = [i["id"] for i in I["ind"]]
    assert len(ids) == len(set(ids)) >= 50
    for i in I["ind"]:
        assert i["nome"] and i["desc"] and i["fonte"] and i["periodo"], i["id"]
        assert i["link"].startswith("https://"), i["id"]
        assert i["un"] in {"brl", "usd", "int", "dec", "pct", "idx", "km2"}, i["id"]
        assert i["classe"] in {"oficial", "consolidado", "estimado", "historico"}, i["id"]
        assert i.get("por") is None or i["por"] in ids, i["id"]


def test_percentuais_e_estados_validos(I, M):
    un = {i["id"]: i for i in I["ind"]}
    for k, v in I["uf"].items():
        assert set(v) <= set(UFS), k
        assert un[k]["n_uf"] == sum(x is not None for x in v.values()), k
        if un[k]["un"] == "pct" and k not in {"divida_rec"}:
            assert all(x is None or x >= 0 for x in v.values()), k
    for k, v in M["v"].items():
        assert len(v) == len(M["ibge"]) == len(M["nome"]) == len(M["uf"]), k
        assert un[k]["n_mun"] == sum(x is not None for x in v), k
        if un[k]["un"] in {"brl", "int", "km2"}:
            assert all(x is None or x >= 0 for x in v), k


def test_municipios_unicos_e_codigo_da_uf_certo(M):
    cod = {"RO": 11, "AC": 12, "AM": 13, "RR": 14, "PA": 15, "AP": 16, "TO": 17, "MA": 21, "PI": 22, "CE": 23, "RN": 24, "PB": 25, "PE": 26, "AL": 27, "SE": 28, "BA": 29,
           "MG": 31, "ES": 32, "RJ": 33, "SP": 35, "PR": 41, "SC": 42, "RS": 43, "MS": 50, "MT": 51, "GO": 52, "DF": 53}
    assert len(set(M["ibge"])) == 5571
    assert all(int(str(c)[:2]) == cod[u] for c, u in zip(M["ibge"], M["uf"]))


def test_sem_dado_nao_vira_zero(M):
    """Prefeitura que não entregou as contas fica sem dado; gasto zero não existe."""
    for k in ("desp", "desp_hab"):
        if k in M["v"]:
            assert 0 not in M["v"][k], k
            assert None in M["v"][k], k


def test_soma_dos_municipios_fecha_com_o_estado(I, M):
    for k in ("transf_mun",):
        soma = dict.fromkeys(UFS, 0)
        for u, x in zip(M["uf"], M["v"][k]):
            soma[u] += x or 0
        for u in UFS:
            assert soma[u] == pytest.approx(I["uf"][k][u], rel=1e-3), (k, u)


def test_por_habitante_bate_com_o_total(I, M):
    pop = M["v"]["pop"]
    por = {i["id"]: i["por"] for i in I["ind"] if i.get("por")}
    vistos = 0
    for k, h in por.items():
        if k in M["v"] and h in M["v"]:
            for t, ph, p in list(zip(M["v"][k], M["v"][h], pop))[::97]:
                if t and ph and p:
                    assert t / p == pytest.approx(ph, rel=.12), (k, h)      # a população do cálculo pode ser a do ano do dado
                    vistos += 1
    assert vistos > 30


def test_emendas_pix_fecham_com_o_programa():
    R = le("pix/resumo")
    por_ano = {a["ano"]: a for a in R["por_ano"]}
    for c in R["confere"]:
        assert c["soma_dos_pagamentos"] == pytest.approx(c["informado_no_programa"], rel=1e-6), c["ano"]
        assert por_ano[c["ano"]]["pago"] == pytest.approx(c["soma_dos_pagamentos"], rel=1e-6)
    for a in R["por_ano"]:
        assert a["pago"] <= a["liquidado"] + 1 <= a["empenhado"] + 2 <= a["indicado"] + 3, a["ano"]


def test_orgaos_nao_somam_etapas_e_nao_inventam_liquidado():
    O = le("orgaos")
    n = len(O["anos"])
    for k, o in O["org"].items():
        assert len(o["p"]) == n, k
        assert "l" not in o or all(x != 0 for x in o["l"]), k       # a fonte não publica o liquidado por órgão: não pode aparecer como zero


def test_alertas_tem_motivo_origem_e_aviso():
    C = le("conferencia")
    assert "irregular" in C["aviso"].lower()
    for a in C["alertas"]:
        assert a["t"] in C["regras"], a
        assert a["m"] and a["l"], a
    for k, r in C["regras"].items():
        assert len(r) >= 3 and all(r[:3]), k                          # nome, regra e por que pode acontecer
    proibidas = re.compile(r"\b(fraude|corrup|crime|criminos|desvio de|superfatura)", re.I)
    assert not proibidas.search(json.dumps([C["regras"], [a["m"] for a in C["alertas"]]], ensure_ascii=False))


def test_fontes_dizem_o_que_falta():
    F = le("fontes")
    assert len(F["usadas"]) >= 40 and F["faltam"]
    assert all("https://" in json.dumps(f) or "http://" in json.dumps(f) for f in F["usadas"])


def test_empresas_ligadas_so_por_cnpj():
    E = le("emp/indice")
    raiz = E["v"][E["cols"].index("raiz")]
    assert len(raiz) == len(set(raiz)) > 60000
    assert all(re.fullmatch(r"\d{8}", str(r)) for r in raiz)


def test_scripts_e_estilos_existem():
    html = (RAIZ / "index.html").read_text("utf-8")
    arqs = re.findall(r'<script src="(js/[^"]+)"', html)
    assert len(arqs) >= 18
    assert all((RAIZ / a).exists() for a in arqs)
    for c in re.findall(r'href="(css/[^"]+)"', html):
        assert (RAIZ / c).exists()


def test_sem_chave_nem_endereco_do_original():
    for a in [RAIZ / "index.html", *(RAIZ / "js").glob("*.js")]:
        s = a.read_text("utf-8")
        assert not re.search(r"(AIza[\w-]{30}|ghp_\w{30}|sk-[A-Za-z0-9]{30}|pplx-\w{20})", s), a
        assert not re.search(r"(?<![\w.])(alert|confirm|prompt)\(", s), f"{a}: diálogo do navegador não abre em página incorporada"


@pytest.mark.skipif(not shutil.which("node"), reason="sem Node")
def test_javascript_sem_erro_de_sintaxe():
    for a in sorted((RAIZ / "js").glob("*.js")):
        r = subprocess.run(["node", "--check", str(a)], capture_output=True, text=True, timeout=30)
        assert r.returncode == 0, r.stderr[:400]


@pytest.mark.skipif(not shutil.which("node"), reason="sem Node")
def test_nome_repetido_entre_arquivos():
    """Dois arquivos com o mesmo nome no topo derrubam a página inteira (o segundo nem roda)."""
    arqs = re.findall(r'<script src="(js/[^"]+)"', (RAIZ / "index.html").read_text("utf-8"))
    codigo = """const vm=require("vm"),fs=require("fs"),c=vm.createContext({});let ruim=[];
for(const f of process.argv.slice(1)){try{vm.runInContext(fs.readFileSync(f,"utf8"),c,{filename:f})}catch(e){if(e.name==="SyntaxError")ruim.push(f+": "+e.message)}}
if(ruim.length){console.error(ruim.join("\\n"));process.exit(1)}process.exit(0)"""
    r = subprocess.run(["node", "-e", codigo, *(str(RAIZ / a) for a in arqs)], capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr[:500]


@pytest.mark.skipif(not shutil.which("node"), reason="sem Node")
def test_descompactador_proprio_igual_ao_oficial():
    """Navegador antigo não tem DecompressionStream: o descompactador do site precisa dar o mesmo resultado."""
    s = (RAIZ / "js" / "04-dados.js").read_text("utf-8")
    i = s.index("function inflar(")
    prof, j = 0, s.index("{", i)
    for k in range(j, len(s)):
        prof += (s[k] == "{") - (s[k] == "}")
        if prof == 0:
            break
    codigo = s[i:k + 1] + """
const zlib=require("zlib"),t=Buffer.from(JSON.stringify(Array.from({length:4000},(_,i)=>["São Paulo",i*7919%1000,"ação"])));
for(const level of [0,1,6,9]){const c=zlib.gzipSync(t,{level});if(Buffer.compare(Buffer.from(inflar(new Uint8Array(c))),t))process.exit(1)}"""
    assert subprocess.run(["node", "-e", codigo], timeout=60).returncode == 0
