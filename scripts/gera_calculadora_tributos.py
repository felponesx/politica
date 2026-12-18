"""Gera app/dados/calculadora_tributos.json: as regras da calculadora de impostos (Reforma tributária › Calculadora), ano a ano, cada uma com a fonte oficial.

Uso: python -m scripts.gera_calculadora_tributos [--receita]
  --receita  também consulta a API oficial da calculadora da Receita Federal (alíquotas de referência da CBS e do IBS por ano) e guarda o resultado com a versão da base.
Precisa de app/dados/simples_anexos.json (python -m scripts.simples_anexos <lc123.md> <lc214.md>).

Regras do conteúdo:
- só número que está em lei, decreto, portaria ou página oficial (com o link); o que ainda não foi fixado fica "a fixar" (null) e a calculadora diz que o total está incompleto;
- o salário mínimo de 2027 ainda não saiu em decreto: a calculadora usa o de 2026 num campo que a pessoa pode trocar;
- é estimativa: ICMS e ISS dependem do estado, do município e dos créditos; lucro real não é calculado.
"""
from __future__ import annotations

import json
import sys
from datetime import date
from pathlib import Path

DADOS = Path(__file__).resolve().parent.parent / "app" / "dados"
ARQ = DADOS / "calculadora_tributos.json"
RECEITA_API = "https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo/api/calculadora"

PL = "https://www.planalto.gov.br/ccivil_03/leis/lcp/"
F_LC123 = PL + "lcp123.htm"
F_LC214 = PL + "lcp214.htm"
F_LC238 = PL + "lcp238.htm"
F_LC224 = PL + "lcp224.htm"
F_LC239 = PL + "lcp239.htm"
F_EC132 = "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm"
F_MEI26 = "https://www8.receita.fazenda.gov.br/simplesnacional/noticias/NoticiaCompleta.aspx?id=c3b2044c-ff97-432a-b33c-ecf2a3df6dc3"
F_IR26 = "https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026"
F_L15270 = "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15270.htm"
F_PFAE = "https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/programas-e-atividades/cnpj-da-pessoa-fisica"
F_PFAE_NOT = ("https://www.gov.br/receitafederal/pt-br/assuntos/noticias/emissao-do-cnpj-e-de-documentos-fiscais-por-pessoas-fisicas-"
              "contribuintes-da-cbs-comecara-em-1o-de-janeiro-de-2027")
F_INSS26 = "https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal"
F_SENADO_CBS = ("https://www12.senado.leg.br/noticias/materias/2026/12/09/"
                "senado-fixa-em-10-5-a-aliquota-de-referencia-da-cbs-novo-tributo-para-2027")
F_L9249 = "https://www.planalto.gov.br/ccivil_03/leis/l9249.htm"
F_L9718 = "https://www.planalto.gov.br/ccivil_03/leis/l9718compilada.htm"
F_L10637 = "https://www.planalto.gov.br/ccivil_03/leis/2002/l10637.htm"
F_L10833 = "https://www.planalto.gov.br/ccivil_03/leis/2003/l10.833.htm"
F_L8212 = "https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm"
F_LC116 = PL + "lcp116.htm"
F_RECEITA_CALC = "https://github.com/ReceitaFederal/calculadora-rtc-regime-regular"
F_RECEITA_CALC_SN = "https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional"
F_DEC_SM = "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/decreto/d12797.htm"

