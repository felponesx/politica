# Auditoria dos dados (V2)

Gerado de `site-v2/dados/v2/conferencia.json` em 23/12/2026. A cópia auditada é de 31/10/2026 e tem 31.334 consultas guardadas. Para refazer: `python3 -m scripts.v2.auditar` e `python3 -m scripts.v2.documentos`.

## O que mudou de valor na V2 (15)

O original não foi alterado. Toda mudança de número ou de método está nesta lista e na tela Fontes e qualidade › Mudanças.

| Área | O quê | Antes | Agora | Motivo |
|---|---|---|---|---|
| Segurança | Tela de Segurança Pública sem dados | vazia | Sinesp de 2015 a novembro de 2026, presos do 2º semestre de 2025 e efetivo | A resposta guardada na cópia estava vazia. As três fontes foram lidas de novo. |
| Segurança | Crimes com zero no ano inteiro | 124 valores iguais a 0 | sem dado | Nenhum estado passa um ano inteiro sem nenhum registro de estupro, roubo de veículo ou desaparecido: o zero era o estado que ainda não informava aquele crime. |
| Ensino | IDEB, notas das faculdades e redes de ensino sem dados | vazios | IDEB até 2025, IGC de 2023 e Censo Escolar de 2024 | As respostas guardadas estavam vazias ou faltavam no pacote. O INEP foi lido de novo. |
| Justiça | Fila dos tribunais sem dados | vazia | 99 tribunais, até 2025 | A resposta guardada estava vazia. O arquivo do CNJ foi lido de novo. |
| Saúde | Lista de cidades cortada em Minas Gerais e São Paulo | 500 cidades em cada estado | 853 e 645 cidades | A rota da API aceita no máximo 500 linhas por pedido e a cópia não pediu o resto. As 498 cidades que faltavam entraram com leitos e vacinas; nelas, postos de saúde e Mais Médicos ficam sem dado, porque o servidor do Ministério não respondeu. |
| Social | Bolsa Família e BPC | setembro de 2026, 500 cidades em MG e SP | novembro de 2026, todas as cidades | Mês mais novo publicado. 31 cidades que estavam sem código (grafia diferente do IBGE) foram identificadas. |
| Gastos públicos | Gasto da União em 2015 e 2016 | R$ 0 | R$ 1,68 tri e R$ 1,89 tri | Até 2016 a coluna do relatório do Tesouro tem outro nome ("Até o Bimestre"), e a leitura antiga não a reconhecia. |
| Gastos públicos | Gasto por área do Rio de Janeiro em 2025 | faltava | recuperado do SICONFI | A consulta não estava na cópia. |
| Órgãos | Valor liquidado por órgão | R$ 0 em todos os órgãos | sem dado | A coluna não veio na coleta em nenhum dos 13 anos. O valor pago e o empenhado continuam certos. |
| Congresso | Votações nominais da Câmara | até 15/10/2026 | até 21/12/2026 (+60) | Período lido de novo. 139 votos são de deputados que tomaram posse depois da cópia e ainda não têm ficha. |
| Arrecadação | "Quanto volta" para cada estado | só o governo do estado (R$ 327 bilhões) | governo do estado e prefeituras (R$ 669 bilhões) | A tela dizia somar as prefeituras, mas a parte delas estava vazia em todos os estados. O valor de 2025 foi lido no Tesouro. O gráfico ano a ano continua só com o governo do estado. |
| Cota parlamentar | Ranking de gastos sem as passagens aéreas | somava só as notas de reembolso, até outubro | inclui as passagens emitidas pela Câmara, até 23/12/2026 | As passagens compradas pela própria Câmara (SIGEPA) fazem parte da cota e estavam fora da soma: cerca de 17% do total de 2026. |
| Economia | Séries do Banco Central paradas em outubro | dólar R$ 5,33 (2026-10) | dólar R$ 5,66 (2026-12) | Relidas 18 séries em 23/12/2026; pontos de 2025 em diante revisados pela fonte foram atualizados. Nada do histórico anterior mudou. |
| Privacidade | CPF de pessoa física em notas da cota e em nomes de microempreendedores | 453 notas e cerca de 3 mil nomes com o número inteiro | sem o número | O nome de quem recebeu continua, como na fonte. O nome empresarial do MEI às vezes traz o CPF do dono, e ele também foi retirado. O CPF não é necessário para a consulta e deixou de ser copiado. |
| Cota parlamentar | Sinal trocado no arquivo da Câmara | valor líquido negativo em cerca de 75% das notas de 2023 a 2026 | valor da nota com o sinal do documento | Os arquivos anuais que a Câmara publica em dezembro de 2026 trazem o valor líquido com o sinal invertido (menos nas passagens aéreas). O tamanho confere com documento menos glosa em 99,9% das notas. Devolução de bilhete continua negativa. |

