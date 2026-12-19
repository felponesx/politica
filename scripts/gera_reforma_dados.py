"""Gera app/dados/reforma_tributaria.json (conteúdo curado; cada item com fonte oficial). Rodar da raiz do repositório."""
import json

PL = "https://www.planalto.gov.br/ccivil_03/"
EC132 = PL + "constituicao/emendas/emc/emc132.htm"
LC214 = PL + "leis/lcp/lcp214.htm"
LC227 = PL + "leis/lcp/lcp227.htm"
MP1399 = PL + "_ato2023-2026/2026/mpv/mpv1399.htm"
L15270 = PL + "_ato2023-2026/2025/lei/L15270.htm"
RF = "https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria-do-consumo/"
RF_ENTENDA = RF + "entenda"
RF_CRONO = RF + "orientacoes-da-reforma-tributaria/cronograma"
SEN_CBS = "https://www12.senado.leg.br/noticias/materias/2026/12/09/senado-fixa-em-10-5-a-aliquota-de-referencia-da-cbs-novo-tributo-para-2027"
SEN_CAE = "https://www12.senado.leg.br/noticias/materias/2026/12/09/comissao-do-senado-aprova-contribuicao-sobre-bens-e-servicos-de-10-5-para-2027"
SEN_TCU = "https://www12.senado.leg.br/noticias/materias/2026/10/28/reforma-tributaria-tcu-calcula-aliquota-da-cbs-em-11-3-para-2027"
IFI = "https://www12.senado.leg.br/ifi/pdf/nt62_nov2026_cbs.pdf"
CAM_MP = "https://www.camara.leg.br/noticias/1316363-medida-provisoria-regulamenta-o-imposto-seletivo-para-2027"