# ---------- tipos de contribuinte ----------
PERFIS = [
    {"id": "nano", "nome": "Pessoa física sem CNPJ", "curto": "CPF (autônomo pequeno)",
     "texto": "Autônomo que trabalha só com o CPF. A partir de 2027, com receita abaixo de metade do limite do MEI no ano, é nanoempreendedor: não paga CBS nem IBS e não precisa de CNPJ.",
     "fonte": F_LC214},
    {"id": "pfae", "nome": "CPF com CNPJ (\"CNPJ técnico\")", "curto": "CNPJ da pessoa física",
     "texto": "É o CNPJ da Pessoa Física com Atividade Econômica (PFAE). Obrigatório a partir de 1º/1/2027 para a pessoa física que é contribuinte da CBS e do IBS "
              "(autônomo e profissional liberal acima do limite do nanoempreendedor, quem aluga ou vende imóveis como contribuinte, cartórios). Não vira empresa: "
              "continua pagando o imposto de renda e o INSS como pessoa física, e passa a pagar CBS e IBS sobre o que fatura.",
     "fonte": F_PFAE, "desde": "2027-01-01"},
    {"id": "mei", "nome": "MEI", "curto": "Microempreendedor individual",
     "texto": "Paga um valor fixo por mês (DAS), qualquer que seja o faturamento, até o limite do ano.", "fonte": F_LC123},
    {"id": "simples", "nome": "Pequena empresa (Simples Nacional)", "curto": "ME ou EPP no Simples",
     "texto": "Um boleto só (DAS) com a alíquota da tabela do anexo da atividade, que cresce com o faturamento dos últimos 12 meses. Limite de R$ 4,8 milhões por ano.",
     "fonte": F_LC123},
    {"id": "presumido", "nome": "Empresa no lucro presumido", "curto": "Empresa média ou grande",
     "texto": "Imposto de renda e CSLL sobre um lucro presumido (percentual fixo do faturamento), mais os tributos sobre o faturamento e os encargos da folha. "
              "Pode optar quem fatura até R$ 78 milhões por ano; acima disso o lucro real é obrigatório.",
     "fonte": F_L9249},
    {"id": "real", "nome": "Empresa no lucro real", "curto": "Empresa grande (ou com lucro pequeno)",
     "texto": "Imposto de renda e CSLL sobre o lucro de verdade da empresa (receitas menos custos e despesas), PIS e Cofins não cumulativos com crédito das compras (até 2026; depois CBS e IBS, também com crédito), ICMS ou ISS e os encargos da folha. "
              "É obrigatório acima de R$ 78 milhões por ano e para bancos, seguradoras e outras atividades da lei; qualquer empresa pode optar. Informe o lucro: sem ele o imposto de renda e a CSLL não têm como ser calculados.",
     "fonte": F_L9718},
]