## Problemas achados (16)

| Gravidade | Área | Problema | Casos | De | Regra | O que a V2 faz | Limite |
|---|---|---|---|---|---|---|---|
| Alta | Fontes | O painel publicado diz que nenhuma fonte foi coletada | 117 | 117 | todas com situação nunca_coletada | Trocado pela Central de Fontes da V2, que lê a data real de cada conjunto. | A cópia foi exportada de um banco sem a tabela de coletas. |
| Alta | Obras | Obras com valor fora do possível | 14 | 3000 | regra de app/obras_valor.py | Fora das somas; visível com “a conferir”. |  |
| Alta | Contratos | Contratos municipais com valor alto demais para o tamanho da cidade | 7 | 5234 | valor ≥ R$ 10.000 por morador (e ≥ R$ 5 mi). ou ≥ R$ 1 bi fora das cidades com mais de 1 milhão de moradores | Continua visível com “valor a conferir” e sai das somas e rankings da V2. | Pode ser erro de digitação no PNCP ou contrato regional/consórcio. |
| Alta | Gastos públicos | Série de gastos com ano zerado porque o dado não foi lido | 4 | – | liquidado = 0 num ano inteiro de um ente que publica despesa | União 2015 e 2016 relidas no SICONFI; os outros entes aparecem como “sem dado”, nunca zero. | O SICONFI usava outro nome de coluna até 2016 (“Até o Bimestre (d)”), que o coletor não reconhecia. |
| Alta | Gastos públicos | Gasto da União em 2022 inclui rolagem da dívida e não se compara com os outros anos | 1 | – | ano mais de 30% acima do anterior e do seguinte | A V2 mostra a série comparável (sem o refinanciamento da dívida) e avisa o que foi separado. | Só em 2022 o RREO da União trouxe as subfunções 843 e 844 (refinanciamento) dentro de Encargos Especiais. |
| Média | Obras | Obras com prazo vencido há mais de 5 anos e ainda abertas no cadastro | 158 | 3000 | fim previsto há mais de 5 anos e situação Cadastrada ou Em execução | Aparecem em Inconsistências; a situação publicada não é alterada. | Pode ser cadastro não atualizado, e não obra parada. |
| Média | Órgãos | Valor liquidado aparece como zero em todos os órgãos | 13 | – | liquidado = 0 em todos os órgãos do ano | A V2 mostra “a fonte não informa” na etapa Liquidação dos órgãos. | O arquivo anual do Portal da Transparência não traz a coluna. |
| Média | Contratos | Contratos iguais publicados mais de uma vez | 12 | 5234 | mesmo órgão (CNPJ), fornecedor (CNPJ), valor e objeto, com números de controle diferentes | Nas somas da V2, cada grupo conta uma vez. | Podem ser contratos diferentes de verdade (lotes ou parcelas iguais). |
| Média | Contratos | Contratos com data de assinatura no futuro | 1 | 5234 | data de assinatura depois de hoje | Marcados com “data a conferir”. |  |
| Média | Contratos | CNPJ do fornecedor inválido | 1 | 5234 | dígitos verificadores | Não entra nos cruzamentos. |  |
| Média | Geral | A cópia dos dados tem 53 dias | 1 | – | mais de 30 dias | Toda tela da V2 mostra a data de referência; séries do Banco Central e listas do Congresso foram relidas. |  |
| Média | Contadores | Impostômetro e gastômetro seguem contando por projeção depois da última leitura | 1 | – | leitura com mais de 24 horas | A V2 separa “última leitura” de “estimativa agora”. |  |
| Baixa | Geral | Consultas guardadas como “sem dados” | 1491 | 31334 | resposta 404 guardada na cópia | Mostradas como “não faz parte desta cópia”. Não são erro: a maior parte são combinações que não existem (ex.: 2º turno num estado decidido no 1º). |  |
| Baixa | Obras | Obras com fim previsto antes do início | 34 | 3000 | fim < início | Prazo não calculado. |  |
| Baixa | Contratos | Contratos sem valor informado | 8 | 5234 | valor vazio ou zero | Mostrado como “não informado”. |  |
| Baixa | Municípios | Municípios sem PIB | 1 | 5571 | PIB vazio | Fica “sem dado”. | Boa Esperança do Norte (MT) foi instalado em 2025; o PIB municipal mais novo é de 2023. |