doc = {
    "conferido_em": "2026-12-16",
    "aviso": ("Resumo da reforma tributária do consumo e dos principais tributos, conferido em 16/12/2026 nos textos oficiais (Planalto, Senado, Câmara e Receita Federal) e com o link de cada item. "
              "É um guia de leitura, não aconselhamento tributário: a regra muda por produto, serviço, regime da empresa e estado, e leis, medidas provisórias e atos da Receita e do Comitê Gestor do IBS continuam sendo publicados. "
              "Para decidir algo importante, confira o texto da lei."),
    "destaques": [
        {"rotulo": "CBS em 2027", "valor": "10,5%", "detalhe": "alíquota de referência fixada pelo Senado em 9/12/2026 (o TCU tinha calculado 11,3%). Em 2027 e 2028 a CBS tem redução de 0,1 ponto (10,5% − 0,1 = 10,4%), por causa do IBS de teste.", "fonte": SEN_CBS},
        {"rotulo": "Ano-teste de 2026", "valor": "0,9% + 0,1%", "detalhe": "CBS de 0,9% e IBS de 0,1%, compensados com o PIS e a Cofins devidos no mesmo período.", "fonte": RF_ENTENDA},
        {"rotulo": "Alíquota média efetiva", "valor": "7,1%", "detalhe": "para uma cesta padrão de consumo das famílias, segundo o relator no Senado, porque vários setores têm alíquota zero ou reduzida. Não é uma segunda alíquota.", "fonte": SEN_CAE},
        {"rotulo": "Teto da soma CBS + IBS", "valor": "26,5%", "detalhe": "se a soma das alíquotas de referência estimadas passar disso, o governo deve propor uma lei complementar para trazê-la de volta (LC 214, art. 475, § 11).", "fonte": LC214},
        {"rotulo": "Fim da transição", "valor": "2033", "detalhe": "o ICMS e o ISS deixam de existir e o IBS vale por inteiro.", "fonte": EC132},
    ],
    "estimativas": [
        {"texto": "O governo estima arrecadar R$ 636 bilhões com a CBS em 2027 e R$ 41,9 bilhões com o Imposto Seletivo (estimativas do governo, não valores arrecadados).", "fonte": SEN_TCU}
    ],
    "o_que_muda": [
        {"sai": "PIS e Cofins", "entra": "CBS", "quem": "União (Receita Federal)", "quando": "2027", "detalhe": "Extintos a partir de 2027 e substituídos pela CBS (ADCT, art. 126). Em 2026 só há o teste, compensado com eles.", "fonte": EC132},
        {"sai": "IPI", "entra": "Imposto Seletivo (em parte)", "quem": "União", "quando": "2027", "detalhe": "A partir de 2027 a alíquota do IPI fica em zero para quase todos os produtos (ADCT, art. 126I, \"a\"). O Imposto Seletivo cobra só de bens prejudiciais à saúde ou ao meio ambiente.", "fonte": RF_ENTENDA},
        {"sai": "IOF-seguros", "entra": "CBS", "quem": "União", "quando": "2027", "detalhe": "Segundo a Instituição Fiscal Independente do Senado, a CBS passa a substituir também o IOF sobre seguros em 2027. Os demais IOF não mudam.", "fonte": IFI},
        {"sai": "ICMS", "entra": "IBS", "quem": "Estados e Distrito Federal, pelo Comitê Gestor do IBS", "quando": "2029 a 2033", "detalhe": "Cai para 90%, 80%, 70% e 60% da alíquota de 2029 a 2032 (ADCT, art. 128) e é extinto em 2033 (art. 129).", "fonte": EC132},
        {"sai": "ISS", "entra": "IBS", "quem": "Municípios e Distrito Federal, pelo Comitê Gestor do IBS", "quando": "2029 a 2033", "detalhe": "Mesmo calendário do ICMS: reduz de 2029 a 2032 e é extinto em 2033.", "fonte": EC132},
        {"sai": "—", "entra": "Imposto Seletivo (IS)", "quem": "União", "quando": "2027", "detalhe": "Novo imposto sobre a produção, extração, comercialização ou importação de bens e serviços prejudiciais à saúde ou ao meio ambiente (LC 214, art. 409). Cobrança a partir de 2/2/2027.", "fonte": LC214},
    ],
    "como_funciona": [
        {"texto": "CBS e IBS são do tipo IVA: não cumulativos. O que se paga em cada etapa vira crédito na etapa seguinte, para não haver imposto sobre imposto.", "fonte": SEN_TCU},
        {"texto": "A CBS é federal e administrada pela Receita Federal. O IBS é de estados, Distrito Federal e municípios, administrado em conjunto pelo Comitê Gestor do IBS (CGIBS), que a LC 227/2026 criou.", "fonte": LC227},
        {"texto": "As alíquotas de referência são fixadas por resolução do Senado: a da CBS de 2027 a 2035 e a do IBS de 2029 a 2035; depois de 2035 vale a do ano anterior (LC 214, art. 18). Estados e municípios podem fixar a própria alíquota tendo a de referência como base.", "fonte": LC214},
    ],
    "aliquotas_anos": [
        {"ano": "2026", "cbs": "0,9% (teste)", "ibs": "0,1% (teste, estadual)", "antigos": "ICMS, ISS, PIS e Cofins seguem valendo; o teste é compensado nos tributos atuais", "fonte": EC132},
        {"ano": "2027", "cbs": "referência de 10,5% (menos 0,1 ponto: 10,4%)", "ibs": "0,1% (0,05% estadual + 0,05% municipal)", "antigos": "PIS e Cofins extintos; IPI em zero para quase todos os produtos; começa o Imposto Seletivo", "fonte": SEN_CBS},
        {"ano": "2028", "cbs": "a fixar por resolução do Senado (com a redução de 0,1 ponto)", "ibs": "0,1% (0,05% estadual + 0,05% municipal)", "antigos": "ICMS e ISS em 100%", "fonte": EC132},
        {"ano": "2029", "cbs": "a fixar por resolução do Senado", "ibs": "10% do IBS; referência a fixar pelo Senado", "antigos": "ICMS e ISS em 90%", "fonte": RF_ENTENDA},
        {"ano": "2030", "cbs": "a fixar por resolução do Senado", "ibs": "20% do IBS", "antigos": "ICMS e ISS em 80%", "fonte": RF_ENTENDA},
        {"ano": "2031", "cbs": "a fixar por resolução do Senado", "ibs": "30% do IBS", "antigos": "ICMS e ISS em 70%", "fonte": RF_ENTENDA},
        {"ano": "2032", "cbs": "a fixar por resolução do Senado", "ibs": "40% do IBS", "antigos": "ICMS e ISS em 60%", "fonte": RF_ENTENDA},
        {"ano": "2033", "cbs": "a fixar por resolução do Senado", "ibs": "IBS pleno", "antigos": "ICMS e ISS extintos", "fonte": EC132},
        {"ano": "Depois de 2035", "cbs": "a do ano anterior", "ibs": "a do ano anterior", "antigos": "—", "fonte": LC214},
    ],
    "reducoes": {
        "fonte": LC214,
        "reducao_60": {"titulo": "Redução de 60% da alíquota (art. 128)", "itens": [
            "serviços de educação", "serviços de saúde", "dispositivos médicos", "dispositivos de acessibilidade para pessoas com deficiência", "medicamentos",
            "alimentos destinados ao consumo humano", "produtos de higiene pessoal e limpeza consumidos principalmente por famílias de baixa renda",
            "produtos agropecuários, aquícolas, pesqueiros, florestais e extrativistas vegetais in natura", "insumos agropecuários e aquícolas",
            "produções nacionais artísticas, culturais, de eventos, jornalísticas e audiovisuais", "comunicação institucional", "atividades desportivas",
            "bens e serviços de soberania e segurança nacional, segurança da informação e cibernética"]},
        "reducao_30": {"titulo": "Redução de 30% da alíquota (art. 127)", "texto": "Serviços de profissionais de atividade intelectual (científica, literária ou artística) fiscalizados por conselho profissional:",
                       "itens": ["administradores", "advogados", "arquitetos e urbanistas", "assistentes sociais", "bibliotecários", "biólogos", "contabilistas", "economistas", "economistas domésticos",
                                 "profissionais de educação física", "engenheiros e agrônomos", "estatísticos", "médicos veterinários e zootecnistas", "museólogos", "químicos", "profissionais de relações públicas",
                                 "técnicos industriais", "técnicos agrícolas"]},
        "zero": {"titulo": "Alíquota zero", "itens": [
            ["Cesta Básica Nacional de Alimentos", "art. 125 e Anexo I"], ["Dispositivos médicos", "arts. 143, I, e 144"], ["Dispositivos de acessibilidade para pessoas com deficiência", "arts. 143, II, e 145"],
            ["Medicamentos (os listados na lei)", "arts. 143, III, e 146"], ["Produtos de cuidados básicos de saúde menstrual", "arts. 143, IV, e 147"], ["Produtos hortícolas, frutas e ovos", "arts. 143, V, e 148"],
            ["Automóveis comprados por pessoas com deficiência ou com transtorno do espectro autista", "arts. 143, VI, e 149"], ["Automóveis comprados por taxistas profissionais", "arts. 143, VII, e 149"],
            ["Serviços de instituições científicas, tecnológicas e de inovação (ICT) sem fins lucrativos", "arts. 143, VIII, e 156"],
            ["Transporte público coletivo urbano, semiurbano e metropolitano (rodoviário e metroviário)", "art. 157"], ["Produtor rural com receita de até R$ 3,6 milhões no ano", "art. 164"]]},
        "cashback": {"titulo": "Cashback: devolução para famílias de baixa renda (arts. 112 a 124)",
                     "texto": "A CBS e o IBS pagos são devolvidos a quem é responsável por família inscrita no CadÚnico, com renda mensal de até meio salário-mínimo por pessoa, CPF regular e residente no país (art. 113).",
                     "itens": ["100% da CBS e 20% do IBS no botijão de gás de até 13 kg, na energia elétrica, água, esgoto e gás canalizado de uso residencial e nas telecomunicações (art. 118, I)",
                               "20% da CBS e do IBS nos demais casos (art. 118, II)", "União, estados, DF e municípios podem fixar percentuais maiores por lei específica (art. 118, § 1º)"]},
        "simples": {"titulo": "Simples Nacional e MEI", "texto": "Quem está no Simples Nacional ou é MEI segue as regras desses regimes (art. 41, § 2º). O optante do Simples pode escolher apurar o IBS e a CBS pelo regime regular (art. 41, § 3º); se não escolher, não aproveita créditos, mas o comprador no regime regular aproveita crédito do valor pago pelo fornecedor do Simples (art. 47, § 9º)."},
    },
    "imposto_seletivo": {
        "titulo": "Imposto Seletivo em 2027 (MP 1.399/2026)",
        "intro": "A Medida Provisória 1.399, de 4/11/2026, fixa as alíquotas do Imposto Seletivo para 2027. Ela entrou em vigor na publicação e produz efeitos a partir de 2/2/2027 (anterioridade de 90 dias). Segundo o governo, as alíquotas de 2027 foram calculadas para manter a carga atual do IPI; alíquotas que realmente desestimulem o consumo virão em projeto de lei até o fim de maio de 2027, para valer a partir de 2028. Por ser medida provisória, ainda precisa ser votada pelo Congresso.",
        "fonte": MP1399, "fonte_noticia": CAM_MP,
        "itens": [
            ["Cigarros e cigarrilhas", "66,7% sobre base de 15% do preço de varejo + R$ 3,50 por maço (vintena)"],
            ["Demais produtos de fumo (fumígenos)", "37,5%"],
            ["Bebidas açucaradas", "2,6%"],
            ["Cervejas de malte", "4,2%"],
            ["Bebidas alcoólicas em geral (vinhos, fermentados e outras das posições 22.04 e 22.06)", "8%"],
            ["Vermutes e demais bebidas alcoólicas da posição 22.05", "12%"],
            ["Vinhos da madeira, do porto e de xerez; bebidas acima de 14% de álcool; refrescantes com menos de 8% de álcool", "16%"],
            ["Rum e aguardentes de cana-de-açúcar (exceto de melaço)", "20%"],
            ["Demais bebidas alcoólicas da posição 22.08 (inclui aguardentes de melaço de cana)", "24%"],
            ["Carros de passeio (posição 87.03)", "alíquota inicial de 6,3%, mais ajustes por eficiência e sustentabilidade, multiplicada pelo fator 1,21"],
            ["Veículos de carga (posições listadas)", "alíquota inicial de 3,9%, mais ajustes, multiplicada pelo fator 1,21"],
            ["Aeronaves (posição 88.02, exceto a do código 8802.60.00)", "6,8%"],
            ["Embarcações a motor (subposição 8903.3)", "12%"],
            ["Demais embarcações de recreio ou esporte a motor (posição 89.03)", "7,8%"],
            ["Concursos de prognósticos (apostas como a Mega-Sena)", "0,5%"],
            ["Bens minerais extraídos", "zero em 2027 (a lei permite até 0,25%)"],
        ],
        "excecoes": [
            "Alíquota zero para veículos comprados por pessoas com deficiência, pessoas com autismo e taxistas, e para veículos, embarcações e aeronaves de versão sustentável (art. 4º).",
            "Não incide sobre caminhões de peso bruto a partir de 3,5 toneladas (picapes não contam como caminhão) nem sobre veículos, aeronaves e embarcações das Forças Armadas e da segurança pública (art. 5º).",
            "As alíquotas específicas (por litro ou unidade) de bebidas alcoólicas e de fumígenos ficam em zero em 2027, com exceção dos cigarros e cigarrilhas (art. 6º, II).",
        ],
        "geral": "Quem paga o Imposto Seletivo é o fabricante (no primeiro fornecimento), o importador, o arrematante em leilão, o produtor-extrativista ou o fornecedor do serviço (LC 214, art. 424). Ele incide uma vez e não incide nas exportações, exceto na extração de minerais (art. 412, art. 409).",
    },
    "calendario": [
        {"data": "2023-12-20", "titulo": "Emenda Constitucional 132 promulgada", "detalhe": "Cria o IBS, a CBS e o Imposto Seletivo e define a transição até 2033.", "fonte": EC132},
        {"data": "2025-01-16", "titulo": "Lei Complementar 214 sancionada", "detalhe": "Institui o IBS, a CBS e o Imposto Seletivo e traz as regras de alíquota, crédito, redução e cashback.", "fonte": LC214},
        {"data": "2026-01-01", "titulo": "Ano-teste da CBS (0,9%) e do IBS (0,1%)", "detalhe": "O valor é compensado com o PIS e a Cofins; quem cumpre as obrigações acessórias fica dispensado de recolher o teste (LC 214, art. 348, § 1º).", "fonte": RF_ENTENDA},
        {"data": "2026-01-13", "titulo": "Lei Complementar 227 (Comitê Gestor do IBS)", "detalhe": "Cria o CGIBS, o processo administrativo do IBS, a distribuição da arrecadação e as normas gerais do ITCMD.", "fonte": LC227},
        {"data": "2026-08-03", "titulo": "Notas fiscais com campos de IBS e CBS começam a ser exigidas", "detalhe": "Primeiro grupo: NF-e, NFC-e, CT-e, MDF-e, BP-e e outros (cronograma da Receita).", "fonte": RF_CRONO},
        {"data": "2026-10-01", "titulo": "NFS-e e outros documentos entram no cronograma", "detalhe": "NFS-e (exceto serviços específicos), NFCom, DIR e DeRE, primeira fase.", "fonte": RF_CRONO},
        {"data": "2026-11-04", "titulo": "Medida Provisória 1.399 (Imposto Seletivo)", "detalhe": "Fixa as alíquotas do Imposto Seletivo para 2027.", "fonte": MP1399},
        {"data": "2026-12-01", "titulo": "NF-e para quem não é contribuinte do ICMS", "detalhe": "Início da obrigatoriedade dos campos de IBS e CBS.", "fonte": RF_CRONO},
        {"data": "2026-12-09", "titulo": "Senado fixa a CBS de 2027 em 10,5%", "detalhe": "A resolução (PRS 76/2026) segue para promulgação. O TCU tinha calculado 11,3%.", "fonte": SEN_CBS},
        {"data": "2026-12-15", "titulo": "Prazo da primeira entrega da DeRE", "detalhe": "Eventos periódicos mensais referentes a novembro de 2026.", "fonte": RF_CRONO},
        {"data": "2027-01-01", "titulo": "CBS passa a valer no lugar do PIS e da Cofins", "detalhe": "IPI em zero para quase todos os produtos; IBS de 0,1% (0,05% estadual e 0,05% municipal); CBS com redução de 0,1 ponto. Mais documentos fiscais passam a exigir IBS e CBS (NFS-e de vários tipos, NF-e de importação e de combustíveis, parte do Simples Nacional).", "fonte": EC132},
        {"data": "2027-02-02", "titulo": "Imposto Seletivo começa a ser cobrado", "detalhe": "Data em que a MP 1.399 passa a produzir efeitos.", "fonte": MP1399},
        {"data": "2027-03-01", "titulo": "Novo grupo de documentos fiscais", "detalhe": "BP-e de transporte semiurbano e aéreo, NFS-e de plataformas digitais e demais hipóteses do Simples Nacional, entre outros.", "fonte": RF_CRONO},
        {"data": "2027-05-31", "titulo": "Projeto de lei do Imposto Seletivo para 2028 (previsão do governo)", "detalhe": "Até o fim de maio de 2027 o governo diz que enviará ao Congresso as alíquotas que valerão a partir de 2028.", "fonte": CAM_MP},
        {"data": "2027-12-31", "titulo": "Fim da alíquota zero dos minerais no Imposto Seletivo (pela MP)", "detalhe": "A MP zera o imposto sobre bens minerais extraídos até 31/12/2027.", "fonte": MP1399},
        {"data": "2029-01-01", "titulo": "Começa a transição do IBS: 10% IBS, ICMS e ISS a 90%", "detalhe": "A alíquota de referência do IBS passa a ser fixada por resolução do Senado (LC 214, art. 18, II).", "fonte": RF_ENTENDA},
        {"data": "2030-01-01", "titulo": "20% IBS, ICMS e ISS a 80%", "detalhe": "", "fonte": RF_ENTENDA},
        {"data": "2031-01-01", "titulo": "30% IBS, ICMS e ISS a 70%", "detalhe": "", "fonte": RF_ENTENDA},
        {"data": "2032-01-01", "titulo": "40% IBS, ICMS e ISS a 60%", "detalhe": "", "fonte": RF_ENTENDA},
        {"data": "2033-01-01", "titulo": "IBS pleno; ICMS e ISS extintos", "detalhe": "Fim da transição.", "fonte": EC132},
    ],
    "documentos_fiscais": [
        {"data": "2026-08-03", "tipo": "Início da obrigatoriedade", "documentos": "BP-e, CT-e, CT-e OS, DC-e, GTV-e, MDF-e, NF3e, NF-e, NFC-e, NFS-e Via"},
        {"data": "2026-10-01", "tipo": "Início da obrigatoriedade", "documentos": "NFS-e (exceto serviços específicos), NFCom, DIR, DeRE (1ª fase)"},
        {"data": "2026-12-01", "tipo": "Início da obrigatoriedade", "documentos": "NF-e para não contribuinte do ICMS"},
        {"data": "2026-12-15", "tipo": "Prazo da primeira entrega", "documentos": "DeRE, eventos periódicos mensais (novembro de 2026)"},
        {"data": "2027-01-01", "tipo": "Início da obrigatoriedade", "documentos": "NFS-e de bens imateriais, demais fornecimentos, condomínios e locações; NFGas, NFAg; NFS-e do Simples Nacional (hipóteses \"d\" a \"h\"); DeRE de eventos transacionais; Duimp; NF-e de importação e de combustíveis"},
        {"data": "2027-02-15", "tipo": "Prazo da primeira entrega", "documentos": "DeRE, eventos periódicos mensais (janeiro de 2027)"},
        {"data": "2027-03-01", "tipo": "Início da obrigatoriedade", "documentos": "BP-e de transporte semiurbano ou metropolitano e aéreo; NFS-e dos subitens 16.01, 1.03, 1.05 e 1.09 e de plataformas digitais; NF-e ABI; Simples Nacional nas demais hipóteses"},
    ],
    "documentos_fonte": RF_CRONO,
    "documentos_nota": "Cronograma da Receita Federal atualizado em 19/11/2026, com base nos Atos Conjuntos RFB/CGIBS nº 4/2026 (30/7), nº 5/2026 (12/8) e nº 7/2026 (11/11). Em 2026 a falta de IBS e CBS na nota não rejeita o documento, mas isso não dispensa as obrigações.",
    "leis": [
        {"sigla": "EC 132/2023", "nome": "Emenda Constitucional 132", "data": "2023-12-20", "tipo": "Constituição", "o_que": "Reforma tributária do consumo: cria IBS, CBS e Imposto Seletivo, extingue PIS, Cofins, ICMS e ISS e define a transição de 2026 a 2033, os fundos de compensação e de desenvolvimento regional.", "url": EC132},
        {"sigla": "LC 214/2025", "nome": "Lei Complementar 214", "data": "2025-01-16", "tipo": "Lei complementar", "o_que": "Regulamenta o IBS, a CBS e o Imposto Seletivo: quem paga, base, crédito, alíquotas de referência, reduções (60% e 30%), alíquota zero, cashback, documentos fiscais e transição.", "url": LC214},
        {"sigla": "LC 227/2026", "nome": "Lei Complementar 227", "data": "2026-01-13", "tipo": "Lei complementar", "o_que": "Institui o Comitê Gestor do IBS, o processo administrativo do IBS, a distribuição da arrecadação, as normas gerais do ITCMD e as penalidades do IBS e da CBS; altera a LC 214 e o Simples.", "url": LC227},
        {"sigla": "MP 1.399/2026", "nome": "Medida Provisória 1.399", "data": "2026-11-04", "tipo": "Medida provisória", "o_que": "Fixa as alíquotas do Imposto Seletivo para 2027; efeitos a partir de 2/2/2027.", "url": MP1399},
        {"sigla": "PRS 76/2026", "nome": "Resolução do Senado da alíquota de referência da CBS", "data": "2026-12-09", "tipo": "Resolução do Senado", "o_que": "Fixa a alíquota de referência da CBS de 2027 em 10,5%; aprovada pelo Plenário em 9/12/2026 e enviada à promulgação.", "url": SEN_CBS},
        {"sigla": "Atos Conjuntos RFB/CGIBS 4, 5 e 7/2026", "nome": "Atos Conjuntos da Receita e do Comitê Gestor do IBS", "data": "2026-11-11", "tipo": "Ato normativo", "o_que": "Definem e atualizam o cronograma dos documentos fiscais eletrônicos com IBS e CBS.", "url": RF_CRONO},
        {"sigla": "Lei 15.270/2025", "nome": "Lei 15.270 (reforma da renda)", "data": "2025-11-26", "tipo": "Lei", "o_que": "Efeitos desde 1/1/2026: imposto de renda zero até R$ 5 mil por mês (redução parcial até R$ 7.350), imposto mínimo de até 10% para renda acima de R$ 600 mil por ano (a partir do ano-calendário de 2026) e retenção de 10% sobre lucros e dividendos acima de R$ 50 mil por mês de uma mesma empresa.", "url": L15270},
    ],
    "obrigacoes": [
        {"titulo": "Emitir documento fiscal eletrônico com IBS e CBS", "quem": "Empresas", "detalhe": "Quem faz operações com bens ou serviços, inclusive exportações e importações, deve emitir documento fiscal eletrônico (LC 214, art. 60). Os campos de IBS e CBS entram por documento, em datas diferentes, desde 3/8/2026 (cronograma abaixo).", "fonte": RF_CRONO},
        {"titulo": "Em 2026, cumprir as obrigações acessórias dispensa o recolhimento do teste", "quem": "Empresas", "detalhe": "O IBS e a CBS dos fatos geradores de 2026 não precisam ser recolhidos por quem cumpre as obrigações acessórias previstas na legislação (LC 214, art. 348, § 1º).", "fonte": LC214},
        {"titulo": "Entregar a DeRE", "quem": "Empresas", "detalhe": "Declaração de eventos da reforma: primeira entrega dos eventos mensais em 15/12/2026 (novembro de 2026) e em 15/2/2027 (janeiro de 2027).", "fonte": RF_CRONO},
        {"titulo": "Apurar créditos", "quem": "Empresas no regime regular", "detalhe": "Pode-se aproveitar crédito de IBS e CBS das compras, menos as de uso ou consumo pessoal (LC 214, art. 47). No Simples Nacional o crédito só vale para quem opta pelo regime regular.", "fonte": LC214},
        {"titulo": "Cadastro único e penalidades", "quem": "Empresas", "detalhe": "A LC 227 criou penalidades para o IBS e a CBS: multa de ofício de 75% (100% em sonegação, fraude ou conluio e 150% na reincidência) e multas por obrigação acessória, como 10 UPF por falta de inscrição no cadastro e 20 UPF por período de atraso na entrega de declaração.", "fonte": LC227},
        {"titulo": "Imposto Seletivo", "quem": "Fabricantes, importadores, produtores extrativistas e outros", "detalhe": "Recolher o Imposto Seletivo sobre bens prejudiciais à saúde ou ao meio ambiente a partir de 2/2/2027 (MP 1.399/2026).", "fonte": MP1399},
        {"titulo": "Cashback", "quem": "Famílias", "detalhe": "Quem está no CadÚnico, com renda de até meio salário-mínimo por pessoa, recebe devolução de parte da CBS e do IBS (LC 214, arts. 112 a 124).", "fonte": LC214},
        {"titulo": "Imposto de renda: dividendos e alta renda", "quem": "Pessoas físicas", "detalhe": "Retenção de 10% na fonte sobre lucros e dividendos acima de R$ 50 mil por mês pagos por uma mesma empresa (desde janeiro de 2026) e imposto mínimo para renda acima de R$ 600 mil por ano (Lei 15.270/2025).", "fonte": L15270},
    ],
    "pendencias": [
        {"titulo": "Split payment", "texto": "A LC 214 manda implantar o pagamento dividido (o tributo é separado do valor pago no momento da compra), com orçamento a ser aprovado pela Receita e pelo Comitê Gestor (art. 35). A data de início não consta do cronograma de documentos fiscais da Receita e as notícias divergem; não afirmamos uma data. Confira o ato oficial.", "fonte": LC214},
        {"titulo": "CBS de 2028 em diante e IBS", "texto": "A alíquota da CBS de 2028 a 2035 e a de referência do IBS (de 2029 a 2035) ainda serão fixadas por resolução do Senado (LC 214, art. 18).", "fonte": LC214},
        {"titulo": "Resolução do Senado da CBS de 2027", "texto": "Aprovada pelo Plenário do Senado em 9/12/2026 e enviada à promulgação. Antes, o TCU tinha calculado 11,3%.", "fonte": SEN_CAE},
        {"titulo": "Imposto Seletivo", "texto": "As alíquotas de 2027 estão numa medida provisória, que o Congresso ainda precisa votar. O governo diz que mandará, até maio de 2027, um projeto de lei com as alíquotas de 2028 em diante, e uma proposta de emenda constitucional para manter o IPI no início de 2027.", "fonte": CAM_MP},
        {"titulo": "Arrecadação da CBS e do IBS", "texto": "Ainda não há arrecadação de CBS nem de IBS publicada por fonte oficial; o monitor do BRASIL+ acompanha as publicações da Receita e do Comitê Gestor (Indicadores › Reforma tributária do consumo).", "fonte": "https://www.cgibs.gov.br/"},
    ],
    "tributos": [
        {"chave": "Imposto de Renda, pessoa física", "destino": "Continua. A Lei 15.270/2025 zera o imposto até R$ 5 mil por mês (redução parcial até R$ 7.350) e cria imposto mínimo e retenção sobre dividendos.", "quando": "desde 2026", "fonte": L15270},
        {"chave": "INSS do empregado", "destino": "Não é substituído pela CBS nem pelo IBS.", "quando": "", "fonte": EC132},
        {"chave": "INSS da empresa", "destino": "Não é substituído pela CBS nem pelo IBS.", "quando": "", "fonte": EC132},
        {"chave": "Imposto de Renda, empresas", "destino": "Não é substituído pela CBS nem pelo IBS.", "quando": "", "fonte": EC132},
        {"chave": "CSLL", "destino": "Não é substituído pela CBS nem pelo IBS.", "quando": "", "fonte": EC132},
        {"chave": "PIS e Cofins", "destino": "Extintos e substituídos pela CBS.", "quando": "2027", "fonte": EC132},
        {"chave": "IPI", "destino": "Alíquota zero para quase todos os produtos; parte vira Imposto Seletivo.", "quando": "2027", "fonte": RF_ENTENDA},
        {"chave": "Simples Nacional", "destino": "Continua; pode optar por apurar IBS e CBS pelo regime regular.", "quando": "", "fonte": LC214},
        {"chave": "IOF", "destino": "O IOF-seguros é substituído pela CBS; os demais IOF não mudam.", "quando": "2027", "fonte": IFI},
        {"chave": "ITR", "destino": "Não é substituído pela CBS nem pelo IBS.", "quando": "", "fonte": EC132},
        {"chave": "ICMS", "destino": "Cai para 90%, 80%, 70% e 60% e é extinto, substituído pelo IBS.", "quando": "2029 a 2033", "fonte": EC132},
        {"chave": "IPVA", "destino": "Não é substituído pela CBS nem pelo IBS.", "quando": "", "fonte": EC132},
        {"chave": "ITCMD", "destino": "Continua, com normas gerais novas: alíquota máxima fixada pelo Senado e alíquotas progressivas.", "quando": "2026", "fonte": LC227},
        {"chave": "ISS", "destino": "Reduz como o ICMS e é extinto, substituído pelo IBS.", "quando": "2029 a 2033", "fonte": EC132},
        {"chave": "IPTU", "destino": "Não é substituído pela CBS nem pelo IBS.", "quando": "", "fonte": EC132},
        {"chave": "ITBI", "destino": "Não é substituído pela CBS nem pelo IBS.", "quando": "", "fonte": EC132},
    ],
    "novos": [
        {"nome": "CBS (Contribuição sobre Bens e Serviços)", "quem": "União", "aliquota": "0,9% em 2026 (teste); referência de 10,5% em 2027 (efetiva 10,4%)", "fonte": SEN_CBS},
        {"nome": "IBS (Imposto sobre Bens e Serviços)", "quem": "Estados, DF e municípios", "aliquota": "0,1% em 2026 a 2028; entra de 2029 a 2033 (referência a fixar pelo Senado)", "fonte": EC132},
        {"nome": "Imposto Seletivo (IS)", "quem": "União", "aliquota": "por produto, de 0,5% a 66,7% em 2027 (tabela na aba Alíquotas)", "fonte": MP1399},
    ],
}


def valida(d):
    """Todo item de lista precisa de fonte https (ou destino explícito 'fora da reforma')."""
    faltam = []

    def olha(x, caminho):
        if isinstance(x, dict):
            if "fonte" in x and x["fonte"] and not str(x["fonte"]).startswith("https://"):
                faltam.append(caminho)
            for k, v in x.items():
                olha(v, f"{caminho}.{k}")
        elif isinstance(x, list):
            for i, v in enumerate(x):
                olha(v, f"{caminho}[{i}]")

    olha(d, "")
    return faltam


if __name__ == "__main__":
    assert not valida(doc), valida(doc)
    open("app/dados/reforma_tributaria.json", "w", encoding="utf-8").write(json.dumps(doc, ensure_ascii=False, indent=1))
    print("gravado", len(json.dumps(doc, ensure_ascii=False)) // 1024, "KB")