# ---------- atividades ----------
# anexo: anexo do Simples (V/III = Fator R); mei: comercio | servicos | ambos | caminhoneiro | None (não pode ser MEI)
# irpj/csll: percentual de presunção no lucro presumido (Lei 9.249, arts. 15 e 20); local: "icms" | "iss" | "icms_iss"
# red_cbs: redução das alíquotas de CBS e IBS no regime regular (LC 214: art. 127 = 30%; arts. 128 a 138 = 60%; bares e restaurantes, art. 275 = 40%)
ATIVIDADES = [
    {"id": "comercio", "nome": "Comércio (loja, mercado, venda de produtos)", "anexo": "I", "mei": "comercio", "irpj": 8, "csll": 12, "local": "icms", "red_cbs": 0},
    {"id": "industria", "nome": "Indústria (fabricação)", "anexo": "II", "mei": "comercio", "irpj": 8, "csll": 12, "local": "icms", "red_cbs": 0,
     "nota": "O IPI de cada produto (tabela TIPI) não entra na conta; a partir de 2027 fica zerado para quase todos os produtos (fora da Zona Franca de Manaus)."},
    {"id": "construcao_mat", "nome": "Construção civil (obra com material incluído)", "anexo": "IV", "mei": "servicos", "irpj": 8, "csll": 12, "local": "iss", "red_cbs": 0,
     "nota": "No Simples, a construção civil fica no Anexo IV: o INSS da empresa (20% da folha e o RAT) é pago fora do DAS. No lucro presumido, a presunção de 8% vale só para empreitada com todos os materiais."},
    {"id": "construcao_mo", "nome": "Construção civil (só mão de obra)", "anexo": "IV", "mei": "servicos", "irpj": 32, "csll": 32, "local": "iss", "red_cbs": 0,
     "nota": "No Simples, a construção civil fica no Anexo IV: o INSS da empresa (20% da folha e o RAT) é pago fora do DAS."},
    {"id": "servicos", "nome": "Serviços em geral (salão, conserto, manutenção, limpeza)", "anexo": "III", "mei": "servicos", "irpj": 32, "csll": 32, "local": "iss", "red_cbs": 0},
    {"id": "restaurante", "nome": "Restaurante, bar e lanchonete", "anexo": "I", "mei": "comercio", "irpj": 8, "csll": 12, "local": "icms", "red_cbs": 40,
     "nota": "Bares e restaurantes têm regime específico de CBS e IBS (LC 214, arts. 273 a 276): alíquotas 40% menores e o cliente empresa não aproveita crédito."},
    {"id": "transporte_carga", "nome": "Transporte de cargas", "anexo": "III", "mei": "caminhoneiro", "irpj": 8, "csll": 12, "local": "icms", "red_cbs": 0,
     "nota": "No Simples, o transporte de cargas entre cidades fica no Anexo III, mas paga ICMS no lugar do ISS."},
    {"id": "ti", "nome": "Tecnologia, programação e consultoria", "anexo": "V/III", "mei": None, "irpj": 32, "csll": 32, "local": "iss", "red_cbs": 0},
    {"id": "engenharia", "nome": "Engenharia e arquitetura (projetos)", "anexo": "V/III", "mei": None, "irpj": 32, "csll": 32, "local": "iss", "red_cbs": 30},
    {"id": "saude", "nome": "Médico, dentista, fisioterapeuta e outros da saúde", "anexo": "V/III", "mei": None, "irpj": 32, "csll": 32, "local": "iss", "red_cbs": 60},
    {"id": "advocacia", "nome": "Advocacia", "anexo": "IV", "mei": None, "irpj": 32, "csll": 32, "local": "iss", "red_cbs": 30,
     "nota": "No Simples, a advocacia fica no Anexo IV: o INSS da empresa é pago fora do DAS."},
    {"id": "contabilidade", "nome": "Contabilidade", "anexo": "III", "mei": None, "irpj": 32, "csll": 32, "local": "iss", "red_cbs": 30},
    {"id": "educacao", "nome": "Escola, curso e ensino", "anexo": "III", "mei": "servicos", "irpj": 32, "csll": 32, "local": "iss", "red_cbs": 60},
    {"id": "limpeza_vigilancia", "nome": "Limpeza, conservação e vigilância", "anexo": "IV", "mei": None, "irpj": 32, "csll": 32, "local": "iss", "red_cbs": 0,
     "nota": "No Simples, limpeza, conservação e vigilância ficam no Anexo IV (LC 123, art. 18, § 5º-C): o INSS da empresa (20% da folha e o RAT) é pago fora do DAS."},
    {"id": "profissional", "nome": "Publicidade, design, consultoria e outros serviços profissionais", "anexo": "V/III", "mei": None, "irpj": 32, "csll": 32, "local": "iss", "red_cbs": 0,
     "nota": "O anexo (V ou III, pelo Fator R) e a redução de CBS/IBS dependem do serviço exato; esta é uma aproximação. Confirme o seu CNAE com o contador."},
]

# ---------- regras que mudam por ano ----------
# MEI: limite do ano (LC 123, art. 18-A, § 1º; LC 238/2026 para 2027 e 2028); caminhoneiro: art. 18-F
MEI = {
    "2026": {"limite": 81000, "fonte": F_LC123},
    "2027": {"limite": 110000, "fonte": F_LC238, "nota": "LC 238/2026: limite de R$ 110 mil em 2027 e até 2 empregados. Quem faturou até R$ 97.200 em 2026 continua MEI; entre R$ 97.200 e R$ 110 mil pode pedir de novo em janeiro de 2027 (Resolução CGSN 198/2026)."},
    "2028": {"limite": 140000, "fonte": F_LC238, "nota": "LC 238/2026: limite de R$ 140 mil a partir de 1º/1/2028."},
}
MEI_CAMINHONEIRO = {"limite": 251600, "fonte": F_LC123, "nota": "Transportador autônomo de cargas inscrito como MEI (LC 123, art. 18-F): limite de R$ 251.600 e INSS de 12% do salário mínimo."}
MEI_DAS = {"inss": 5, "inss_caminhoneiro": 12, "icms": 1, "iss": 5,
           "fonte": F_MEI26, "texto": "DAS do MEI: INSS de 5% do salário mínimo (12% para o caminhoneiro), mais R$ 1 de ICMS (comércio e indústria) e R$ 5 de ISS (serviços)."}

SALARIO_MINIMO = {"2026": {"valor": 1621.00, "fonte": F_DEC_SM, "oficial": True},
                  "nota": "O salário mínimo de 2027 ainda não foi fixado em decreto. A calculadora usa o de 2026 (R$ 1.621); troque pelo novo quando sair."}

# Simples Nacional: limites (LC 123, art. 3º e art. 19)
SIMPLES = {"limite": 4800000, "sublimite": 3600000, "fator_r": 28, "fonte": F_LC123}