## Pontos a conferir (238)

São pedidos de conferência feitos por regra automática, não acusações. Lista completa na tela `#/conferir`.

| Tipo | Casos | Regra | Pode ter explicação | Como é tratado |
|---|---|---|---|---|
| Contrato alto demais para a cidade | 7 | Contrato municipal de R$ 5 milhões ou mais que passa de R$ 10 mil por morador, ou de R$ 1 bilhão ou mais fora das cidades com mais de 1 milhão de moradores. | Pode ser erro de digitação na origem, valor de ata de registro de preços ou contrato de consórcio regional. | Fica visível com "a conferir" e sai das somas. |
| Obra com valor fora do possível | 14 | Valor de R$ 100 bilhões ou mais; ou de R$ 1 a 10 bilhões em obra pequena pelo nome (bloco, vestiário, delegacia). | Quase sempre é vírgula digitada errada no cadastro de origem. | Fica visível com "a conferir" e sai das somas. |
| Obra vencida e ainda aberta no cadastro | 158 | Prazo previsto vencido há mais de 5 anos e situação "Cadastrada" ou "Em execução". | Pode ser cadastro sem atualização, e não obra parada. | A situação publicada não é alterada. |
| Datas invertidas | 34 | Término previsto antes do início. | Erro de preenchimento na origem. | O prazo da obra não é calculado. |
| Contrato publicado mais de uma vez | 12 | Mesmo órgão (CNPJ), fornecedor (CNPJ), valor e objeto com números diferentes. | Podem ser lotes ou parcelas iguais de verdade. | Nas somas da V2 cada grupo conta uma vez. |
| Contrato assinado durante uma sanção | 1 | Data de assinatura dentro do período de uma sanção que impede contratar, e a abrangência registrada alcança o órgão contratante. Ligação pelo CNPJ. | A sanção pode ter sido suspensa pela Justiça, ter exceção legal ou o contrato pode vir de licitação anterior. | Leva à ficha da empresa, com a sanção e o contrato. |
| Um fornecedor com quase todo o valor | 12 | 80% ou mais do valor dos contratos do órgão que estão na base (mínimo de 10 contratos) com um fornecedor. | A base tem só parte dos contratos do órgão. Concentração é comum em combustível, vale-alimentação e transporte. | Só informa; não é sinal de irregularidade. |
| Empresa muito nova | 0 | Empresa aberta menos de 180 dias antes de assinar contrato de R$ 100 mil ou mais. | Pode ser empresa criada para o projeto (SPE), prática comum em obras. | Só informa. |

## Defeito que ainda está no original

Os arquivos anuais que a Câmara publica em dezembro de 2026 trazem `vlrLiquido` com o sinal trocado em cerca de 75% das notas. A V2 já trata isso (`valor_cota` em `scripts/v2/`).
O coletor do original (`app/collectors/camara.py`, perto da linha 146) ainda não trata: uma nova coleta da cota no original gravaria valores negativos. Corrigir antes de rodar `camara-despesas` de novo.
