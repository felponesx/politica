"""Aba Multas: leitura das fontes (scripts/multas.py, com arquivos sintéticos, sem internet) e API (app/multas.py)."""
import json

from fastapi.testclient import TestClient

from app import multas as api
from app.main import app
from scripts import multas as mu


def test_numero_e_cnpj():
    assert mu.numero("1.234,56") == 1234.56
    assert mu.numero("813956,38") == 813956.38
    assert mu.numero("") is None and mu.numero(None) is None
    assert mu.numero(10) == 10.0
    assert mu.cnpj_ok("15.413.826/0001-50") == "15413826000150"
    assert mu.cnpj_ok("123.456.789-09") is None      # CPF nunca entra


def test_nome_limpo():
    assert mu.nome_limpo("TOV CORRETORA LTDA -") == "TOV CORRETORA LTDA"
    assert mu.nome_limpo("Cia. X - ENEL CE") == "Cia. X - ENEL CE"


def test_nome_bonito():
    assert mu.nome_bonito("DL PARTICIPACOES S/A") == "Dl Participacoes S/A"
    assert mu.nome_bonito("Cia. Energética do Ceará - ENEL CE") == "Cia. Energética do Ceará - ENEL CE"
    assert mu.nome_bonito("BANCO TRAVELEX S.A.") == "Banco Travelex S.A."


ANEEL = ('"DatGeracaoConjuntoDados";"SigAgenteFiscalizador";"NumAutoInfracao";"DatLavraturaAutoInfracao";"NomNaturezaFiscalizacao";"DscObjetoFiscalizado";"CodObjetoFiscalizado";'
         '"NomAgenteFiscalizado";"NumCPFCNPJAgenteFiscalizado";"NumProcessoPunitivo";"NumProcessoPunitivoANEEL";"DatRecebimentoAutoInfracao";"DscTipoPenalidade";"VlrPenalidade";'
         '"DtRecebimentoRecurso";"DatDecisaoJuizo";"DscDecisaoCompletaJuizo";"DscAtoJuizo";"VlrMultaAposJuizo";"DatDecisaoDiretoria";"DscDecisaoCompletaDiretoria";"DscAtoDiretoria";'
         '"VlrMultaAposDiretoria";"NumTermoEncerramento";"DatLavraTE";"DscEnquadramentoAI";"NumTermoNotificacao";"NumProcessoFiscalizacao"\r\n')


def linha_aneel(nome, cnpj, data, valor, juizo="", v_juizo="", dir_="", v_dir=""):
    return (f'"2026-12-14";"ANEEL";"1/2019";"{data}";"Comercial";"x";"x";"{nome}";"{cnpj}";"p";"";"{data}";" Multa";"{valor}";"";"{"2020-01-01" if juizo else ""}";"{juizo}";"";"{v_juizo}";'
            f'"{"2021-01-01" if dir_ else ""}";"{dir_}";"";"{v_dir}";"";"";" Multa do Grupo I";"";"p"\r\n')


def test_aneel_pj_e_valor_apos_decisao():
    txt = ANEEL + linha_aneel("ENERGISA MS", "15413826000150", "2019-03-22", "813956,38") \
        + linha_aneel("ENERGISA MS", "15413826000150", "2020-01-01", "1000,00", "Recurso acatado parcialmente", "400,00", "Decisão anterior mantida", "400,00") \
        + linha_aneel("PESSOA FISICA", "12345678909", "2020-01-01", "50,00")
    r = mu.ler_aneel(txt)
    assert len(r) == 2                                     # CPF fora
    assert r[0]["valor"] == 813956.38 and r[0]["apos"] is None and r[0]["instancia"] is None
    assert r[1]["apos"] == 400.0 and r[1]["instancia"] == "Diretoria"


CAB_F = "Processo_numero;Area_Tecnica;Concessionaria;Trecho;N_AI_NI;Data_Auto_Infraçao;Dispositivo_infringido;Decisao_1_Instancia;Valor_penalidade_Decisao_1;Data_Decisao_1;Decisao_2_Instancia;Data_decisao_2;Valor_penalidade_Decisao_2;Pagamento;Valor_Pagamento;Açao_Judicial_Numero;Situaçao\r\n"


def lin_f(conc, d1, v1, d2, v2, pg="Não Houve", vpg="0,00", sit="EM TRÂMITE"):
    return f'"p";"GEREF";"{conc}";"Malha";"AI/1";"03/10/2025";"Contrato";"{d1}";{v1};;"{d2}";;{v2};"{pg}";{vpg};"x";"{sit}"\r\n'