# CBS e IBS no regime regular (pessoa física com CNPJ e lucro presumido). null = ainda não fixado.
# 2026: teste (0,9% e 0,1%), compensado com PIS/Cofins ou dispensado de recolher para quem cumpre as obrigações (LC 214, art. 348).
# 2027 e 2028: CBS = referência menos 0,1 ponto; IBS de 0,1% (0,05% estadual + 0,05% municipal) — EC 132, ADCT arts. 125 a 127.
CBS_IBS = {
    "2026": {"cbs": 0.9, "ibs": 0.1, "teste": True, "fonte": F_EC132,
             "texto": "Ano de teste: CBS de 0,9% e IBS de 0,1% aparecem na nota, mas não são recolhidos por quem cumpre as obrigações (ou são descontados do PIS e da Cofins)."},
    "2027": {"cbs": 10.4, "cbs_ref": 10.5, "ibs": 0.1, "fonte": F_SENADO_CBS,
             "texto": "CBS de referência de 10,5% fixada pelo Senado em 9/12/2026 (aguarda promulgação); em 2027 e 2028 a CBS é a referência menos 0,1 ponto (10,4%), por causa do IBS de teste de 0,1%."},
    "2028": {"cbs": None, "ibs": 0.1, "fonte": F_EC132, "texto": "A CBS de 2028 ainda será fixada por resolução do Senado. IBS segue em 0,1%."},
    "2029": {"cbs": None, "ibs": None, "ibs_fracao": 10, "fonte": F_EC132, "texto": "Transição: IBS com 10% da alíquota de referência (ainda a fixar pelo Senado); ICMS e ISS a 90%."},
    "2030": {"cbs": None, "ibs": None, "ibs_fracao": 20, "fonte": F_EC132, "texto": "IBS com 20%; ICMS e ISS a 80%."},
    "2031": {"cbs": None, "ibs": None, "ibs_fracao": 30, "fonte": F_EC132, "texto": "IBS com 30%; ICMS e ISS a 70%."},
    "2032": {"cbs": None, "ibs": None, "ibs_fracao": 40, "fonte": F_EC132, "texto": "IBS com 40%; ICMS e ISS a 60%."},
    "2033": {"cbs": None, "ibs": None, "ibs_fracao": 100, "fonte": F_EC132, "texto": "IBS pleno; ICMS e ISS extintos."},
}
# parte do ICMS e do ISS que continua valendo em cada ano (EC 132, ADCT art. 128)
ICMS_ISS_FRACAO = {"2026": 100, "2027": 100, "2028": 100, "2029": 90, "2030": 80, "2031": 70, "2032": 60, "2033": 0}

# Pessoa física: IR mensal (carnê-leão), redução da Lei 15.270/2025 e INSS do contribuinte individual
IR_MENSAL = {"ano": 2026, "fonte": F_IR26,
             "faixas": [[2428.80, 0, 0], [2826.65, 7.5, 182.16], [3751.05, 15, 394.16], [4664.68, 22.5, 675.49], [None, 27.5, 908.73]],
             "reducao": {"ate": 5000.00, "max": 312.89, "faixa_ate": 7350.00, "a": 978.62, "b": 0.133145, "fonte": F_L15270,
                         "texto": "Lei 15.270/2025: até R$ 5.000 por mês o imposto fica zero; de R$ 5.000,01 a R$ 7.350 a redução diminui aos poucos (R$ 978,62 − 0,133145 × rendimento)."},
             "nota": "Tabela de 2026. Não há tabela nova publicada para 2027: a calculadora usa a de 2026 nos anos seguintes."}
INSS_CI = {"teto": 8475.55, "aliquota": 20, "simplificado": 11, "fonte": F_INSS26,
           "texto": "Contribuinte individual (autônomo): 20% do que ganha, até o teto de R$ 8.475,55 (2026); ou 11% do salário mínimo no plano simplificado (aposenta por idade, com 1 salário mínimo)."}

