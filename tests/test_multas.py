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


# ---- ANAC, ANS e ANP (16/12/2026)

def test_anac_valor_e_especie():
    texto = ("Atualizado em: 2026-08-01\n"
             '"Número do processo";"Número da notificação ou do auto de infração";"Concessionária";"Ementa";"Data de Decisão";"Espécie de penalidade aplicada";"Valor da penalidade aplicada"\n'
             '"00065.1/2013";"271/2013";"SBBR - Inframerica Concessionária do Aeroporto de Brasília S/A";"x";"2016-03-15";"MULTADA";"R$ 10,608,000.00"\n'
             '"00065.2/2013";"272/2013";"SBBR - Inframerica Concessionária do Aeroporto de Brasília S/A";"x";"2016-04-01";"ARQUIVADO";"N/A"\n')
    r = mu.ler_anac(texto)
    assert len(r) == 2
    assert r[0]["valor"] == 10608000.0 and r[0]["especie"] == "MULTADA" and r[0]["data"] == "2016-03-15"
    assert r[1]["valor"] is None                      # N/A vira "não informado", nunca zero


def test_ans_cnpj_e_sem_pagamento():
    texto = ("NR_PROCESSO;TIPO_PROCESSO;REGISTRO_OPERADORA;CNPJ;RAZAO_SOCIAL;STATUS_DEMANDA;DT_DECISAO_1A;VL_MULTA_FINAL_APLICADA;VL_PAGO_A_VISTA_ANS;VL_PARCELAS_ANS_PAGAS;TIPO_PENALIDADE\n"
             "1;Consumidor;1;29.135.795/0001-27;Unimed Teste-Soc.Coop.Ltda.;Em Cobrança;31/05/2019;47520;;2247397;Multa Pecuniária\n"
             "2;Consumidor;2;;Operadora Sem CNPJ;Arquivado;01/01/2020;;;;Multa Pecuniária\n")
    r = mu.ler_ans(texto)
    assert r[0]["cnpj"] == "29135795000127" and r[0]["valor"] == 47520.0 and r[0]["data"] == "2019-05-31"
    assert "pago" not in r[0]                         # o campo de pagamento da ANS não é somado
    assert r[1]["cnpj"] is None and r[1]["valor"] is None


def test_anp_pula_cpf_e_le_cabecalho_depois_do_aviso():
    texto = ("Aviso da ANP\nOutra linha\n"
             "Status Processo;Superintendência;Número do Processo;Número do DUF;CNPJ/CPF;Razão Social;Vencimento;Valor da Multa;Valor Total Pago\n"
             "Processo Pago;SFI-SP;1;2;12.345.678/0001-90;POSTO EXEMPLO LTDA;13/07/2016;7050000,00;1000,50\n"
             "Processo Pago;SFI-SP;3;4;123.456.789-09;PESSOA FÍSICA;13/07/2016;100,00;\n")
    r = mu.ler_anp(texto)
    assert len(r) == 1                                # CPF fica de fora
    assert r[0]["cnpj"] == "12345678000190" and r[0]["valor"] == 7050000.0 and r[0]["pago"] == 1000.5
    assert r[0]["status"] == "Processo Pago" and r[0]["data"] == "2016-07-13"


def test_montar_com_as_tres_fontes_novas():
    anac = [{"nome": "AEROPORTO X S/A", "processo": "1", "auto": "2", "data": "2020-01-01", "especie": "MULTADA", "valor": 1000.0}]
    ans = [{"nome": "OPERADORA Y", "cnpj": "12345678000190", "processo": "9", "tipo": "Consumidor", "data": "2019-05-31",
            "penalidade": "Multa Pecuniária", "status": "Arquivado", "valor": 500.0},
           {"nome": "OPERADORA Y", "cnpj": "12345678000190", "processo": "10", "tipo": "Consumidor", "data": "2019-06-01",
            "penalidade": "Multa Pecuniária", "status": "Em Cobrança", "valor": 300.0}]
    anp = [{"nome": "POSTO Z LTDA", "cnpj": "12345678000190", "processo": "5", "status": "Processo Pago", "superintendencia": "SFI-SP",
            "data": "2016-07-13", "valor": 200.0, "pago": 50.0}]
    d = mu.montar([], [], [], [], anac=anac, ans=ans, anp=anp, hoje="2026-12-16")
    fontes = {e[2] for e in d["ents"]}
    assert {"anac", "ans", "anp"} <= fontes
    assert d["ans"]["resumo"]["valor"] == 300.0       # arquivado não entra no total
    assert d["ans"]["resumo"]["valor_arquivados"] == 500.0
    ent_ans = next(e for e in d["ents"] if e[2] == "ans")
    assert ent_ans[5] == 300.0 and ent_ans[6] is None  # sem valor pago
    assert d["anac"]["resumo"]["multadas"] == 1 and d["anac"]["linhas"][0][5] == 1000.0
    assert d["anp"]["linhas"][0][6] == 50.0
    assert d["ans"]["resumo"]["aviso"]                  # o aviso do pagamento vai junto do número