def test_ferro_valor_final():
    txt = CAB_F + lin_f("RMS", "Multa", "100,00", "Multa", "60,00") + lin_f("RMS", "Multa", "200,00", "Cancelamento", "0,00") \
        + lin_f("FCA", "Multa", "300,00", "Pendente", "0,00", "Sim", "50,00", "JUDICIALIZADO") + lin_f("FCA", "Advertência", "0,00", "Advertência", "0,00") \
        + lin_f("FCA", "Cancelamento", "0,00", "Não Aplicável", "0,00", sit="Texto solto qualquer")
    r = mu.ler_antt_ferro(txt)
    assert [x["final"] for x in r] == [60.0, 0.0, 300.0, None, None]
    assert r[1]["mudou_2a"] and r[1]["valor_cancelado"] == 200.0
    assert r[2]["pago"] == 50.0 and r[2]["situacao"] == "JUDICIALIZADO"
    assert r[4]["situacao"] == "OUTRO"                      # texto fora da lista de situações não vira categoria


def test_bcb_pj_dedup_e_final():
    base = {"PAS": "1", "Nome": "BANCO X SA", "CPF_CNPJ": "33658576000108", "Data_da_decisao_1_instancia": "2021-04-14", "Tipo_penalidade_1_instancia": "MULTA",
            "Valor_da_multa_1_instancia": 100.0, "Apresentou_recurso": "SIM", "Tipo_penalidade_2_instancia": "MULTA", "Valor_da_multa_2_instancia": 40.0, "Situacao": "MULTA PAGA"}
    linhas = [base, dict(base), dict(base, PAS="2", Tipo_penalidade_2_instancia="NÃO HOUVE PENALIDADE", Valor_da_multa_2_instancia=None),
              dict(base, PAS="3", CPF_CNPJ="12345678909"), dict(base, PAS="4", Tipo_penalidade_2_instancia=None, Valor_da_multa_2_instancia=None)]
    r = mu.ler_bcb(linhas)
    assert len(r) == 3                                      # repetido e CPF fora
    assert [x["final"] for x in r] == [40.0, 0.0, 100.0]


def doc_pequeno():
    aneel = mu.ler_aneel(ANEEL + linha_aneel("ENERGISA MS", "15413826000150", "2019-03-22", "1000,00", "Recurso acatado parcialmente", "400,00"))
    ferro = mu.ler_antt_ferro(CAB_F + lin_f("RMS", "Multa", "100,00", "Multa", "60,00", "Sim", "10,00"))
    bcb = mu.ler_bcb([{"PAS": "1", "Nome": "BANCO X SA", "CPF_CNPJ": "33658576000108", "Data_da_decisao_1_instancia": "2021-04-14", "Tipo_penalidade_1_instancia": "MULTA",
                       "Valor_da_multa_1_instancia": 100.0, "Apresentou_recurso": "NÃO", "Situacao": "MULTA PAGA"}])
    rod = mu.ler_antt_rod("escopo_autuacao;mes;uf;amparo_legal;codigo_infracao;descricao_infracao;quantidade_autos\nFretamento;JANEIRO;DF;x;111;Defeito ? item;6\n", "passageiros")
    for r in rod:
        r["ano"], r["tipo"] = 2023, "passageiros"
    return mu.montar(aneel, ferro, bcb, rod, hoje="2026-12-16")


def test_montar_resumos():
    d = doc_pequeno()
    assert d["aneel"]["resumo"]["valor_lancado"] == 1000.0 and d["aneel"]["resumo"]["valor_apos"] == 400.0
    assert d["ferro"]["resumo"]["valor_final"] == 60.0 and d["ferro"]["resumo"]["pago"] == 10.0
    assert d["bcb"]["resumo"]["valor_final"] == 100.0
    assert d["rod"]["autos"] == 6 and "–" in d["rod"]["top_infracoes"]["passageiros"][0][0]
    nomes = {e[2]: e[0] for e in d["ents"]}
    assert nomes["bcb"] == "Banco X SA" and nomes["ferro"] == "RMS"


def test_api_le_arquivo_e_nao_inventa(tmp_path, monkeypatch):
    arq = tmp_path / "multas.json"
    arq.write_text(json.dumps(doc_pequeno()), encoding="utf-8")
    monkeypatch.setattr(api, "ARQ", arq)
    api.recarregar()
    c = TestClient(app)
    b = c.get("/multas/base").json()
    assert "não se somam" in b["aviso"] and len(b["ents"]) == 3
    r = c.get("/multas/resumo").json()
    assert r["top"]["bcb"][0][1] == "Banco X SA"
    ent = next(i for i, e in enumerate(b["ents"]) if e[2] == "ferro")
    e = c.get(f"/multas/empresa/{ent}").json()
    assert e["nome"] == "RMS" and e["linhas"][0]["valor_final"] == 60.0
    assert c.get("/multas/empresa/999").status_code == 404
    api.recarregar()


def test_sem_arquivo_responde_404(tmp_path, monkeypatch):
    monkeypatch.setattr(api, "ARQ", tmp_path / "nao_existe.json")
    api.recarregar()
    c = TestClient(app)
    assert c.get("/multas/base").status_code == 404
    assert c.get("/multas/resumo").status_code == 404
    assert c.get("/multas/empresa/0").status_code == 404
    api.recarregar()