# Lucro presumido
PRESUMIDO = {
    "irpj": 15, "irpj_adicional": 10, "adicional_acima_mes": 20000, "csll": 9,
    "pis": 0.65, "cofins": 3.0, "pis_cofins_ate": "2026-12-31",
    "acrescimo": [
        {"desde": "2026-01-01", "pct": 10, "acima_ano": 5000000, "fonte": F_LC224,
         "texto": "LC 224/2025: a presunção de IRPJ e CSLL sobe 10% sobre a parte do faturamento anual acima de R$ 5 milhões."},
        {"desde": "2027-01-01", "pct": 20, "acima_ano": 5000000, "fonte": F_LC239, "csll_desde": "2027-03-01",
         "texto": "LC 239/2026: o aumento passa a 20% (IRPJ a partir de 1º/1/2027; CSLL a partir de 1º/3/2027)."},
    ],
    "folha": {"inss": 20, "rat": 2, "terceiros": 5.8, "fonte": F_L8212,
              "texto": "Encargos da empresa sobre a folha: INSS patronal de 20%, RAT de 1% a 3% (conforme o risco da atividade) e contribuições a terceiros (Sistema S, salário-educação, Incra), em torno de 5,8%."},
    "fontes": {"presuncao": F_L9249, "pis_cofins": F_L9718, "limite": F_L9718},
    "limite": 78000000,
}

# Lucro real: PIS e Cofins não cumulativos (até 2026) com crédito das compras; IRPJ e CSLL sobre o lucro informado (mesmas alíquotas do presumido)
REAL = {
    "pis": 1.65, "cofins": 7.6, "pis_cofins_ate": "2026-12-31",
    "fontes": {"pis": F_L10637, "cofins": F_L10833, "obrigatoriedade": F_L9718, "irpj_csll": F_L9249},
    "texto": "Lucro real: PIS de 1,65% e Cofins de 7,6% sobre o faturamento menos o crédito das compras (até 2026); IRPJ de 15% (mais 10% sobre o lucro acima de R$ 20 mil por mês) e CSLL de 9% sobre o lucro real. A presunção do lucro (e o aumento da LC 224 e LC 239) não vale aqui.",
}

ISS = {"min": 2, "max": 5, "fonte": F_LC116, "texto": "ISS: de 2% a 5%, conforme o município e o serviço (LC 116/2003). Confira a do seu município."}

# ---------- linha do tempo (o que entra e quando) ----------
LINHA = [
    {"data": "2027-01-01", "titulo": "MEI: limite de R$ 110 mil e até 2 empregados", "fonte": F_LC238},
    {"data": "2027-01-01", "titulo": "CNPJ da pessoa física (\"CNPJ técnico\") obrigatório para quem é contribuinte da CBS e do IBS", "fonte": F_PFAE_NOT},
    {"data": "2027-01-01", "titulo": "Nanoempreendedor: pessoa física com receita abaixo de 50% do limite do MEI não paga CBS nem IBS", "fonte": F_LC214},
    {"data": "2027-01-01", "titulo": "CBS no lugar do PIS e da Cofins; IPI zerado para quase todos os produtos", "fonte": F_EC132},
    {"data": "2027-01-01", "titulo": "Simples Nacional: CBS e IBS dentro do DAS no lugar do PIS e da Cofins (novas tabelas da LC 214)", "fonte": F_LC214},
    {"data": "2027-01-01", "titulo": "Lucro presumido: aumento da presunção do IRPJ passa a 20% acima de R$ 5 milhões", "fonte": F_LC239},
    {"data": "2027-03-01", "titulo": "Lucro presumido: aumento de 20% também na CSLL", "fonte": F_LC239},
    {"data": "2028-01-01", "titulo": "MEI: limite de R$ 140 mil", "fonte": F_LC238},
    {"data": "2029-01-01", "titulo": "Começa a troca do ICMS e do ISS pelo IBS (10% por ano até 2032)", "fonte": F_EC132},
    {"data": "2033-01-01", "titulo": "ICMS e ISS extintos; só CBS e IBS", "fonte": F_EC132},
]
SEM_DATA = [
    {"titulo": "Split payment (pagamento dividido)", "texto": "A LC 214 manda implantar o pagamento dividido, em que o tributo é separado do valor pago na hora da compra, mas não há data oficial de início para empresas nem para pessoas físicas. Notícias falam em 2027 ou 2028; até a Receita e o Comitê Gestor publicarem o cronograma, não há data.",
     "fonte": F_LC214},
    {"titulo": "CBS de 2028 em diante e IBS de 2029 em diante", "texto": "As alíquotas ainda serão fixadas por resolução do Senado. Enquanto isso, a calculadora mostra esses tributos como \"a fixar\" e avisa que o total está incompleto.",
     "fonte": F_LC214},
    {"titulo": "Salário mínimo de 2027", "texto": "Muda o DAS do MEI e o INSS mínimo. Ainda sem decreto; troque o valor no campo da calculadora quando sair.", "fonte": F_DEC_SM},
]


