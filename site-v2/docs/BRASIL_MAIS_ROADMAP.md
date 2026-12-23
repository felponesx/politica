# BRASIL+ — situação e próximos passos

Situação da V2 em 23/12/2026. "Testado" quer dizer: varredura das telas em computador e iPhone, uso simulado em computador, tablet, iPhone e Android, e testes automáticos da base.

## Implementado e testado

- **Visual e navegação:** menu em grupos, começo simples e aprofundamento por etapas, tema claro e escuro, sem rolagem lateral no celular.
- **Início:** números do país com data, impostos e gastos com a estimativa separada do que foi lido, mapa, Congresso, notícias e pontos a conferir.
- **Mapa:** país, estado e município, com 55 indicadores (21 por município), período, legenda e "sem dado" em cor própria.
- **Comparador:** estados, municípios, órgãos, empresas e relação entre dois indicadores, com valor por habitante e corrigido pela inflação.
- **Caminho do dinheiro:** orçamento, empenho, liquidação, pagamento e recebedor, sem somar etapas e mostrando onde a informação acaba; emendas Pix por parlamentar, cidade e indicação; prefeituras.
- **Investigação de empresas:** 66 mil empresas ligadas pelo CNPJ (contratos, cota, punições, multas, dívida, campanhas), linha do tempo e mapa de relações com a prova de cada ligação.
- **Pontos a conferir:** sete regras, com motivo, fonte, explicação possível e tratamento.
- **Governos:** presidentes desde 1995, governadores e prefeitos, com o que aconteceu no período e o aviso de que período não é causa.
- **Ficha do município:** dinheiro, indicadores, governo, cidades parecidas e exportação.
- **Perguntas em português:** respostas calculadas na base, com o que foi entendido, fonte, período, limite e "não sei" quando não há dado.
- **Central de fontes:** 50 fontes usadas, 10 que faltam, qualidade por conjunto e lista de tudo o que mudou de valor.
- **Exportação** em CSV, XLSX e JSON, com a aba de fonte e método.
- **Segurança e dados pessoais:** CPF fora da base, sem chaves no código.

## Depende de credencial ou de servidor

- **Pagamentos da União por empresa:** precisa da chave gratuita do Portal da Transparência. Sem ela o caminho do dinheiro federal para no órgão.
- **Trânsito ao vivo** (TomTom), **alertas do MapBiomas por território** e **pesquisa na internet** (Perplexity): só com as chaves, no servidor.
- **Aviso fora do site** (e-mail ou celular): precisa do servidor no ar.
- **Painel dos robôs e contas de usuário completas:** só com o servidor.

## Implementado em parte

- **Investigação de contratos:** a base guarda 5.234 contratos, uma parte do PNCP.
- **Obras:** 3 mil das 81 mil obras do ObrasGov estão na cópia; o servidor da fonte não respondeu na releitura.
- **Contas das prefeituras:** 5.518 de 5.571 cidades em 2025. Só o ano de 2025.
- **Quem recebeu:** aparece nas emendas Pix e nos contratos, não no gasto federal comum.
- **Acompanhar:** guarda a lista e mostra mudança quando a pessoa abre o site.
- **Postos de saúde e Mais Médicos:** faltam 498 cidades de Minas Gerais e São Paulo, porque o servidor do Ministério não respondeu.
- **Divisão do código:** os arquivos 01 a 14 ainda são grandes e guardam partes que só o servidor usa.

## Apenas preparado

- **Emprego formal por cidade (CAGED):** o coletor existe; o servidor da fonte é instável.
- **Diários oficiais municipais:** o conector existe; o serviço oscila.
- **Arrecadação de CBS e IBS:** o monitor confere os portais; nada foi publicado.

## Não implementado

- Relações entre pessoas (sócios, parentesco): não há base aberta com identificador, e nome parecido não prova nada.
- Processos por nome: a API pública do CNJ não traz as partes.
- Pesquisas de opinião: o TSE publica o registro, não o resultado em formato aberto.
- Agendamento da coleta da V2: por enquanto os programas são rodados à mão.

## Ordem sugerida

1. Corrigir no original o sinal da cota da Câmara e tirar os CPF da cópia.
2. Pedir a chave do Portal da Transparência e ligar os pagamentos por favorecido.
3. Ampliar contratos e obras para a base inteira, no servidor.
4. Trazer 2015 a 2024 das contas das prefeituras.
5. Ligar o crédito do BNDES e as parcerias com ONGs, pelo CNPJ.
6. Agendar a coleta e o aviso de mudança.