def receita_aliquotas() -> dict:
    """Consulta a API oficial da calculadora da Receita (dados abertos) para cada ano. Só leitura; nenhum dado pessoal é enviado."""
    import time

    import httpx
    base = RECEITA_API + "/dados-abertos"
    out = {}

    class _C:
        def __init__(self, c):
            self.c = c

        def get(self, url, params=None):
            for n in range(4):
                r = self.c.get(url, params=params)
                try:
                    r.raise_for_status()
                    r.json()
                    return r
                except Exception:
                    if n == 3:
                        raise
                    time.sleep(2 * (n + 1))

    with httpx.Client(timeout=30) as c0:
        c = _C(c0)
        versao = c.get(base + "/versao").json()
        for ano in range(2026, 2034):
            d = f"{ano}-06-01"
            u = c.get(base + "/aliquota-uniao", params={"data": d}).json()
            e = c.get(base + "/aliquota-uf", params={"data": d, "codigoUf": 35}).json()
            m = c.get(base + "/aliquota-municipio", params={"data": d, "codigoMunicipio": 3550308}).json()
            out[str(ano)] = {"cbs": u, "ibs_uf_sp": e, "ibs_mun_sao_paulo": m}
    return {"versao": versao, "consultado_em": date.today().isoformat(), "url": RECEITA_API, "anos": out,
            "nota": "Valores da base de testes da calculadora oficial (ambiente de homologação). Para 2028 em diante ela repete números provisórios: "
                    "a calculadora do BRASIL+ só usa as alíquotas fixadas em lei ou resolução."}


def montar(com_receita: bool = False) -> dict:
    sa = json.loads((DADOS / "simples_anexos.json").read_text(encoding="utf-8"))
    d = {
        "conferido_em": date.today().isoformat(),
        "anos": [str(a) for a in range(2026, 2034)],
        "ano_padrao": "2027",
        "aviso": "Estimativa para ter uma ideia do peso dos impostos. Não substitui o contador: ICMS e ISS dependem do estado, do município e dos créditos de cada compra; "
                 "no lucro real o imposto de renda depende do lucro que você informa; valores \"a fixar\" ainda não foram definidos em lei e ficam fora do total.",
        "perfis": PERFIS, "atividades": ATIVIDADES, "mei": MEI, "mei_caminhoneiro": MEI_CAMINHONEIRO, "mei_das": MEI_DAS,
        "salario_minimo": SALARIO_MINIMO, "simples": SIMPLES, "simples_anexos": sa, "cbs_ibs": CBS_IBS, "icms_iss_fracao": ICMS_ISS_FRACAO,
        "ir_mensal": IR_MENSAL, "inss_ci": INSS_CI, "presumido": PRESUMIDO, "real": REAL, "iss": ISS, "linha": LINHA, "sem_data": SEM_DATA,
        "receita_calculadora": {"regime_regular": F_RECEITA_CALC, "simples": F_RECEITA_CALC_SN, "api": RECEITA_API,
                                "texto": "A Receita Federal publica a calculadora oficial da CBS e do IBS como código aberto (licença MIT) e uma versão on-line de testes. "
                                         "O servidor BRASIL+ consulta essa API (GET /tributos/receita/aliquotas); com o programa da Receita rodando no PC, aponte RECEITA_CALC_URL para ele."},
        "pfae": {"desde": "2027-01-01", "fonte": F_PFAE, "noticia": F_PFAE_NOT},
    }
    if com_receita:
        d["receita_api"] = receita_aliquotas()
    elif ARQ.exists():
        antigo = json.loads(ARQ.read_text(encoding="utf-8"))
        if antigo.get("receita_api"):
            d["receita_api"] = antigo["receita_api"]
    return d


if __name__ == "__main__":
    d = montar("--receita" in sys.argv)
    ARQ.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{ARQ}: {len(d['atividades'])} atividades, {len(d['anos'])} anos, receita_api={'sim' if d.get('receita_api') else 'não'}")
