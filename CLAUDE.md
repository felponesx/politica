# BRASIL+ — contexto para o Claude Code

## O que é
BRASIL+ ("Transparência em um só lugar"): plataforma independente de dados públicos brasileiros.
Este repositório é o **backend** (Python 3.12, FastAPI, SQLAlchemy 2, Alembic, PostgreSQL).
O site (frontend) é separado: visual predominantemente branco com pouco azul, e toda seleção
(estado, pessoa, contrato, votação, lei) abre em janela flutuante (popout) consumindo esta API.

O dono do projeto é o Felipe. Fale com ele em português do Brasil, de forma simples e direta.

## Estado atual (out/2026)
Feito e testado (`pytest -q` passa em SQLite e em Postgres 16):
- Coletores: Câmara, Senado (serviço novo `/dadosabertos/votacao`), IBGE, SICONFI, PNCP, Portal da Transparência
  (precisa de chave), ObrasGov, TSE (candidatos e resultados), Receita (arrecadação por UF), Tesouro (transferências),
  legislação (base de normas do Senado).
- Staging em `registros` → tabelas normalizadas (`app/normalizar.py`), ligações entre bases (`app/ligacoes.py`).
- Busca em português com unaccent + full-text + trigramas (migração 0002, só Postgres).
- Fluxo federativo por estado: arrecadado × redistribuído × retornado (`app/fluxo.py`).
- Lista completa de tarefas: `python -m scripts.coletar --help`. Log de cada coleta: tabela `coletas` / `GET /coletas`.

Validação contra as fontes reais (09/10/2026, robô do GitHub Actions — ver README, "Validação com dados reais"):
todas as fontes da carga inicial, TSE 2022/2024 e Banco Central funcionam; corrigidos com as respostas reais: cota da
Câmara (arquivo anual, `ideCadastro`), votos 404 de votação simbólica, Receita (Accept */*), CAPAG (cabeçalho),
SGS (página HTML de erro), CNPJ (reserva). Bloqueados fora do Brasil/para robôs: LexML e ALMG.
Não rodados: Portal da Transparência (chave), PGFN, Defesa Civil.

## Robô de coleta e site sem servidor (out/2026)
- `.github/workflows/coletar-dados.yml` + `scripts/coleta_ci.py`: coleta no GitHub Actions (Postgres de serviço, banco
  guardado no cache do Actions entre execuções), resumo em `/coletas` e cópia estática da API em `site/dados/`
  (`scripts/exportar_snapshot.py`). Rodar só algumas tarefas: Actions > Run workflow > campo "tarefas".
- `.github/workflows/diagnostico.yml` + `scripts/diagnostico_ci.py`: respostas brutas das fontes, para conferir antes
  de corrigir um coletor (o ambiente do Claude Code na nuvem pode não ter acesso às fontes).
- O site (`site/index.html`), sem servidor, lê `dados/manifest.json` e `dados/s<N>.json` (bloco "cópia estática").
  Coletas com parte das fontes falhando ficam com status `parcial` (`Contador.avisos`).

## Novidades da v0.2 (out/2026)
- O site completo está em `site/index.html`, servido em `/`. A ligação com a API fica no bloco
  "dados reais: servidor BRASIL+" do script (cada tela P.<nome> usa a API e volta para a demonstração sem dados).
- Fontes novas (ainda NÃO validadas contra as reais): IBGE municípios e indicadores sociais, SICONFI Anexo 02
  (despesa por função), Transparência gastos de todos os órgãos, PGFN dívida ativa, CAPAG, BrasilAPI (CNPJ/sócios),
  planilhas de desastres. Endpoints em `app/routers/v02.py`. Migração 0004.
- Agendador: `scripts/agendar.py` (APScheduler, trava, alertas em `app/alertas.py`).
- Produção: `docker-compose.prod.yml` + `DEPLOY.md` (Caddy HTTPS, API com usuário só leitura, backup diário).
- Proteções: `app/seguranca.py` (limite por IP, cabeçalhos, CSP no site). POST /coletas exige token de 24+ caracteres.

## Novidades da v0.3
- Coletores: `bcb.py` (SGS), `agenda.py` (eventos do dia), `congresso_extra.py` (tramitações, atuação, CEAPS),
  `tse_financas.py` (bens e contas de campanha), `lexml.py` (leis estaduais). Endpoints em `app/routers/v03.py`.
- Migrações 0005 (normas estaduais) e 0006 (candidato_financas).
- Site: aba Constituição e Leis; contadores, economia, agenda ao vivo, tramitação, atuação, comparação e exportação
  ligados à API (blocos "v0.3" no script do site).

## Novidades da v0.5 (out/2026)
- Site sem números de exemplo quando há servidor ou cópia dos dados: hemiciclo em que cada bola é uma pessoa (passar o
  mouse mostra quem é), mapa dos partidos com cadeiras reais, Eleições com mapa do país, zoom no estado e resultado por
  região, Dívidas com um quadro por tipo (pública, estados, cidades, famílias, empresas) e aba de recuperação judicial,
  resumo de cada artigo da Constituição (`CF_RESUMO`), topo só com o botão lua/sol (sem login e configurações).
  Código no bloco "v0.5" do script do site.
- Eleições 2026 (1º turno) no robô; `tse-resultados` grava o total do Presidente em `uf=BR`; `/eleicoes/{ano}/estados`.
- `receita-recuperacao-judicial` (`app/collectors/cnpj_base.py`) e `/recuperacao-judicial`.

## Novidades da v0.6 (out/2026)
- Segurança pública: `app/collectors/seguranca.py` (Sisdepen semestral, Anuário FBSP T01, Sinesp VDE mensal desde 2015,
  Raio-X das forças/efetivo) e `GET /seguranca` (por estado, Brasil, últimos 12 meses, histórico por ano). Site: aba
  Segurança Pública (primeiro "por dia"), quadro no Início e seção na ficha do estado. Procurados (BNMP/CNJ) bloqueado
  fora do Brasil.
- Sem chave: `transparencia-orcamento` (arquivo anual do Portal, orçamento por órgão → aba Órgãos), `noticias-politica`
  (RSS; robô a cada 6 h), `bcb-scr-estados` (SCR.data: dívida e inadimplência por UF → mapa das famílias em Dívidas).
- Fotos e logos: `scripts/midia_site.py` gera `site/midia/` (fotos oficiais Câmara/Senado/TSE, retratos da Wikipédia de
  ministros e tribunais, logos de partidos e brasões das polícias da Wikimedia Commons). O site publicado não carrega
  imagens de fora: o bloco "fotos oficiais e logos" do script troca as iniciais e as cores pelas imagens de `midia/`.
- Eleições 2018 e 2020 no robô; Dívidas numa tela só (seletor + mapa + zoom); Obras com abas por situação e barra de
  etapas/prazo; hemiciclo com bolas que se mexem e ministros/tribunais com uma bola por pessoa.

## Novidades da v0.7 (out/2026)
- Segurança: um seletor único (mortes e crimes / prisões / polícia) comanda os números do país, o mapa, o ranking e o gráfico
  mensal; a ficha do estado não mostra dados do país e arredonda os valores. O Início tem só os quadros (sem mapa do país).
  Batalhões: `scripts/midia_site.py` acha as unidades na Wikipédia (`descobrir_unidades`) e grava em `logos.json` (`unidades`);
  o site junta com a lista fixa `UNIDADES`. Efetivo só quando a Wikipédia informa; data do último concurso não existe em base aberta.
- Eleições: candidatos clicáveis (`#/candidato/<sq>`, `P.candidato`, API `/eleicoes/candidato/{sq}`); governadores e senadores
  ganham a tabela de mais votados por estado. O snapshot guarda o perfil de presidente, governador e senador (`_candidato`) e não
  duplica mais a resposta sem `turno` (a ficha do estado pede `turno=1`).
- Órgãos: todos os anos desde 2014 e botões por tipo de órgão. Notícias: 5 assuntos, escolha do veículo com logo
  (`logos.json` → `veiculos`), mais veículos em `app/collectors/noticias.py` (feeds por tema, charset ISO-8859-1 e HTML escapado tratados).
- Desde 1985: `bcb-series` (SGS) desde 1985 com seletor de período em Indicadores; proposições PEC/PLP/MPV/PDL/PDC/PLN desde 1985
  (`HISTORICO` em `scripts/coleta_ci.py`). Eleições: o TSE só publica dados abertos a partir de 1994 (1989 e antes não existem em base aberta).
- Impostômetro: federal (Receita) + estaduais e municipais (`siconfi-tributos`, RREO Anexo 03 de cada estado e prefeitura, 12 meses); prefeituras sem relatório estimadas pela média por habitante da UF.
- Imagens: retratos até 200 px de altura (WebP; a foto maior aparece com 92 px no celular; era 360 px até 10/11/2026) e logos até 160 px (o maior aparece com 61 px); nunca amplia. Reduzir uma cópia pronta: `python -m scripts.reduzir_fotos site/midia` e `python -m scripts.logos_arquivo site/midia/logos.json`.

## Notícias rápidas (out/2026)
- `.github/workflows/noticias.yml` + `scripts/noticias_rapido.py`: a cada 15 min lê os feeds (`buscar_feeds` em `app/collectors/noticias.py`),
  sem banco, e grava `site/dados/noticias.json` (formato de `GET /noticias`; só faz commit quando chega matéria nova; 10 dias, até 1.200).
  O site usa esse arquivo no lugar da cópia completa (`snapNoticias` em `snapLer`). Cada matéria ganha `casos`: escândalos citados no
  título/resumo (`app/escandalos.py` → `casos_da_materia`, palavra inteira; o caso de nome mais longo vence); a aba Notícias mostra a
  etiqueta do caso (leva a `#/escandalo/<slug>`) e a página do caso lista essas matérias na hora.
- O robô pesado (`coletar-dados.yml`) não tem mais agendamento: só roda pelo botão ou ao mudar o próprio arquivo. `exportar_snapshot.py`
  preserva `noticias.json` ao refazer a pasta (`ARQUIVOS_DE_OUTROS_ROBOS`). Atenção: o GitHub só dispara `schedule` pelo branch padrão.

## Carga completa mais curta (out/2026)
- `scripts/coleta_ci.py` (`VALIDADE`, `ja_coletada`): na carga completa (campo "tarefas" vazio), `siconfi-tributos` das cidades só roda de novo
  depois de 30 dias e `siconfi-despesas-funcao` de anos já fechados depois de 365 (o último ano fechado, 30); a conferência usa a tabela
  `coletas` do banco restaurado (status ok/parcial, mesmos parâmetros). Tarefas pedidas à mão sempre rodam. O passo "Fotos e logos" só refaz
  com o `indice.json` de `site/midia` mais velho que 7 dias (`midia-atrasada`, `MIDIA_DIAS`); pedindo `midia` nas tarefas, sempre refaz.
- Pelos horários do Actions (13/10): cidades do SICONFI 77 min, gerar a cópia do site de 22 min a 1h40 (ainda sem explicação) e fotos/logos 1 a 2 h.

## Contadores ao vivo e agente de revisão (out/2026)
- `app/collectors/contadores_externos.py` + `scripts/contadores_rapido.py` (no mesmo robô de 15 min, `noticias.yml`): leem os números do
  Impostômetro (ACSP) e do Gasto Brasil (CACB/ACSP) em gastobrasil.com.br (`/api/impostometro/brasil|uniao`, `/api/trpc/counters.spending`;
  a API do impostometro.com.br exige token e NÃO é usada — nunca guardar nem usar tokens que apareçam em respostas de terceiros) e gravam
  `site/dados/contadores_externos.json` já no formato de `/contadores` (total na hora publicada + ritmo por segundo em `ao_vivo`). `conferir` barra
  leitura com hora velha, União maior que o Brasil ou esferas que não somam o total. Com leitura de menos de 12 h ela vale sobre a conta
  própria e os marcos: no site (`snapContadores`; o medidor soma `ao_vivo.taxa` desde a leitura) e na API (`_externos` em `v03.py`; variável
  `CONTADORES_EXTERNOS` troca o arquivo, usada nos testes). Divisão do impostômetro: federal × estados+municípios (a do Impostômetro).
- `scripts/revisar_dados.py` + `.github/workflows/revisao.yml` (diário 09:23 UTC; aos domingos e com "urls" confere os links dos escândalos): agente de
  revisão determinístico sobre `site/dados` — frescor, somas que precisam fechar (população, arrecadação, presos, cadeiras, órgãos, dívida), contadores
  contra a fonte ao vivo e os marcos da imprensa, IBGE ao vivo, escândalos sem fonte, notícias quebradas. Grava `site/dados/revisao.json`, resumo na
  página da execução e falha com "erro". Não corrige nem prova que um número está certo. `exportar_snapshot` preserva `revisao.json`.
- `marcar_em_exercicio` (`base.py`): as listas atuais da Câmara (mín. 400) e do Senado (mín. 70) tiram `em_exercicio` de quem saiu; o revisor achou 526 deputados
  e 86 senadores "em exercício". Quem só aparece em votações entra como em exercício até a próxima coleta semanal de deputados.

## Fotos de candidatos e de envolvidos nos escândalos (out/2026)
- Prefeitos eleitos de 2024 (`fotos_prefeitos`/`fotos_prefeitos_de` em `scripts/midia_site.py`, chave `tse:<sq>`): cada foto vem do zip do TSE do estado
  (`foto_cand2024_UF_div.zip`, até 2 GB) por pedido Range, só os bytes dela (`_foto_do_zip` + `entradas_zip` de `bcb_scr.py`), a 200 px (WebP ~4 KB) para caber nos
  256 MB do Artifact (o site estava com ~204 MB antes dos prefeitos; o revisor avisa acima de 235 MB). Antes só entravam presidente, governador, senador e eleitos
  de 2022/2026. `python -m scripts.fotos_extra [site/midia] [site/dados]` acrescenta o que falta (prefeitos da lista da cópia dos dados + retratos oficiais) sem
  refazer o passo de horas e sem apagar nada.
- Envolvidos nos escândalos (`foto_camara`, `escolher_deputado` em `scripts/fotos_escandalos.py`): quem foi deputado federal ganha o retrato oficial da Câmara
  (`/deputados?nome=…&idLegislatura=45..57`, que lista também quem já saiu). Vale só com nome igual ao da pessoa (ou ao apelido entre parênteses), partido
  (siglas da mesma linhagem) e estado do cargo da época, e uma única pessoa depois dos filtros; na dúvida, sem foto. Vem antes da Wikipédia (que segue as
  regras de sempre). Quem não foi parlamentar (empresários, servidores, assessores) continua só pela Wikipédia; fotos enviadas à mão seriam o caminho.
- `revisar_dados` (grupo `midia`): tamanho do site e cobertura de fotos (prefeitos ≥ 90%, governadores, presidente, Congresso, escândalos).

## PC local e mudanças pelo celular (out/2026)
- Uso privado no PC do Felipe: `docker-compose.local.yml` (+ `.env.local`, ver `.env.local.example`): banco, agendador, API+site em `127.0.0.1:8000` e backup; o celular acessa
  pelo Tailscale (`tailscale serve --bg 8000`), nada exposto na internet. Guia em `docs/PC_LOCAL.md`. Repositório volta a ser privado; os robôs do GitHub deixam de ser necessários.
- `scripts/atualizar_local.py` (roda no PC, fora do Docker): confere o ramo principal a cada 5 min; se houver versão nova: `git merge --ff-only`, `docker compose build`, `pytest`
  dentro do Docker e só então `up -d --build`; se os testes reprovarem ou `/pronto` não responder, `git reset --hard` para o último bom (`.atualizador/ultimo_bom`), alerta
  (Telegram) e não repete a versão rejeitada (`.atualizador/rejeitado`). Recusa-se a mexer se houver arquivo alterado à mão. `.github/workflows/testes.yml` roda `pytest`
  em pull requests (aprovação pelo celular só com verde). Falta: passar ao `agendar.py` o que hoje só o robô do GitHub faz (eleições, segurança, notícias a cada 15 min, impostômetro,
  histórico, fotos) e adaptar `revisar_dados` ao banco local.

## Coletor do celular (nov/2026)
- Coletor separado (repositório próprio, roda no Termux/Android): guarda o bruto de cada fonte sem alterar, confere o dado novo (regras locais + Gemini), corrige só o **formato**
  numa cópia separada (lista fechada de regras: espaços sobrando, acento quebrado, `&amp;`, vírgula decimal, data dd/mm/aaaa; nunca muda valor), retém o suspeito e publica no
  GitHub `dados/<fonte>/atual.<ext>` + `meta.json` só o que foi liberado (ou aprovado pelo Felipe). O último dado bom continua publicado enquanto o novo está retido.
- `coletor-ingestao` (`app/collectors/coletor_externo.py`; `COLETOR_DADOS` = clone desse repositório de dados; o agendador roda a cada 10 min quando a variável existe): lê o
  `meta.json`, confere o hash do arquivo, ignora o que não foi liberado e o que já foi ingerido (mesmo hash) e grava em `registros` com a MESMA função do coletor próprio
  (`bcb.gravar_pontos`), então o formato no banco é um só. Cada fonte nova precisa do seu adaptador em `ADAPTADORES`; fonte sem adaptador é ignorada. Piloto: `bcb`
  (série do SGS pelo código no endereço da fonte).
- Falhas de validação (hash que não confere, `meta.json` quebrado) ficam em `coletas` (fonte `coletor`, tarefa `ingestao`, parâmetro `bot`) e aparecem na tela de situação das
  fontes. Quando uma série passar a vir do celular, tire-a de `bcb-series` (`nomes=`) para não coletar duas vezes (o upsert pela mesma chave já evita linha duplicada).
- Adaptador genérico `linhas`: a fonte declara no vínculo `adaptador = "linhas"` e um `mapa` (`tipo`, `chave`, `valor`, `titulo`, `uf`, `data`, `dados`). Assim uma fonte nova entra sem código novo. Adaptador declarado e inexistente é erro, nunca ignorado.
- Inventário: `python -m scripts.inventario_vinculos` gera `docs/VINCULOS.md` (uma linha por tarefa, com onde grava e em que etapa está o caminho pelo celular).
- Testes: `tests/test_coletor_externo.py` (16). Ao rodar testes de arquivos diferentes em sequência, apague `teste.db`: um banco sujo derruba `test_formatos_reais`.

## Correções de dado (29/10/2026)
- Obras: o ObrasGov tem valores digitados a mais (dragagem de porto com R$ 403 bi, bloco de hospital com R$ 81 bi). `app/obras_valor.py` (`valor_suspeito`: ≥ R$ 100 bi sempre; Defesa fica; ≥ R$ 10 bi suspeito;
  de R$ 1 a 10 bi só com nome de obra pequena — bloco, vestiário, delegacia, campus... — ou "estradas ... município") marca `valor_suspeito` em `/obras` e `/obras/{id}` (com `aviso_valor`), tira o valor das somas
  e dos percentuais em `/obras-gestao` (`resumir` devolve `valor_suspeito`; `mais_atrasadas` traz `valor_suspeito` e valor nulo) e `/obras-resumo` (`valor_suspeito_excluido`), e `lista_compacta` ganhou a coluna `suspeito`
  (valor 0). O número declarado continua visível no detalhe; as telas mostram "a conferir". Não corrige o valor.
- Situação das fontes: `app/collectors/registro.py` (`registro_das_tarefas`) acha o par (fonte, tarefa) que cada coletor grava em `coletas` lendo o código (AST) — antes a tela comparava o nome da linha de comando com a tarefa
  gravada e mostrava 60 de 60 "nunca coletada". `tests/test_status_fontes.py` garante que toda tarefa do registro tem par.
- Totais federais diferentes: notas nas telas Gastos › União (SICONFI, liquidado até o bimestre), Órgãos (Portal da Transparência, pago até hoje) e no Gastômetro (Gasto Brasil, União+estados+municípios): fontes, critério e corte próprios.
- `revisar_dados` confere obras sem marcação e o painel de fontes zerado.

## Saúde (30/10/2026)
- Menu Saúde (`P.saude`, `#/saude` e `#/saude/<UF>`; `saudeBrasil`, `saudeUF` no site): mapa, ranking e lista por estado com seletor (UBS por 100 mil hab., Mais Médicos por 100 mil, % das vagas ocupadas, gasto do estado em saúde por habitante,
  saúde no gasto do estado) e, por estado, os maiores municípios. API `GET /saude/painel` e `GET /saude/municipios?uf=` (`app/saude.py`, `app/routers/saude.py`; `/saude` continua sendo a checagem de saúde do sistema).
- Coletores `saude-ubs` e `saude-mais-medicos` (`app/collectors/saude.py`; robô: `EXTRAS`, validade 25 e 7 dias; agendador: mensal e semanal). API do Ministério: `limit` até 1.000, `offset` = posição da linha. Guarda contra leitura cortada
  (mín. 40 mil UBS e 5 mil municípios). Gasto = despesa liquidada na função Saúde (RREO Anexo 02, `despesa_funcao`) do último ano com o 6º bimestre em ≥ 20 estados (2025: estados R$ 198,8 bi, União R$ 217,1 bi).
- Segunda etapa: `saude-datasus` (`app/collectors/datasus.py`, TabNet do DATASUS por POST com `formato=prn`): leitos de internação e UTI (existentes e SUS), médicos (CBO) e mortalidade infantil por estado
  (óbitos SIM ÷ nascidos SINASC; série oficial até `ano_final - 2`, o resto fica em `tmi_preliminar`). O painel traz `leitos_por_mil`, `leitos_sus_por_mil`, `pct_leitos_sus`, `uti_por_100mil` (só UTI, sem unidades
  intermediárias), `medicos_por_mil`, `tmi` e `tmi_serie`; o site tem o seletor com grupos, o gráfico do Brasil e, no estado, a linha do estado contra o Brasil. Robô: `EXTRAS`, validade 20 dias; agendador: mensal.
- Terceira etapa (30/10/2026, mesma tarefa `saude-datasus`, novos blocos `causas_morte_uf`, `internacoes_uf`, `dengue_uf`): óbitos por capítulo da CID-10 (`sim/cnv/obt10uf.def`, último ano fechado = `ano_final - 2`, 2024: 1,53 mi no país),
  internações do SUS por residência (`sih/cnv/nruf.def`, 12 arquivos mensais do último ano completo, 2025: 14,5 mi, R$ 25,8 bi) e casos prováveis de dengue (`sinannet/cnv/denguebbr.def`, linha UF de residência × coluna ano de notificação; 2024: 6,57 mi; ano corrente em `parcial`).
  Painel traz `mortes*`, `mortes_causas` (8 maiores), `internacoes*` e `dengue*`; site: seletor com 3 grupos novos + quadros "De que morrem", internações e gráfico da dengue. Taxas de morte são brutas (sem ajuste por idade) e o site avisa.
- Fora por enquanto (motivos em `docs/FONTES.md`): mínimo constitucional em saúde (Anexo 12 do SICONFI não responde), vacinação (tabela do TabNet não abriu), leitos por município (dá para pedir `Linha=Município` ao TabNet).

## Missão nesta sessão (em ordem)
1. **Subir o ambiente:** Postgres via `docker compose up -d` (se não houver Docker, usar SQLite no `.env`
   e avisar que a busca avançada fica limitada). Criar `.venv`, instalar `requirements.txt`, copiar `.env.example`.
2. **Rodar cada coletor contra a API real**, com períodos curtos primeiro (ex.: 1 mês, 1 UF). Para cada fonte:
   conferir `GET /coletas` e amostras no banco. Se um campo vier vazio ou errado, inspecionar a resposta bruta,
   corrigir o coletor e **adicionar a resposta real (resumida) como fixture em `tests/test_formatos_reais.py`**.
   Prioridade: Receita e Tesouro `por_estado_municipio` (alimentam o fluxo federativo), depois TSE (comece com
   `uf=SP`), depois o resto.
3. **Subir a API** (`uvicorn app.main:app --reload`) e conferir os popouts principais em `/docs`:
   `/parlamentares/{id}`, `/parlamentares/{id}/ligacoes`, `/votacoes/{id}`, `/estados/{uf}/resumo`,
   `/estados/{uf}/fluxo`, `/fluxo-federativo`, `/legislacao/{id}`, `/proposicoes/{id}`, `/contratos/{id}`,
   `/fornecedores/{cnpj}`, `/eleicoes/{ano}/{uf}`, `/busca`.
4. Rodar as fontes da v0.2 (ibge-municipios, ibge-indicadores-sociais, siconfi-despesas-funcao, tesouro-capag,
   cnpj-fornecedores, transparencia-gastos-todos, pgfn-divida-ativa) e validar como no passo 2.
5. Deploy: seguir `DEPLOY.md`.

## Regras do projeto
- Padronização dos dados (`app/limpeza.py`): espaços sobrando, `&amp;` e acentos quebrados ("AquisiÃ§Ã£o") são corrigidos e as
  grafias da mesma sigla unificadas (PC do B/PCDOB → PCdoB, SD → SOLIDARIEDADE, PATRI → PATRIOTA; nomes antigos como PMDB e PFL
  ficam). Aplicada no `upsert` e na exportação da cópia; para uma cópia antiga: `python -m scripts.limpar_copia`.
  Valores negativos da fonte são reais (devolução do auxílio-moradia no CEAPS, dívida líquida negativa, IPCA com deflação).
- Mudou `app/models.py`? Gere migração: `alembic revision --autogenerate -m "..."` e revise o arquivo
  (o autogenerate não conhece os índices de busca da 0002 — nunca deixe ele apagá-los; dê nome às FKs).
- Coletores devem ser idempotentes (upsert) e registrar execução via `registrar_coleta`.
- APIs do governo mudam: leitura defensiva (`pegar`, `achar_lista`, `como_lista` em `app/utils.py`).
- Respeitar limites das fontes (Portal da Transparência ~90 req/min; Senado máx. 60 dias por consulta).
- Cruzamentos (fornecedores, candidaturas) sempre com o `AVISO` de que aparecer em duas bases não indica
  irregularidade. Em caso de homônimo, não ligar.
- Votação secreta no Senado: usar o placar oficial, nunca inferir voto individual.
- Fluxo federativo: sempre devolver a metodologia e as limitações junto dos números.
- Nunca commitar `.env` nem chaves.

## IA do BRASIL+ (out/2026)
- Sem tela própria nem item no menu: a caixa "IA do Brasil+" do menu lateral abre a janela da IA ao lado (`iaAbrir`, `#iaDock`;
  no celular, tela cheia) e a barra de pesquisa responde dentro dela (`iaNaBusca`, `#sIAbox`); botão "Perguntar à IA" nos perfis
  (`data-ia-abrir`). Links antigos `#/ia/<pergunta>` abrem a janela. Código no bloco "IA do BRASIL+" do script do site.
  No site publicado como Artifact usa o Claude pela capacidade `sample` (declarar `capabilities: {downloads: true, sample: {}}`
  ao publicar), com ferramentas que leem os dados do site: ranking_gastos, mais_votados, tempo_no_poder, perfil_parlamentar,
  noticias, politicos_em_alta, resultado_eleicao, resumo_estado, buscar. Sem o Claude, o "modo simples" (`iaLocal`) responde
  gastos, mais votados, tempo no poder e notícias com as mesmas ferramentas.
- Pesquisa na internet: `POST /ia/web` (`app/ia_web.py`) chama o Perplexity (Agent API, preset `low`) com a chave
  `PERPLEXITY_API_KEY` só no servidor (sem chave: 503). Limite diário (`perplexity_limite_dia`), pergunta até 600 caracteres
  e mesma pergunta guardada 1 h. No site, a ferramenta `pesquisar_web` e o último recurso do modo simples só existem com o
  servidor BRASIL+ no ar (`iaWebOn`; nunca no Artifact/cópia estática). Respostas sempre com fontes e o aviso de que não são
  dados oficiais.
- Busca na internet crua: `POST /busca/web` (`app/busca_web.py`, Perplexity Search API `POST https://api.perplexity.ai/search`):
  até 5 consultas por chamada (cobrada como 1), `max_results` 1–20, país BR, filtros de domínio (só permitidos ou só bloqueados
  com "-"), recência e datas; achata e tira links repetidos; respeita `Retry-After` no 429; limite `perplexity_busca_limite_dia`
  e cache de 1 h. A IA com o Claude usa a ferramenta `buscar_na_web`; no terminal: `python -m scripts.busca_web "consulta"`.
  `search_context_size` não existe nessa rota (o tamanho dos trechos é `max_tokens`/`max_tokens_per_page`).
- Índice `/ia/indice` (`app/ia_indice.py`): ranking da cota parlamentar, até 40 mais votados por eleição e cargo e mandatos
  por pessoa desde 1994. O robô grava junto da cópia (`exportar_snapshot.py`); para uma cópia pronta: `python -m scripts.indice_ia`.
  Limitações: TSE 2002 marca todos os candidatos como eleitos (2002 só conta para presidente); faltam presidente 2006/2010;
  a pessoa é reconhecida pelo nome no mesmo estado (homônimos não são unidos).

## Escândalos (out/2026)
- Aba "Escândalos" (acima de Notícias; `P.escandalos`, `P.escandalo`): 12 casos curados em `app/dados/escandalos/<slug>.json`
  (Collor/PC Farias, Anões do Orçamento, Mensalão, Mensalão mineiro, Sanguessugas, Lava Jato, Zelotes, Covaxin, emendas/orçamento
  secreto, joias sauditas, fraude no INSS, Banco Master). API `/escandalos` e `/escandalos/{slug}` (`app/escandalos.py`).
- Regras: toda pessoa, valor e marco tem link de fonte (sem fonte é descartado ao carregar); situação jurídica só com os termos de
  `SITUACOES` e a data da fonte; aviso de presunção de inocência em todas as telas; "Valor citado" sempre com a frase da fonte;
  prisão por outro processo só aparece marcada "(outro processo)" (`liberdade_outro_processo`); situação de prisão em `liberdade` + `liberdade_data`/`liberdade_fonte`/`liberdade_detalhe` (preso, prisão domiciliar, foragido, em liberdade, morreu), etiqueta na árvore e na tabela (`escPrisao`); só entra quem tem investigação formal e situação conhecida e recente.
- Árvore do esquema (`escArvore`/`escLinhas`): papéis segundo a acusação em `app/dados/escandalos/papeis/<slug>.json` (nível 1 apontados
  como chefes, 2 operadores, 3 executores/beneficiários; `acima` só quando a fonte diz a quem respondia; citação + fonte). Nível 1 só
  com "líder/chefe/comandante" na fonte. Absolvidos, anulados e arquivados saem dos andares e vão para a faixa "A acusação apontou,
  mas a Justiça não confirmou". Borda pela situação na Justiça.
- Atualizar: editar o JSON do caso e rodar `python -m scripts.escandalos_copia` (o robô já exporta pelas FIXAS).

## Padrão visual (v0.9, out/2026)
- Paleta: azul #2F6FED (links, botões, seleção), azul-marinho #1D2939 (texto), fundo #F5F7FA, pastéis por região
  (`REGCOL`). Bloco CSS "v0.9" no fim do `<style>` do site.
- Cores (v1.1): pastéis de gráficos, barras e regiões mais vivos (claridade −8%, saturação +15%); fundos bem claros ficam. Impostômetro
  e gastômetro com a paleta viva (#2F6FED, #1BAF7A, #F5A524, #EB6834, #8B5CF6). Em volta do país, sombra suave em vez de
  traço (`svg.geo` com `drop-shadow`, variáveis `--sombra1`/`--sombra2`): escura no claro, brilho claro no escuro.
- Zoom no estado ("efeito Spiderman", `flyState`/`inlineZoomIn`/`inlineZoomOut`): no celular (`zLeve`) só o estado voa, sem desfoque,
  sem sombra e sem os outros estados, em 0,56 s; a ficha fica escondida (`.zleve`) e o `mount` roda depois do voo. No PC, o efeito completo.
- Gráficos (v1.2): `lineChart` desenha na largura real do quadro (`lineSVG`, `LC_REG` + ResizeObserver), letras fixas, margem do eixo
  pelo tamanho dos números e rótulos do eixo X só os que cabem; grade `.lc-grade` e eixos `.lc-eixo`. Laterais (`linhasGraf`/`rankLinhas`)
  com W=400 e no máximo 1,15× de largura. Conteúdo centralizado em telas largas (`.page` até 1500px; 1720px acima de 2200px).
- Voltar (`NAVH`, `navVoltar`, `[data-voltar]`): páginas de detalhe (fora do menu) ganham "‹ Voltar para …" que volta à tela anterior na
  mesma rolagem; sem histórico, vai para a seção pai. Árvore dos escândalos no PC: tronco à esquerda e barras por fileira (sem curvas).
- Mapas: cor sólida por estado, divisas brancas, 5 faixas com o mesmo número de estados (`faixasDe`, `corFaixa`,
  `legFaixas` com os limites escritos). Nada de degradê entre estados. Eleições (presidente): modos "Quem venceu",
  "% de um candidato" e "Diferença entre os 2 primeiros" (escala divergente com empate em cinza).
- Gráficos: os 3 maiores em cor viva e os 3 menores em pastel (`rankPos`, `rankCor`).
- Tabelas: um padrão só (`table()`): 10 primeiras linhas + "Ver todos", ordenação ao tocar no título da coluna,
  cabeçalho fixo nas listas longas, números à direita.
- Formatos (v1.0): número em destaque = `.kpis/.kpi` ou pares `.facts` (blocos iguais, mesma letra em todo o site);
  comparação = barras (`hbars`, efetivo, eleições) com cores de `rankCor`; lista de registros = `table()`. CSS no bloco "v1.0".
- Maiores × menores: `rankDuplo(vals,fmt,{alto,baixo,corAlto,corBaixo})` — dois gráficos (5 maiores e 5 menores, 3 primeiros
  fortes e 2 apagados). Violência: mapa vermelho (`SCALE_VERM`), maiores em vermelho e menores em verde. Dívidas: mapa azul (`SCALE`) e maiores em `LIN_AZUL`.
- Projetos: situação via `camara-proposicoes-situacao` (arquivo anual da Câmara `proposicoes-AAAA.json`, campo
  `ultimoStatus`); no site `sitProj`/`sitProjTag` traduzem para palavras simples ("Aguardando votação", "Virou lei"…).
- Gráficos em linha (maiores × menores): `linhasDuplo(serie,anos,vals,fmt,…)` — 5 linhas por gráfico, 3 primeiras vivas e
  grossas, 2 apagadas; sem 2 anos de dados cai para `rankDuplo` (barras; a antiga "linha ligando os estados" saiu). Segurança usa
  `segHist` (histórico anual do `/seguranca`); dívida e arrecadação usam `/historico-estados` (anos coletados pelo robô: receita,
  tesouro e siconfi-divida, 2015 em diante); famílias, `historico` do `/dividas/familias-estados` (SCR.data, último mês de cada ano:
  robô com `bcb-scr-estados ano=AAAA`); empresas, `por_uf_ano` do `/recuperacao-judicial/resumo` (acumuladas até cada ano).
- Impostômetro (`/contadores`): federal = soma das colunas do CSV da Receita (sem subtotais preenchidos desde 2000; 2025 = R$ 2,86 tri)
  no ritmo do ano; estados e prefeituras pelo RREO Anexo 03 em 12 meses; prefeitura sem relatório estimada pela média por habitante
  das cidades do mesmo estado e da mesma faixa de tamanho. Gastômetro divide o ano incompleto pelo tempo que os bimestres cobrem.
- Barras de porcentagem (01/11/2026, substitui os quadradinhos da v1.3): `.bar` é uma barra fina e contínua de 8 px com pontas arredondadas
  e trilho suave, até 160 px; a mesma em tabelas, listas e comparações (`hbars`, `pbars`). CSS no bloco "barra de porcentagem" do `<style>` do site.
- Animação e período (v1.4; linhas em 2,6 s e barras em 1,8 s, para dar tempo de ver crescer; v1.7: pizzas `donut` e anéis `ring` (`.pz`) giram como ponteiro por máscara `.an-pz`, legenda `.an-f` linha a linha): gráficos (`.lc`, `svg.lr-svg`, `.hb`, `.bar`) ficam parados (`.an-pre`) até entrarem na tela
  (IntersectionObserver `AN_IO`) e então se montam (`.an-go`: linhas `.an-l` desenhadas, área `.an-a` revelada, pontos `.an-p`,
  barras crescendo); "reduzir movimento" desliga. `lineChart` reconhece anos/meses nos rótulos (ou `o.datas`) e mostra botões
  10 anos / 5 anos / 1 ano / 6 meses / Tudo (`LC_PER`, `lcCorte`; `o.per` = corte inicial em meses, `o.periodo:false` esconde);
  `serieChart` corta pelo calendário. `linhasDuplo` ganha 10 anos / 5 anos / Tudo (`LD_REG`). Só aparecem os botões que cortam algo.

## Polícias (out/2026)
- Fichas curadas em `app/dados/policias/<chave>.json` (`pm-UF`, `pc-UF`, `pf`, `prf`, `spf`, `fn`, `u-UF-SIGLA`): resumo, criação, marcos
  da história (inclusive chacinas e casos com a situação judicial da fonte), patrono e homenageados oficiais ("Heróis da farda"),
  organização (batalhões/delegacias com cidade), sede e efetivo — tudo com fonte; sem fonte é descartado (`app/policias.py`).
  API `/policias` e `/policias/{slug}`; site `#/policias` e `#/policia/<slug>` (`P.policias`, `P.policia`); brasões e linhas do
  efetivo na Segurança viram links (`polMarca`, `data-polgo`; `POL_ALIAS` para siglas repetidas).
- Contingente: Raio-X do FBSP (o mesmo da aba). Mortes por intervenção, presos por mandado e policiais mortos: Sinesp/Anuário do
  estado inteiro (não separam por corporação). Só o Rio publica por batalhão: coletor `isp-rj-batalhoes` (`app/collectors/isp_rj.py`,
  ISP por área AISP desde 2003) + tabela AISP → batalhão `aisp-RJ.json`; sempre com o aviso de que é "na área", não "pelo" batalhão.
- Atualizar a cópia: `python -m scripts.policias_copia [site/dados] [csv_do_isp]` (o robô exporta pelas FIXAS).

## Empresas × dívida (out/2026)
- Coleta `receita-empresas-porte` (`app/collectors/empresas_porte.py`): lê a base mensal do CNPJ (Estabelecimentos, Simples, Empresas,
  Cnaes) e os 3 arquivos da PGFN do último trimestre; conta as empresas ATIVAS (matriz) por porte (MEI pelo Simples, ME, EPP e
  "Demais" = médias e grandes juntas, porque a Receita não separa) e quantas têm dívida ativa da União (devedor principal, qualquer
  valor), recuperação judicial e falência; guarda as 300 que mais devem e as 300 de maior capital. API `/dividas/empresas`.
- Site: Dívidas › Empresas › aba "Endividamento" (`telaEmpresasDiv`, `empCard`): números do país, pizza por porte, % endividadas por
  porte, tabela somando tudo e separada, as que mais devem e as grandes que menos devem, ranking completo ordenável. Logo e resumo da
  Wikipédia em `logos.json` → `empresas` (`logos_empresas` em `scripts/midia_site.py`: só verbete {{Info/Empresa}} cujo título tem só
  palavras da razão social); sem verbete, a atividade principal do CNPJ. Robô: tarefas `receita-empresas-porte; midia`.

## Leveza (v1.9, out/2026)
- Cópia dos dados: 256 arquivos `s<N>.json` e respostas acima de 150 KB num arquivo só delas (`dados/g/<hash>.json`, com o marcador
  `{"__arquivo": "g/…"}` no shard; `snapLer` segue o marcador). `exportar_snapshot.py` (`gravar_partes`) já grava assim; para uma
  cópia pronta: `python -m scripts.reorganizar_copia site/dados`.
- Mídia: `logos.json` é só o índice; cada grupo (partidos, polícias, estados, veículos, empresas) fica em `logos_<grupo>.json` e o
  site baixa só o que a tela mostra (`midiaGrupo`). Logos e fotos em WebP quando fica menor (`scripts/logos_arquivo.py`: `ler`/`gravar`/`webp`).
  Fotos em 64 blocos (~0,5 MB); para refazer os blocos de uma cópia pronta: `python -m scripts.midia_site --reblocar site/midia`.
- Animações: linhas reveladas por uma cortina (`anCortina`, só transform) em vez de desenhar cada linha e cada ponto; tabelas e
  listas de porcentagem animam as barras juntas, em cascata (grupo `.tw`/`.pb` em `AN_GRUPO`).
- Tabelas (`table()`): só as 10 linhas visíveis entram na página; o resto fica em `TW_REG` e entra ao tocar em "Ver todos" (em pedaços
  de 400, `twCompleta`) ou ao ordenar. Clique na linha (`tr[data-href]`) é um ouvinte só para a página toda (`rowLinks` não faz mais nada).
- Porcentagens: `pbars(items)` — barra de bloquinhos (a mesma das tabelas) com o valor ao lado; usada nas Empresas (dívida por porte),
  eleições por partido, CAPAG por estado e demais listas em %. `hbars` fica para comparar valores (R$, quantidades, % acima de 100).
- Troca de aba nas Dívidas: `trocaSuave(el, html)` — o conteúdo antigo fica por cima e some enquanto o novo aparece (no mapa as cores
  passam de um tipo para o outro); `surgeSuave` para o detalhe. CSS no bloco "troca suave" (`.xf`, `.xf-velho`, `.xf-mapa`).
- Robô: `receita-empresas-porte` tem limite de 215 min em `LIMITES` (`scripts/coleta_ci.py`); com o limite padrão (45 min) a coleta parava no meio.

## Empresas e Contratos (out/2026)
- Abas (`ABAS_EMP`): Empresas (resumo de tudo: empresas do país, "como as empresas ganham e gastam", dívidas, contratos, maiores) · Dívidas
  (tudo o que era Dívidas › Empresas; `#/dividas/empresas` redireciona) · Maiores empresas (capital social, declarado e não conferido) ·
  Contratos públicos (pizzas de valor por esfera e de tamanho dos contratos, busca de CNPJ, lista de contratos, cruzamento fornecedores × cota).
- `ibge-empresas-economia` (`app/collectors/ibge_empresas.py`, API de agregados do IBGE, ano 2024): totais do país por setor (PIA-Empresa 10451,
  construção 10463, PAC 10645, PAS 10758: empresas, pessoal, receita, valor adicionado, gastos com pessoal). `GET /economia-empresas` deriva
  faturamento médio, gasto médio (compras + pessoal), margem = (valor adicionado − pessoal) ÷ receita (margem operacional bruta, NÃO lucro líquido),
  custo por pessoa e a repartição de cada R$ 100. Não existe faturamento por empresa em base aberta (só estes totais). `GET /resumo-contratos`:
  total, média, mediana, por esfera e por faixa de valor. As rotas não podem ficar sob `/empresas/…` nem `/contratos/…` (já têm `{documento}`/`{cid}`).
- Obras: o ObrasGov devolve `last: true` em toda página; `coletar_obras` só para em página curta (até 40 páginas por estado, estados em paralelo).

## Perfis de quem não é do Legislativo (out/2026)
- `#/indicado/<nome-sem-acento>` (`P.indicado`, janela flutuante): ministros de Estado, STF, STJ, TSE, TCU, STM e Banco Central, a partir das listas
  `NO_CARGO` e `MINISTROS` do site. Mostra quem é (resumo da Wikipédia em `site/midia/perfis.json`), como chegou ao cargo (quem indicou e o ano,
  quando a lista traz), desde quando e até quando (STF/STJ/TCU/STM: 75 anos, calculado pela data de nascimento do Wikidata; TSE: 2 anos; ministro de
  Estado: confiança do Presidente; BC: o mandato da lista). Não há base aberta de presença para ministros e juízes (o perfil diz isso).
  `scripts/perfis_indicados.py` (lê `app/dados/indicados_nomes.json`; roda no passo `midia` do robô) — ao mudar as listas no site, atualize esse JSON.
- Presidente, governadores e prefeitos (TSE) abrem o perfil de candidato (`#/candidato/<sq>`).
- Parlamentares: `GET /parlamentares/{id}/atuacao` ganhou `luta` (assuntos dos projetos de autoria, por palavras-chave) e `presenca`
  (votou em X das Y votações nominais dos últimos 12 meses); o Resumo mostra "O que defende" e "Presença nas votações".


## Saneamento e condições de vida no estado (out/2026)
- `ibge-saneamento` (`app/collectors/saneamento.py`): água (tabela 6803), esgoto (6805) e lixo (6892) do Censo 2022 por UF, luz da PNAD (9740) e
  população (9514); pessoas = % × população (estimativa). API `GET /saneamento`. A ficha do estado (Início) tem a seção "Saneamento, segurança
  e riscos" (`sanHtml`): % e número de pessoas com e sem cada serviço, segurança em 12 meses (total, por 100 mil, % da população) e desastres
  da Defesa Civil (`/riscos`) quando a planilha foi carregada. Alagamento por estado não existe em base aberta própria.

## Andamento das obras no perfil de quem governa (out/2026)
- `GET /obras-gestao?escopo=pais|uf|municipios&uf=` (`app/obras_gestao.py`): das obras com dinheiro federal do ObrasGov, % concluído (em número e em valor),
  o que falta, em andamento/paradas/não começaram, atraso (prazo previsto vencido em obra não concluída: quantidade, média e maior atraso, valor), próximo
  término e as obras atrasadas de maior valor. Presidente = país; governador = obras de executor estadual da UF; prefeito = executor "Prefeitura/Município de X"
  (chave = nome sem acento em maiúsculas). O robô exporta `pais`, `uf` e `municipios` por estado.
- Site: perfil do eleito (`#/candidato/<sq>`, só presidente/governador eleitos desde 2022 e prefeito desde 2024): quadro "Andamento das obras" no Resumo e aba
  "Obras e projetos". Sempre com o aviso: não é o plano de governo (não há base aberta que o acompanhe) e o percentual de execução física de cada obra não é aberto.

## Contadores ancorados nos números publicados (out/2026)
- `/contadores` (impostômetro e gastômetro) usa o último marco do ano de `app/dados/contadores_referencia.json` — Impostômetro (ACSP, impostometro.com.br:
  R$ 1 tri em 27/03/2026 e R$ 3 tri em 28/09/2026) e Gasto Brasil (CACB/ACSP, gastobrasil.com.br: R$ 3 tri em 15/07/2026, com divisão por esfera) — e
  calcula o ritmo (média desde 1º de janeiro até o marco). A conta própria (Receita + SICONFI) ficava ~14% acima do Impostômetro e sai em `calculo_proprio`.
  Para atualizar, acrescente um marco novo (data, valor, link da notícia) no JSON; sem marco do ano, volta a conta própria. Os sites de origem não abrem
  pelo ambiente do Claude (rede bloqueada): os marcos vêm de reportagens.

## Propostas de governo no perfil (out/2026)
- `scripts/propostas_resumo.py` (roda no passo `midia` do robô; à mão: `python -m scripts.propostas_resumo [site/midia] [site/dados] [ano…]`): baixa dos dados abertos do TSE
  (`proposta_governo_<ano>_<UF>.zip`, 2022 e 2026 inteiros; 2024 só as capitais, por pedido Range) o PDF de cada candidato a presidente, governador e prefeito, tira o texto
  com `pdftotext` e guarda até 3 trechos por tema (segurança, transporte, economia, saúde, educação, assistência e moradia, meio ambiente) em `site/midia/propostas.json`
  (`{sq: {ano, uf, paginas, legivel, temas}}`). Escolha por palavras-chave e verbos de ação; frase que cita quase todos os assuntos é descartada. É um resumo por trechos do
  próprio plano, sem avaliar nem conferir. PDF digitalizado (sem texto) fica `legivel: false`. O SQ varia de 11 a 12 dígitos e, em 2026, o arquivo tem sufixo `_01`.
- Site: quadro "O que propõe" no Resumo do `#/candidato/<sq>` (`propostasDe`, `propostasHtml`), 2 trechos por tema, com o aviso de que não confirma cumprimento.

## Fotos conferidas à mão (out/2026)
- Planilha do Felipe (22/10/2026, "pessoas_com_fotos_conferidas.xlsx"): 51 fotos de pessoas dos escândalos. `scripts/fotos_manuais.py importar <xlsx>` tira as 43 de
  retrato para `app/dados/fotos_manuais/` (WebP, com `fotos_manuais.json`: fonte e licença); 8 de grupo, montagem ou com texto por cima ficam de fora (`PULAR`:
  Cláudio Vieira, Dario Garcia Júnior, Marcelo Câmara, Marcelo Vieira, Marcos Soeiro, Osmar Crivelatti, Fernando Baiano, Léo Pinheiro) até haver um recorte só do rosto.
  O nome da chave `esc:<nome>` é o do caso (aba "Pessoas sem foto"), não o nome completo da galeria. `fotos_manuais()` entra no passo de fotos do robô (`midia_site`)
  e vale sobre a automática; `python -m scripts.fotos_manuais aplicar` coloca nos blocos de uma cópia pronta e grava `site/midia/creditos_fotos.json`, mostrado em
  "Créditos das fotos" no fim de cada caso. As miniaturas da planilha têm no máximo 155 px: uma versão maior melhoraria o avatar.


## Auditoria (out/2026) — leia `docs/RELATORIO_AUDITORIA.md` e `docs/FONTES.md`
- Limites compartilhados entre processos no banco (`app/limites.py`, tabelas `uso_limites`/`uso_ia`/`cache_ia`, migração 0007): requisições por IP
  (`Protecao` em `app/seguranca.py`), rotas pesadas e **todas as chamadas pagas da IA** (`app/ia_controle.py`: por IP, global, total do dia, orçamento
  em US$, concorrência, cache, registro sem conteúdo). Falha do contador: a IA bloqueia (503); o limite geral cai para balde local.
- IP do cliente só de `X-Forwarded-For` se a conexão vier de `PROXIES_CONFIAVEIS` (uvicorn roda com `--no-proxy-headers`). Corpo HTTP limitado no que chega (`LimiteCorpo`).
- Coletas: trava por tarefa no Postgres (`ColetaEmAndamento`), `abortada` após 12 h, retentativas com jitter e `Retry-After`. `GET /fontes/status`, `GET /pronto`, `GET /ia/uso`.
- Testes no Postgres: `sh scripts/testar_postgres.sh` (banco descartável; um banco sujo quebra testes). Dependências auditadas com `pip-audit` (fastapi 0.161, starlette 1.9).
- Site: faixa "Modo de demonstração" quando não há dados oficiais; painéis "Situação das fontes" e "Uso da IA" em Relatórios e Dados.

## Gastos de campanha no perfil do parlamentar (out/2026)
- `tse-contas` (`app/collectors/tse_financas.py`) conferida com o arquivo real do TSE (2022/SP): receitas por `DS_ORIGEM_RECEITA`, despesas contratadas por tipo e as 12 maiores
  por fornecedor (só CNPJ; CPF não é guardado). O zip traz também `receitas_candidatos_doador_originario_*` (não somar: contaria em dobro) e linhas vazias `#NULO` nas despesas.
  Migração 0008 (`despesas_fornecedores`). `GET /parlamentares/{id}/ligacoes` devolve `despesas_por_tipo` e `despesas_fornecedores` em cada candidatura.
- Site: aba Gastos do parlamentar tem "Gastos de campanha" (`campanhaHtml`) abaixo da cota. O robô roda `tse-contas` de 2002 a 2026 (menos 2004, sem código de candidato; `ELEICOES` em `scripts/coleta_ci.py`). O coletor lê os 3 leiautes do TSE (2018+, 2010–2016, 2002–2008: `_arquivos`, tuplas de colunas, chave composta `<UE>-<SQ>` de 2000 a 2008 igual à de `tse.py`) e só guarda candidaturas que já estão em `candidatos` (`todas=true` guarda tudo). Perfil do candidato (`#/candidato/<sq>`) também mostra os maiores fornecedores.

## Processos do parlamentar (out/2026)
- Aba "Processos" no perfil (`processosHtml`, `GET /parlamentares/{id}/processos`, `app/processos.py`): representações por quebra de decoro da Câmara (`REP` em `proposicoes`; o
  robô coleta `REP` no `HISTORICO`; liga só se o nome parlamentar for único na Câmara), candidaturas com registro não deferido (TSE) e casos curados (só nome completo igual ao da
  candidatura e sem outro parlamentar com o mesmo nome). Sempre com aviso de presunção de inocência. NÃO há processos por nome (STF/DataJud/TSE não têm base aberta que sirva; JusBrasil
  descartado): ver `docs/FONTES.md`. Processo em sigilo nunca aparece nem é inferido.

## Leis e Projetos (out/2026)
- Uma área só no menu (`#/leis/<aba>`, `P.leis`): Projetos de lei · Leis e normas (todas as normas / principais leis por assunto) · Constituição · Leis dos estados · Como uma lei nasce. Os endereços antigos
  (`#/projetos`, `#/legislacao`, `#/constituicao/...`) redirecionam. A aba "Leis federais" da Constituição virou "Principais leis por assunto" dentro de Leis e normas (não repete mais a lista).
- Projetos em cartões (`cartaoProjeto`): número grande; autor, relator, casa, data e situação pequenos; resumo (ementa); placar da última votação (A favor / Contra / Abstenções, placar oficial da casa ou
  contagem dos votos nominais; votação secreta só com o resultado). Filtro Para votar / Em votação agora / Já votados (`fase`). `GET /proposicoes` (`app/projetos.py`) devolve `autor`, `relator`
  (do texto da tramitação, só quando é uma designação), `placar`, `fase` e `na_pauta` (pauta dos eventos de hoje: `congresso-agenda`); REP (representações) fica fora da lista (aparece na aba Processos).
  Autor e relator só existem para quem teve a tramitação coletada (`camara-tramitacoes limite=…`; votadas primeiro). A pauta do dia só vale no dia da cópia (`pautaVale`).

## Dívidas numa seção só, setor financeiro e buscas (out/2026)
- Dívidas (`#/dividas/<tipo>`): pública, estados, cidades, famílias e **empresas** na mesma seção. Empresas tem 3 abas (`TELA_DIV.empresas`): Endividamento (números, ranking e pesquisa por nome/CNPJ/atividade/cidade, mais a inadimplência das empresas), Recuperação judicial e Falência
  (resumo por estado/porte/ano e pesquisa por nome ou CNPJ, `/recuperacao-judicial?q=`). A antiga aba Dívidas de Empresas e Contratos redireciona para cá.
- `bcb-financeiro` (`app/collectors/bcb_financeiro.py`): IF.data (balanço de dezembro e resultado = junho + dezembro, valores já em reais) + SGS do crédito (20539, 20540, 20541, 20631, 20622, 20714, 20783, 21082; o SGS só aceita
  "ultimos/N" até 20, por isso pede por datas). `GET /economia-empresas` traz `financeiro` (mesmas contas dos outros setores + `fatias` + maiores instituições + séries); o site mostra "Financeiro (bancos e crédito)" em Comparando setores.
- Maiores empresas: pesquisa (nome, CNPJ, atividade, cidade, UF, porte) sobre as 300 maiores. Contratos públicos: `GET /contratos?q=` (objeto, fornecedor, órgão, cidade, número ou CNPJ inteiro/começo).

## Arrecadação, Cortes e Dívidas simples (out/2026)
- Arrecadação e repasses: mapa com botões Arrecadação | Repasses (`/historico-estados` traz `arrecadacao` e `repasses`); lista "Todos os estados" compacta com ordem maior→menor (`listaUF`, também usada em Dívidas).
- Aba "Cortes de gastos" dentro de Órgãos (`#/orgaos/cortes`; `#/arrecadacao/cortes` redireciona; `telaCortes`, `GET /cortes`): corte = orçamento atualizado menor que o inicial por órgão (`transparencia-orcamento` de cada ano), não é contingenciamento. O robô exporta `/cortes` (FIXAS).
- Dívidas: quadro acima do mapa enxuto; Saúde fiscal mostra a CAPAG em palavras e cores (Forte/Boa/Fraca/Ruim = A/B/C/D) com tabela por ano (`/dividas/municipios` → `historico`, guardado em `capag_resumo`; rode `tesouro-capag url=…` com arquivos de outros anos para completar; arquivo antigo não sobrescreve a nota atual); Empresas tem aba Resumo (junta endividamento, recuperação e falência).
- As seções "Leis e Projetos" e "Empresas e Contratos" acima estão parcialmente desatualizadas (abas mudaram): vale a descrição no código (`ABAS_*`, `FASES_P`).

## Lista de 28/10 (out/2026)
- Órgãos: cada linha mostra o pago, o orçamento, a % usada em quadradinhos (`pct0`) e, quando há, o corte do ano (`/cortes` por código ou nome). Cortes de gastos: gráficos de linha (valor e % por ano), seletor de ano com pizza e lista órgão a órgão.
- `listaUF` (botão único de ordem `.ord-btn`) é a lista padrão por estado (Arrecadação, Dívidas, Indicadores). Dívidas › Empresas é uma página só (resumo, porte, recuperação/falência, maiores, pesquisas). Saúde fiscal: "CAPAG, ano a ano" e mais/menos em linhas.
- Indicadores: `IND_NOVOS` (bolsa, IPCA, Selic, salário mínimo, balança, PIB, dólar, desemprego), séries novas em `app/collectors/bcb.py` (`salario_minimo` 1619, `balanca_*` 22707–22709, `pib_var_anual` 7326; Ibovespa do Yahoo Finance `^BVSP`, porque o SGS parou em 2019). Sem mapa do país.
- Notícias › Fake news: feeds `tema="fake"` (Google Notícias filtrado por site .gov.br/.jus.br/.leg.br; só passa matéria de host oficial com termos de boato/desmentido). Escândalos e crimes: aba Crimes de políticos (`GET /crimes-politicos`, só condenações dos casos curados).
- PC: `html{zoom:.8}` acima de 1100 px (.76 acima de 1900 px) com `.side{zoom:1.25}` contrário (o menu mantém o tamanho original). Não pôr zoom num elemento interno: a lista nativa dos `<select>` abre no lugar errado. Candidatos: sem o mapa dos partidos.
- Limpeza (28/10): CSS e funções sem uso removidos (conferido por telas antes/depois, sem diferença). Ao procurar função sem uso, lembre que `...nome` (spread) conta como uso. A lista dos seletores (`posMenu`) abre para cima quando passaria da barra de atalhos do celular, e a barra (`.bnav`) fica em camada própria acima de tudo.
- Botões de seleção (`.pill`, `.pbar`): rótulo pequeno em cima, valor à esquerda embaixo, seta à direita, em todas as telas (bloco "botões de seleção" no fim do CSS, escopo `#view .pbar`; o "Mostrar" do mapa do Início fica em linha). Ao trocar um trecho do CSS por `s[:a]+novo+s[b:]`, confira que não apaga o que vem depois (isso já perdeu esse bloco uma vez).

## Lista de 29/10 (out/2026)
- Gastos › União: cartão corporativo (`transparencia-cartao`, `app/collectors/cartao.py`, `GET /cartao-corporativo`, 2015 em diante; o Portal devolve 405 em rajadas: espera entre downloads, meses
  antigos não são baixados de novo). Dívidas › Emendas parlamentares (`transparencia-emendas`, `GET /emendas`; sem dados a rota devolve 404). Indicadores › Impostos (`impostosHtml`, alíquotas).
- Comparar (antigo "Comparar" do menu): abas Regiões e Candidatos (presidentes, governadores, senadores e deputados, atuais e ex). Seletores de estado (`UFSel`, `data-pill="Estado"`) viram pílula com bandeira.
- Padrões novos: chave segmentada `.seg.sw` (Arrecadação/Repasses, Maiores/Menores); CAPAG em pílula colorida (`capagChip`); `.g3w` (3 colunas iguais no PC); `.cota-l`/`.nf-t` (gastos do parlamentar);
  `.mun-lado` (municípios do estado: cartões à esquerda, tabela à direita); `#ufReal .kpis` (4 por linha).
- Crimes de políticos: três visões — Condenados, Investigados com foro privilegiado (`_com_foro` em `app/escandalos.py`: só cargo ATUAL de senador/deputado federal → STF, governador → STJ; "ex-" e "candidato" ficam de
  fora) e Foragidos (`app/dados/foragidos.json`, `escandalos.foragidos()`: só com decisão judicial e fonte; quem saiu do país sem ordem de prisão não entra). Cópia: `python -m scripts.escandalos_copia` não cobre
  `/crimes-politicos`; regrave o shard com `escandalos.crimes()`.
- Prêmios (menu abaixo de Notícias; `P.premios`, `#/premios/<esporte>`; `P.premio` = janela com a história de um título, `#/premio/<chave>`): lista curada em `app/dados/premios.json` (títulos e medalhas do Brasil, com fonte
  por campeonato; ícones SVG em `PRM_IC`), `GET /premios` (`app/premios.py`); `python -m scripts.premios_wiki` busca na Wikipédia o resumo e a imagem de cada título
  (`app/dados/premios_wiki.json` + `site/midia/premios/*.webp`, texto CC BY-SA com link). `python -m scripts.premios_copia` grava `/premios` na cópia estática.
- Projetos: `prioridade` alta/média/baixa vem do regime de tramitação da Câmara (`Proposicao.regime`, migração 0009; Urgência = alta, Prioridade = média, Ordinária = baixa; MPV = alta) preenchido por
  `camara-proposicoes-situacao`; filtro `?prioridade=` em `GET /proposicoes`. Sem regime coletado, o cartão não mostra a etiqueta.
- Votações dos tribunais: aba "Julgamentos dos tribunais" em Leis e Projetos (`app/dados/julgamentos.json`, 6 casos do STF curados com placar e fonte; não há base aberta com os votos de cada ministro; STJ/TSE ainda não entraram).

## Empresas punidas (30/10/2026)
- Aba "Empresas punidas" em Escândalos e crimes (`#/escandalos/empresas`; `telaPunidas`): coletor `cgu-sancoes` (`app/collectors/sancoes.py`) lê os arquivos diários do Portal da Transparência (`download-de-dados/{ceis|cnep|acordos-leniencia}/AAAAMMDD`, zip com CSV ';' latin-1; o de hoje
  dá 403, tenta os 12 dias anteriores). Só pessoas jurídicas (CPF fica de fora). Um registro por CNPJ (`sancao_empresa`: sanções mais novas primeiro, `vigente`, `multa_total`) + `sancoes_resumo` (categorias do CEIS, UF, maiores multas, acordos). API `GET /sancoes`, `/sancoes/contratos`
  (empresas punidas com contratos coletados e quantos foram assinados dentro do período de uma sanção), `/sancoes/busca?q=`, `/sancoes/{cnpj}` (`app/sancoes.py`, `app/routers/sancoes.py`). Sempre com o aviso: a sanção pode valer só para o órgão/esfera/estado que a aplicou e muitas já acabaram; aparecer em duas bases não indica irregularidade.
  Robô: validade 7 dias; agendador: semanal. Ainda não feito deste tema: contas julgadas irregulares do TCU (a página `sites.tcu.gov.br/dados-abertos/inidoneos-irregulares` existe, falta achar o arquivo) e a lista suja do trabalho escravo (a página do MTE no gov.br mudou: 404).

## Tabela de lacunas — Social, Meio ambiente, Dinheiro, Trabalho, Energia (30/10/2026)
- Menus novos: **Social e Trabalho** (`P.social`, `#/social` e `#/social/<UF>`; `/social`, `/social/municipios?uf=`, `/trabalho`) e **Meio ambiente** (`P.ambiente`, `#/ambiente/<UF>`; `/ambiente`), ambos com o painel genérico `lacPainel` (seletor de medida, mapa, maiores/menores, lista) no bloco "Social e Trabalho, Meio ambiente..." do site.
  Abas novas em Órgãos: Viagens a serviço (`/viagens`) e Fundo eleitoral (`/fundos`). Indicadores ganhou o quadro de tarifa de energia (`/energia-tarifas`, `energiaHtml`). Lógica em `app/lacunas.py`, rotas em `app/routers/lacunas.py`.
- Coletores (todos sem chave; robô `EXTRAS`, agendador mensal): `transparencia-social` (`app/collectors/social.py`: só as parcelas do próprio mês — referência = competência —, o atrasado vai em `retroativo`; guarda mín. 5 mi/3 mi de linhas e 27 estados), `transparencia-viagens`,
  `inpe-desmatamento` (`app/collectors/ambiente.py`: lê as feições do WFS em páginas de 100 mil em CSV com `propertyName`; seis biomas sem sobreposição — Amazônia pelo bioma —; só `main_class` desmatamento; DETER 24 meses de Amazônia e Cerrado), `ibge-trabalho`, `tse-fundos`, `aneel-tarifas` (`app/collectors/economia_extra.py`).
- Descobertas: o Portal devolve 403 para o mês ou dia que ainda não saiu (tenta os anteriores); `servidores/AAAAMM` deu 403 (servidores e salários ainda não feito); CAGED (ftp.mtps.gov.br) não responde; IBAMA bloqueia o robô (403); Receita "gastos tributários" (página mudou, 404); ANP: arquivos semestrais
  `.../dados-abertos/arquivos/shpc/dsas/ca/ca-AAAA-0N.csv` (nome do mais novo a conferir); queimadas: CSV mensal do INPE com 130 MB por mês (`dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/mensal/Brasil/`), pesado demais para somar tudo; IGC (faculdades) sem arquivo achado.
- Conferidos contra a coleta real em 30/10/2026: `transparencia-social` (set/2026: 18,65 mi parcelas do Bolsa Família, R$ 12,6 bi; BPC 6,6 mi), `transparencia-viagens` (2025: 814 mil viagens, R$ 2,5 bi), `ibge-trabalho` (desocupação 4099; rendimento = tabela 5436, variável 5932, `/c2/6794`), `tse-fundos` (2020, 2022, 2024; 2018 não existe no CDN), `aneel-tarifas` (103 distribuidoras). `inpe-desmatamento`: Amazônia (PRODES) conferida; o WFS do TerraBrasilis recusa propertyName+sortBy em outras camadas (400) e derruba as gigantes com 502 — ver a nota do fim deste arquivo.

## Pendências (30/10/2026)
- **Ensino** (menu acima de Prêmios; `P.ensino`, `GET /ensino` em `app/routers/ensino.py`, `app/ensino.py`): coletor `ensino-ideb` (`app/collectors/inep.py`, robô: `LIMITES` 90 min, validade 60 dias; agendador: mensal). Os arquivos estão em
  `https://download.inep.gov.br/ideb/resultados/` (zip com .xlsx): `divulgacao_regioes_ufs_ideb_<ano>.zip` (uma aba por etapa, uma linha por rede; códigos de coluna `VL_OBSERVADO_<ano>` = IDEB e `VL_PROJECAO_<ano>` = meta),
  `divulgacao_brasil_ideb_<ano>.xlsx` (só até 2023) e `divulgacao_<anos_iniciais|anos_finais|ensino_medio>_escolas_<ano>.zip` (até 112 MB). 2025 já saiu. O servidor não envia o certificado intermediário (RNP ICPEdu GR46, GlobalSign Root R46): o
  coletor baixa o do endereço AIA, confere a impressão digital (`AIA_SHA256`) e usa uma cadeia só para esse cliente; a verificação do TLS continua ligada. Grava `ensino_ideb` (brasil, ufs, metas) e `ensino_escolas` (80 melhores de cada estado e etapa).
  O Brasil de 2025 não vem em planilha: usa-se a de 2023 (a coleta avisa). **Falta a aba Faculdades (IGC)**: ainda sem arquivo achado (página do IGC no gov.br dá 404); `scripts/diag_inep.py` + `diag-inep.yml` servem para explorar o servidor.
- **Trânsito em km por estado/capital** (pedido do Felipe, ainda não feito): hoje só o índice anual de congestionamento do TomTom para 9 capitais (`app/dados/transito.json`, `GET /transito`, quadro "Trânsito" na ficha do estado).
  Duas partes sugeridas: (1) km totais de vias por capital pelo OpenStreetMap/Overpass (grátis, sem chave, robô mensal); (2) km por nível de trânsito (livre, intermediário, médio, severo) com chave gratuita do TomTom ou HERE
  (conferir os termos de uso sobre guardar e publicar os números). Waze for Cities só para órgãos públicos; CET-SP publica lentidão em km só de São Paulo.
- **Robô**: rodar `camara-proposicoes-situacao` (preenche o regime de tramitação e liga a prioridade alta/média/baixa dos projetos) e `premios` (história e imagens da Wikipédia dos Prêmios) quando o GitHub Actions estiver livre.
  A chave `transparencia-emendas` já rodou; cartão corporativo falta o ano de 2023.

## Congresso e Eleições — o que veio do banco que já existe (30/10/2026)
- `app/fidelidade.py`, `GET /fidelidade?casa=` e `alinhamento` em `/parlamentares/{id}/atuacao`: quanto cada parlamentar votou como a MAIORIA DO PRÓPRIO PARTIDO (só Sim/Não, 12 meses, mín. 3 colegas e 10 votações,
  empate e votação secreta fora). NÃO é fidelidade à orientação da bancada (a orientação oficial não está coletada: Câmara `/votacoes/{id}/orientacoes` seria a fonte). Site: bloco "Vota como o partido?" no Resumo.
- Perfil › Eleições: tabela "Patrimônio declarado a cada eleição" com a variação entre candidaturas (valor declarado, sem correção pela inflação).
- Ainda sem implementação (fonte não alcançável daqui ou sem arquivo achado): servidores e salários, CAGED, renúncia fiscal, doadores (CPF não é guardado de propósito), TCU, lista suja, ANP, Anatel/ANAC, CNJ, Querido Diário, PRF/DNIT, CPIs.

## Diagnóstico das fontes pendentes (30/10/2026)
- `scripts/diag_pendentes.py`, `diag_pendentes2.py`, `diag_pendentes3.py` (+ `diag-pendentes*.yml`): o que responde pelo robô. Responde: TCU inabilitados (API ORDS, `tcu-inabilitados` já feito, só totais), ANP (`ca-AAAA-0N.zip` os novos, `.csv` os antigos),
  Anatel banda larga fixa (zip de 1 GB, um CSV por ano `Acessos_Banda_Larga_Fixa_AAAA.csv`: Ano;Mês;...;UF;Município;Código IBGE;Faixa;Velocidade;Tecnologia;Meio de Acesso;Tipo de Pessoa;Tipo de Produto;Acessos), CNJ (zip em
  `cnj.jus.br/wp-content/uploads/2026/09/17-set-2026.zip`: `JN_23-Jun-2026.csv` por tribunal e ano com variáveis em código + `Variáveis - JN.csv`), Tesouro Transparente (CKAN), CPIs da Câmara (`/orgaos?sigla=CPI`) e do Senado.
  Não responde: lista suja (gov.br 404), Querido Diário (520), CAGED (timeout), renúncia (login), ANAC (404), `/votacoes/{id}/orientacoes` da Câmara (vazio nas votações recentes), TCU contas irregulares (sem arquivo achado), PRF (arquivos só em links do Google Drive).

## CNJ e TCU (30/10/2026)
- `cnj-justica` (`app/collectors/cnj.py`, `GET /justica`): acha na página do CNJ o zip mais novo que traz `JN_*.csv` (variáveis em código: cn, cp, tbaix, tc, iad, mag, k, ipm, f2; "nd" = sem dado) e guarda por tribunal e ano. Site: quadro "Fila dos tribunais" abaixo dos julgamentos (Leis e Projetos › Julgamentos dos tribunais). Conferido em 30/10/2026: 99 tribunais, dados até 2025 (`tc` vem como fração, 0,68 = 68%).
- `tcu-inabilitados` (`app/collectors/tcu.py`, `GET /tcu-inabilitados`): só totais por estado e ano; painel em Escândalos e crimes › Empresas punidas. Robô disparado em 30/10 com as seis tarefas da tabela de lacunas.
- `anatel-banda-larga` (`app/collectors/anatel.py`, lê só o CSV do ano mais novo do zip da Anatel por Range): acessos por estado no último mês e % de fibra; entra em `/trabalho` (`internet100`, `fibra_pct`) e nas medidas `internet`/`fibra` do menu Social e Trabalho. Conferido em 30/10/2026: 27 estados, ago/2026 (SP 36,7 acessos por 100 hab., 74,5% fibra).

- ANP (`anp-combustiveis`, `app/collectors/anp.py`): preço médio por estado no último mês do zip semestral (GET com User-Agent de navegador; HEAD dá 403); entra em `/trabalho` (`preco_gasolina`, `preco_etanol`, `preco_diesel_s10`). Conferido em 30/10/2026: 27 estados, até jun/2026 (o zip do 2º semestre ainda não saiu).
- Roteiro do que fazer quando o robô terminar: `docs/PROXIMOS_PASSOS.md`.

- Desmatamento (30/10/2026): só Amazônia e Pampa (PRODES) + DETER entraram; Cerrado e Caatinga deram ReadTimeout, Mata Atlântica 502 e Pantanal 400 (ver `docs/FONTES.md`). Na tela, a soma por estado vale só para o que veio.
- CPIs (`congresso-cpis`, `app/collectors/cpis.py`, `GET /cpis`, aba "CPIs" em Leis e Projetos): lista da Câmara (CPI e CPMI com datas) e do Senado (só as ativas). NÃO conferido contra a coleta real; o aviso diz que abrir CPI não prova irregularidade.
- Aeródromos (`anac-aerodromos`, `app/collectors/anac.py`, `GET /aeroportos`, quadro em Indicadores): CSV oficial da ANAC; formato conferido no diagnóstico de 30/10 (a coleta ainda não rodou no robô).
- Fontes novas (30/10/2026; formatos conferidos no diagnóstico `scripts/diag_novas*.py`, coletas ainda NÃO rodadas no robô): `ibama-multas` (`/multas-ambientais`), `mte-lista-suja` (`/lista-suja`), `receita-renuncia-fiscal` (`/renuncia-fiscal`), `anac-aerodromos` (`/aeroportos`). Telas: Empresas punidas (lista suja e multas), Indicadores (renúncia e aeroportos).
  Nenhuma guarda nome nem documento. Ainda sem fonte: Querido Diário (falha de TLS no handshake do servidor), TCU contas irregulares (GET da API dá 405; falta descobrir o POST/parâmetros), PRF/IGC/servidores (páginas sem links no HTML estático). CAGED: o FTP responde (`/pdet/microdados/NOVO CAGED`); nomes de arquivo em latin-1.

- Queimadas e contas irregulares (30/10/2026, implementados e testados, coleta NÃO rodada no robô): `inpe-queimadas` (`app/collectors/queimadas.py`, zips anuais de focos do INPE; focos por estado, bioma e mês; entra em `/ambiente`, medida `focos`) e
  `tcu-contas-irregulares` (`app/collectors/tcu.py`, POST `{}` na API pública de certidões; só totais por estado e ano, sem nome nem CPF; `GET /tcu-irregulares`, painel em Empresas punidas).

## Segunda etapa de desbloqueio (30/10/2026) — dados REAIS conferidos no Postgres local (`brasilplus_real`) e coletas ainda a rodar no robô
- Servidores (`transparencia-servidores`, `app/collectors/servidores.py`, `GET /servidores`): o endereço certo é `download-de-dados/servidores/AAAAMM_Servidores_SIAPE` (sem o sufixo dá 403; zip de 83 MB com `_Cadastro.csv` e `_Remuneracao.csv`, latin-1, ligados por `Id_SERVIDOR_PORTAL`). Só somas por órgão
  e UF (nome/CPF/matrícula não são guardados). `UF_EXERCICIO` "-1" vira "sem UF". Conferido: ago/2026 = 516.754 servidores civis, 338 órgãos, 9.360 com abate-teto, 2.544 com bruta acima do teto de referência (R$ 46.366,19, constante `TETO_REFERENCIA`). Competência já gravada não volta a ser baixada (`refazer=true` força).
- Orientação de bancada (`camara-orientacoes`, `GET /votacoes/{id}/orientacoes`, bloco `orientacao` em `/parlamentares/{id}/atuacao`): arquivos anuais `votacoesOrientacoes-AAAA.json` funcionam (2025: 540 votações; 2026: 153). Orientação vazia = "Sem orientação registrada" (nunca "Liberado"). Só liga voto a orientação quando o partido tem bancada com a própria sigla (blocos vêm com nome cortado).
- PRF (`prf-acidentes`, `app/collectors/prf.py`, `GET /acidentes-rodovias`): a página oficial lista um link do Google Drive por ano/tipo ("Documento CSV de Acidentes AAAA (Agrupados por ocorrência)"); o descobridor lê a página, casa título → "Baixar planilha" e baixa por `drive.usercontent.google.com/download?id=…&export=download&confirm=t`. Conferido: 2025 = 72.529 acidentes, 6.043 mortos; 2026 até ago = 48.712.
- IGC (`inep-igc`, `app/collectors/inep_igc.py`, `GET /igc`): `dados-abertos/.../indicadores-de-qualidade-da-educacao-superior/<ano>` (aba por ano, carregada à parte) traz `IGC_<ano>.xlsx` em `download.inep.gov.br` (cadeia TLS completada como no IDEB). Conferido: 2023 = 2.101 instituições (2.048 com nota), 2022 = 2.023. O IGC não traz município.
- Doadores (`tse-doadores`, `app/collectors/tse_doadores.py`, tabela `doacoes_empresas`, migração 0010, `GET /doadores`, `/doadores/empresas`, `/doadores/empresas/{cnpj}`): só CNPJ de 14 dígitos; tipo `empresa` / `partido_ou_comite` / `cnpj_sem_tipo` (2002 não diz a origem). "Recursos próprios" (CNPJ da conta do próprio candidato) é descartado; transferências de partido/comitê abaixo de R$ 10 mil por candidatura também (contadas em `registros` tipo `doadores_ano`).
  Datas fora de ano-1…ano+4 (erros de digitação do TSE) são ignoradas. Refazer um ano atualiza pela chave (ano, CNPJ, candidatura, origem) sem apagar nada.
- Querido Diário (`querido-diario`, `app/collectors/querido_diario.py`, `GET /diarios-oficiais`, `/diarios-oficiais/status`): `api.queridodiario.ok.org.br` não tem certificado para esse nome (handshake falha em TLS 1.2/1.3); `https://queridodiario.ok.org.br/api` responde 200 com TLS válido (validação mantida). Histórico de disponibilidade em `registros`; fora do ar → 503, nunca dado antigo.
- Trânsito (`osm-malha-capitais`, `tomtom-transito`, `app/collectors/transito.py`, `GET /transito/malha`, `/transito/agora`): malha = km de via por capital (Overpass, relação do município pelo `IBGE:GEOCODIGO`, comprimento pela geometria, cada via uma vez); congestionamento/velocidade = TomTom Traffic API em até 4 pontos por capital (pontos vêm da malha), chave só em `TOMTOM_API_KEY`
  (sem chave: falha com mensagem, nada simulado), limite `TOMTOM_LIMITE_DIA` (2000). As duas medidas e o índice anual do TomTom (`transito.json`) ficam separados.
- Ocorrências (`GET /ocorrencias`, `app/ocorrencias.py`): marcos dos casos curados com etapa (investigação, denúncia, condenação, absolvição, arquivamento, outra) pelas palavras do próprio marco; sempre com a URL da fonte.
- CAGED (`caged-saldos`, `app/collectors/caged.py`, `GET /caged`): gov.br só traz PDF/imagem; os microdados ficam no FTP `ftp.mtps.gov.br` (`/pdet/microdados/NOVO CAGED/AAAA/AAAAMM/CAGEDMOV|FOR|EXCAAAAMM.7z`, ~50 MB, UTF-8 ou latin-1, `py7zr`). Só somas por UF, mês e seção da CNAE (admissões, desligamentos, `saldo_mov`; FOR e EXC contados à parte, o saldo oficial pode diferir). Conferido no robô (30/10/2026): ago/2026 = 2.293.814 admissões,
  2.128.139 desligamentos, saldo_mov +165.675; jul/2026 = +58.331; 27 UFs. Estoque de empregos não está nesses arquivos.
- Doadores no robô (30/10/2026): 2016 = 6.253 linhas e 2024 = 65.287 (a doação de empresas acabou em 2015: 2016+ só partido/comitê). 2002–2014 e 2018–2022 foram conferidos no Postgres local (162 MB no total).
- Malha viária (OSM): o Overpass público não respondeu em nenhum espelho nas duas tentativas do robô (HTTP 5xx/RemoteProtocolError; o diagnóstico achou o município de Palmas por `IBGE:GEOCODIGO` em ~45 s). Status: **temporariamente indisponível**, nenhuma malha gravada. Tentar de novo em outro horário (`osm-malha-capitais ufs=TO`); Brasília usa `ISO3166-2=BR-DF`. PRF 2022 não existe na página oficial.

## IVA / reforma tributária: CBS e IBS (30/10/2026)
- NÃO há arrecadação de CBS nem de IBS publicada em fonte oficial (conferido hoje): a planilha de arrecadação por estado da Receita (`arrecadacao-estado.csv`, até set/2026, 45 colunas) não tem coluna de CBS/IBS e nenhuma coluna nova surgiu em 2026; a página de transparência do Comitê Gestor do IBS (`cgibs.gov.br/transparencia`) só traz contratos, portarias,
  orçamento e a declaração de ausência de execução do 2º quadrimestre. Em 2026 a CBS (0,9%) e o IBS (0,1%) estão em teste e compensam PIS/Cofins, então o valor próprio pode nem aparecer.
- `reforma-tributaria` (`app/collectors/reforma.py`, semanal no agendador): monitor que lê o cabeçalho da planilha da Receita (procura CBS/IBS/IVA e, se achar, soma por mês) e lista os arquivos do CGIBS; grava `registros` tipo `iva_monitor` com `arrecadacao_publicada` (hoje `false`). `GET /iva` (`app/lacunas.py` → `iva`) devolve o calendário curado
  (`app/dados/iva.json`, fonte LC 214/2025: 2026 teste; 2027 CBS plena e fim de PIS/Cofins/IPI; 2029–2033 IBS gradual e fim de ICMS/ISS) + o resultado do monitor, sempre dizendo "não estimamos valores" quando não há dado. Tela: painel "Reforma tributária do consumo" no fim de Indicadores (`#indIva`; usa `/iva` e some se a rota falhar). Conferido no Postgres local e no navegador (sem erro de JS): 1 registro, último mês da Receita 2026-09, 0 colunas CBS/IBS, 6 arquivos no CGIBS (nenhum de arrecadação).
- ICMS e ISS (que o IBS vai substituir) já aparecem nos tributos de estados e prefeituras (`siconfi-tributos`) e servem de linha de base.

- TomTom (30/10/2026): chave gratuita (plano Freemium, "Evaluation") conferida contra a API real e rodada no Postgres local: `tomtom-transito` gravou as 27 capitais (status ok; SP 39 km/h contra 54 km/h livre = 27,8% de congestionamento, 135 incidentes, 23.464 s de atraso somados) com 54 chamadas por rodada. Sem a malha do OSM, usa 1 ponto central por capital (`CENTROS` em `transito.py`; o campo `amostra` diz a origem).
  Incidentes só aceitam `language=pt-PT` (pt-BR dá 400). A chave NÃO está no repositório: variável `TOMTOM_API_KEY` (segredo do GitHub para o robô, `.env`/`.env.local` no PC). O agendador roda `transito` de hora em hora (6h–22h) quando a chave existe; contador diário em `registros` (fonte `tomtom`, tipo `uso_dia`).
- Tela do trânsito (31/10/2026): dois painéis no fim de Indicadores (`#indTran` = "Trânsito nas capitais agora", de `/transito/agora`; `#indTranMalha` = "Quilômetros de ruas das capitais", de `/transito/malha`). Cada um só aparece se a rota tiver dados (sem chave/sem malha, some). Congestionamento (TomTom) e km de malha (OSM) ficam em painéis separados, e o índice anual do TomTom segue na ficha do estado.
  Conferido no navegador com os dados reais do Postgres local (27 capitais, sem erro de JS, celular e PC). Na cópia estática só aparece depois que o robô rodar `tomtom-transito` com o segredo `TOMTOM_API_KEY`.

## Últimos bloqueios (31/10/2026) — provados com dados reais no Postgres local; coletas ainda a rodar no robô
- **Commits com `[skip ci]`**: o robô pesado (`coletar-dados.yml`) dispara a cada push que mude `scripts/coleta_ci.py` ou o próprio workflow (e toda tarefa nova mexe em `coleta_ci.py`); sem `[skip ci]` na mensagem do último commit do push, nasce uma carga COMPLETA (horas) que bloqueia a fila (concorrência `coletar-dados`).
- **PRF 2022** (`prf-acidentes`): o título de 2022 na página da PRF tem espaço diferente dos outros anos; `descobrir` agora usa `\s` (casa espaço inseparável) e acha 2022 sozinho (mesmo ID Drive que a PRF indica). Zip testado (`testzip`) e SHA-256 guardado em `dados`. 2022 = 64.606 acidentes e 5.441 mortos; 2021–2026 no banco.
- **CAGED estoque de referência** (`caged-estoque-referencia`, `app/collectors/caged_estoque.py`, tabela `caged_estoque_ref`, migração 0011, `GET /caged/estoque`, `/caged/estoque?uf=`, `/caged/estoque/{ibge}`): `.../estatisticas-trabalho/estoque-de-referencia/estoque-de-referencia-AAAA.zip` (só GET traz o zip; HEAD devolve página) com `codmun;cnae20subclas;estoqueref`.
  2026 = dezembro/2025 (RAIS 2025), 668.902 linhas, 5.570 municípios + "ignorado" (999999), soma 47.110.663 = total do comunicado (conferido). É ESTOQUE DE REFERÊNCIA ANUAL, não mensal. A estimativa encadeada (referência + saldos mensais do `caged-saldos`) é só por UF × seção e só quando TODOS os meses entre a referência e o último existem; nunca por município.
- **IGC por município** (`inep-censo-ies`, `app/collectors/inep_censo_ies.py`, tabela `ies_municipio`, migração 0012, `GET /igc/municipio/{ibge}`, `/igc/instituicao/{co_ies}`): lê por Range, dentro do zip do Censo da Educação Superior (2024: 457 MB), só `MICRODADOS_ED_SUP_IES` (sede) e `MICRODADOS_CADASTRO_CURSOS` (município de cada oferta presencial).
  Resultado: 27.758 pares instituição×município, 2.561 instituições, 3.551 municípios; 11.778 de 720.349 ofertas (a distância, sem polo) não têm município e ficam de fora. O IGC é da INSTITUIÇÃO: a API mostra a mesma nota em todos os municípios dela e avisa que não existe nota municipal (ex.: Cuiabá 92 instituições, 76 com IGC; UFMT 3,554 em 29 municípios).
  `entradas_zip`/`linhas_entrada` (`bcb_scr.py`) aceitam outro cliente httpx e codificação (o INEP usa a cadeia TLS completada em `inep.cliente()`).
- **CBS/IBS** (`reforma-tributaria`, `app/collectors/reforma.py`): além da planilha por estado, lê as "Análise Mensal" (PDF) e "Anexo" (xlsx) de `.../relatorios/arrecadacao-federal/<ano>` (CBS, Receita) e `cgibs.gov.br/relatorios` (IBS, CGIBS); cada publicação guarda URL, competência e `descoberto_em`; abre os arquivos dos últimos 3 meses e procura CBS/IBS (`menciona_cbs_ibs`);
  publicação nova chama `app/alertas.py::enviar` (Telegram/webhook se configurados). Conferido: 33 publicações da Receita + 2 do CGIBS, nenhuma de jul–set/2026 cita CBS/IBS (PDF e planilha) → `arrecadacao_publicada=false`. Valor nunca é preenchido sem fonte.
- **Fila de escândalos** (`escandalos-fila`, `app/collectors/escandalos_fila.py`, `GET /escandalos-fila`): notícias OFICIAIS (PF e CGU pela lista do gov.br, STF pelo feed) com título, resumo, data, órgão e URL, etapa só SUGERIDA pelo título, pessoas/local em branco e `status_revisao: pendente`; nada é publicado como caso (isso continua sendo a edição de `app/dados/escandalos/<slug>.json`).
  A data vem de `documentPublished > .value` (o modelo da página traz uma data de exemplo dentro de comentário HTML: 15/10/2019). MPF (404), STJ (403) e TCU (lista só com JavaScript) ficam `ativo: False` com o motivo. A rota se chama `/escandalos-fila` porque `/escandalos/{slug}` engoliria `/escandalos/fila`.
- **Desmatamento**: o aplicativo `terrabrasilis.dpi.inpe.br/downloads/` responde 502 intermitente e `.../download/dataset/<bioma>-prodes/` dá 403 (existe, sem listagem); os nomes de arquivo que tentei dão 404 (diagnóstico `scripts/diag_inpe.py`). MapBiomas Alerta (`mapbiomas-alertas`, `app/collectors/mapbiomas.py`, `GET /alertas-mapbiomas`): `alertStatusByBiomes` é público (contagem de alertas por bioma e mês, 2019-01 a 2026-06, 531 registros);
  `alerts` (área e detalhe) exige token e não é usado. ALERTA MapBiomas ≠ taxa PRODES (metodologia, período e unidade diferentes; nunca somar nem misturar no mesmo gráfico).

- **PRODES Cerrado/Caatinga (31/10/2026)**: o endereço geral `/geoserver/ows` dá 502, mas o do bioma (`/geoserver/prodes-<bioma>-nb/ows`) responde. Essas duas camadas só têm `state`, `year`, `area_km` (sem `main_class`) e só paginam
  sem erro no WFS 1.0.0 (`typeName`, `maxFeatures`, `startIndex`, sem `sortBy`; a ordem é a da chave primária). Caatinga conferida: 2.260.564 feições = contagem oficial, até 2025. Mata Atlântica: com `propertyName` o GeoServer dá "Can handle 4 attributes only" em qualquer
  versão e sem ele devolve a geometria (502/reset) — segue indisponível; o MapBiomas Alerta (`mapbiomas-alertas`) é só complemento e nunca soma com o PRODES. Cuidado: rodar `pytest` com `DATABASE_URL` apontando para `brasilplus_real` apaga dados do banco local.

## Correção dos coletores Overpass, CGIBS e Mata Atlântica (31/10/2026) — provados no robô (PostgreSQL de serviço) e no Postgres local; detalhes em `docs/FONTES.md`
- **Malha viária** — dois caminhos, o extrato é o preferido. `osm-malha-pbf` (`app/collectors/osm_pbf.py`): extrato REGIONAL da Geofabrik (`brazil/<norte|nordeste|centro-oeste|sudeste|sul>-latest.osm.pbf`, 160–860 MB; o nacional tem 2,1 GB), download com retomada
  (`app/downloads.py`), MD5 conferido, um passe com pyosmium, via atribuída ao município que contém o ponto do MEIO dela. Limite do município: IBGE (que ficou inalcançável a partir do robô, `ConnectTimeout`) → reserva na relação do OSM (Overpass) → guardado no banco (`limite_municipio`).
  Provado: Palmas = 3.578,8 km, 11.882 vias, base de 30/10 21:24 UTC, MD5 confere, 456.665 vias `highway` lidas, 2 minutos. `osm-malha-capitais` (`app/collectors/osm_malha.py`): Overpass em 4 partes por tipo de via (disjuntas), cada uma salva (`malha_parte`) e retomada; um pedido por vez
  (10 s de intervalo, espera de vaga em `/api/status`); espelhos overpass-api.de → overpass.private.coffee → maps.mail.ru; base > 7 dias, `remark` de erro e JSON cortado são recusados (private.coffee serve base de julho). Palmas = 3.668,0 km (2,5% acima do extrato: critério de divisa diferente), DF = 18.473,4 km.
  O Overpass não sobrescreve leitura do extrato com menos de 25 dias. Os servidores públicos continuam instáveis (502/504 numa das rodadas): por isso o extrato é o caminho da coleta recorrente. Robô: `osm-malha-pbf` antes de `osm-malha-capitais`; workflow de prova: `osm-teste.yml` (+ `scripts/diag_osm_resultado.py`).
- **CBS e IBS** — coletores independentes `receita-cbs` e `cgibs-ibs` (`app/collectors/reforma.py`; `reforma-tributaria` roda os dois). Registros `cbs_monitor` (fonte `receita`) e `ibs_monitor` (fonte `cgibs`) com situação `indisponivel` | `sem_publicacao` | `publicacoes_sem_arrecadacao` | `arrecadacao_publicada`, publicações com competência,
  mês de publicação (pasta `/upload/arquivos/AAAAMM/` do CGIBS), `descoberto_em` e histórico das conferências. Causa antiga: a página de transparência e a de relatórios do CGIBS dividiam o mesmo `try`. A API de apuração da CBS é por contribuinte (OAuth2, CNPJ base, IP autorizado): lida, registrada, NÃO usada.
  `/iva` devolve `monitor.cbs` e `monitor.ibs`; o painel de Indicadores mostra os dois separados.
- **PRODES Mata Atlântica** (`inpe-prodes-mata-atlantica`, `app/collectors/prodes_mata.py`): catálogo `GET /business/api/v1/download/all` → shapefile `yearly_deforestation_biome_mata_atlantica_v<data>.zip` (472 MB), download com retomada, ZIP + componentes + `.shx`=`.dbf` validados, leitura só do `.dbf` (pyshp), `main_class`=DESMATAMENTO,
  `uuid` repetido conta uma vez, anos do arquivo substituem os antigos, SHA-256 e versão em `prodes_download`. Conferido: 1.113.709 feições, 1.104.742 de desmatamento (2004–2025). O WFS não serve para essa camada (`ambiente.py` pula o bioma). MapBiomas: `alerts` pede token (cadastro do Felipe); só as contagens são públicas.
- Cuidado: nunca rode `pytest` com `DATABASE_URL` apontando para `brasilplus_real`.

## MapBiomas Alerta por território (31/10/2026) — provado com a conta do Felipe no Postgres local
- `mapbiomas-alertas-territorio` (`coletar_mapbiomas_territorio` em `app/collectors/mapbiomas.py`; `GET /alertas-mapbiomas/territorio?uf=`): login `signIn` com `MAPBIOMAS_EMAIL`/`MAPBIOMAS_SENHA` (só variáveis de ambiente / segredos do GitHub; nunca no repositório, no banco nem em log; cada login invalida o token anterior)
  e UMA consulta `alerts` com os rankings agregados por estado, bioma e município (hectares por ano de detecção, 2019+). Conferido: 540.088 alertas, 11,43 mi ha, 27 estados, 6 biomas, 4.522 municípios (guarda os 400 maiores). Registros `alertas_territorio` (`ultimo` e `snap:AAAA-MM-DD` de histórico).
  Só agregados (nada de propriedade rural nem pessoa). Município vem só pelo nome (sem UF). SEMPRE separado do PRODES (metodologia e unidade diferentes). Sem a conta: falha com mensagem, nada simulado. Robô: segredos `MAPBIOMAS_EMAIL` e `MAPBIOMAS_SENHA` (ainda a criar no GitHub).

## Malha municipal do IBGE, CBS/IBS por estados e OSM provisório (31/10/2026) — provados com o ZIP real no Postgres local
- **IBGE**: a API `servicodados.ibge.gov.br` ficou inalcançável (ConnectTimeout no robô; conexão derrubada no ambiente do Claude) enquanto o servidor de arquivos `geoftp.ibge.gov.br` responde. `ibge-malha-municipios` (`app/collectors/ibge_malha.py`) baixa
  `BR_Municipios_2025.zip` (237.062.431 bytes) com retomada (`app/downloads.py`), valida ZIP + `.shx`=`.dbf`, lê os polígonos um a um e importa em transação. A versão é `2025-<Last-Modified>-<ETag>` (um HEAD decide: versão já validada → NADA é baixado; 2ª execução = 2 s).
  Malha real: 5.573 polígonos = 5.571 municípios (5.570 + Boa Esperança do Norte, MT, 2025) + 2 lagoas (4300001 Mirim e 4300002 dos Patos, "áreas operacionais"). Nove municípios têm código oficial cujo dígito verificador NÃO segue o algoritmo (`EXCECOES_DIGITO`); qualquer outro erro reprova.
  Área calculada (Albers de área igual) bate com o `AREA_KM2` do IBGE em todos (0 acima de 2%). Resultado: 0 códigos e 0 geometrias inválidos; 35 sobreposições e 19 lacunas entre 0,5 e 2,4 km² (resíduos da divisa/simplificação de 55 m; só observação).
- **Tabelas** (migração 0013, só cria): `malha_fonte` (origem, oficial, versão, data da fonte, SHA-256, status validada|provisoria|reprovada|substituida, verificação) e `malha_municipio` (geometria WKB simplificada, área e perímetro da geometria completa, `ativa`; índice único parcial: uma ativa por município).
  `app/malha.py`: `ativar_fonte` troca tudo ou nada (transação), nunca apaga (a antiga fica inativa), só ativa fonte `validada` (a provisória nunca derruba a oficial); `verificar_integridade` (ausentes, códigos e geometrias inválidos, sobreposições, lacunas); `comparar_fontes` (área, perímetro, IoU). `GET /malha/status`.
- **OSM provisório**: `limite_municipio` (`osm_pbf.py`) usa a malha guardada (oficial se houver) → API do IBGE → OSM via Overpass (vira `malha_municipio` provisória, ativa só onde não há oficial). Ciclo real: IBGE fora do ar → Palmas pelo OSM (2.220,8 km²) → malha oficial importada → OSM `substituida` e guardada; comparação: área −0,7%, perímetro −5,0%, IoU 0,99 (`malha-comparar`).
- **CBS/IBS**: estados `aguardando_publicacao_oficial` | `fonte_indisponivel` | `relatorio_encontrado` | `dados_coletados_validados` (`situacao_do_tributo`), `ultima_verificacao` e `disponibilidade` por portal. Publicação oficial nova em planilha (xlsx/csv): `extrair_arrecadacao` acha a coluna do tributo e a de competência, soma por mês, e `validar_arrecadacao` exige competência 2026+ não futura, valores ≥ 0 e a unidade no próprio arquivo;
  só então grava `cbs_arrecadacao`/`ibs_arrecadacao` por competência com origem (URL, SHA-256, aba, coluna). PDF fica `relatorio_encontrado` (revisão). Nada é estimado. Robô: `ibge-malha-municipios`, `malha-comparar`.
- **Tela dos alertas do MapBiomas (31/10/2026)**: aba Meio ambiente (`#/ambiente`) ganhou o bloco "Alertas de desmatamento do MapBiomas" (`mbPainel`, `mbCarregar` no site): seletor de período (todos os anos ou um ano; o último é parcial), mapa por estado, maiores e menores, biomas e os 100 maiores municípios (só nome, sem UF), sempre com o aviso de que NÃO é o PRODES;
  a ficha do estado (`#/ambiente/<UF>`) mostra os alertas do estado e a linha por ano. Lê `GET /alertas-mapbiomas/territorio` (exportada na cópia estática: `FIXAS` de `exportar_snapshot.py`; vale na próxima geração da cópia pelo robô). Conferido no navegador com dados reais (540.088 alertas, 11,43 mi ha), PC e celular, sem erro de JS.

## IA própria do BRASIL+ (nov/2026) — sem Gemini/Claude/GPT, sem token, sem custo
- `GET /ia/pergunta?q=...` (`app/ia_propria.py` roteia; `app/ia_consultas.py` tem as consultas; `app/ia_base.py` os utilitários; `app/nomes.py` acha nome escrito errado por pronúncia
  do português + distância de edição). Reconhece o tipo da pergunta por palavras-chave, acha pessoa/partido/estado/ano, consulta o banco e responde com fonte e o que o dado NÃO cobre.
  Não entende: PERGUNTA DE VOLTA (`app/ia_esclarecer.py`): devolve `entendi` (assunto, pessoa, estado, partido, ano), `falta`, `pergunta_de_volta` e `sugestoes` (perguntas
  prontas com o nome preenchido) e guarda o texto (`GET /ia/perguntas-sem-resposta`, no painel) para virar tipo novo. Nome citado que não bate inteiro: só SUGERE "você quis dizer...?", nunca responde.
- Exemplos das sugestões (`ia_esclarecer.amostra`): nome, ano, estado e partido REAIS do banco, escolhidos de forma estável pela própria pergunta (perguntas diferentes mostram pessoas diferentes; estado/partido/ano citados mandam). Nunca nome fixo no código.
- Site: com o servidor no ar, a caixa da IA (`iaPropria`, `iaPropriaHTML`) chama `GET /ia/pergunta` primeiro; a resposta mostra fontes, aviso e as sugestões como botões (`data-iaq`) que perguntam de novo. Sem servidor (cópia estática/Artifact) segue o fluxo antigo (Claude/modo simples). Conferido no Chromium, PC e celular.
- Tabela das 50 perguntas de treinamento: `app/dados/ia_cobertura.json` (`GET /ia/cobertura`, `docs/IA_COBERTURA.md`): `dado` (completo/parcial/nenhum nas fontes abertas) e `motor`
  (pronto/a_fazer). Um teste faz cada pergunta "pronta" e confere a intenção. Ao adicionar um tipo de pergunta, atualize o JSON e o teste.
- REGRAS: nunca inventar; investigação, processo e condenação são coisas diferentes; ausência de registro no banco NÃO prova inexistência; nome parecido não é identidade
  (palavra com inicial maiúscula não pode ser descartada; "Entendi que você se refere a X" quando o nome não é idêntico; respostas gerais só quando a pergunta não cita nome).
  Processos por pessoa NÃO têm base aberta: só representações (Câmara), registro de candidatura (TSE) e casos curados.
- Cuidado: `app/nomes.py:normalizar` troca ç por s (pronúncia de NOMES); as palavras-chave da pergunta usam `_norm_kw` (ç vira c). Misturar as duas quebra todo o vocabulário.
- Assistente local OPCIONAL (`app/ia_local.py`, `docs/IA_LOCAL.md`): modelo no próprio PC (llama.cpp Vulkan; RX 580 não tem ROCm) só ajuda a escolher o tipo da pergunta quando as regras
  não entendem; MODELO_LOCAL_URL só aceita 127.0.0.1; o motor confere tudo e responde. Desligado por padrão.
- Programa único (`app/executavel.py`, `instalar/construir-tudo.ps1`, `docs/INSTALAR_WINDOWS.md`): .exe com SQLite embutido, API, painel, agendador e coletor; dados em ~/BRASILMais.
- Testes: ao rodar a suíte inteira, outros testes deixam dados no mesmo banco; os testes de IA usam partido/estado/ano exclusivos (ZZT, RR, 2099) para não depender de banco limpo.



## Revisão de segurança e subida em um comando (nov/2026)
- Ferramentas: `bandit` (código) e `pip-audit` (dependências: nenhuma vulnerabilidade conhecida). Nenhum segredo nem arquivo `.env` real versionado; `.gitignore` agora também barra `config.env`, `*.env`, `destinos.toml`, `*.pem`, `*.key` (testes em `tests/test_seguranca_final.py`).
- Corrigido: XML de fonte externa lido com `defusedxml` (`escandalos_fila`, `cpis`, `coletor_externo`); `schtasks` sem `shell=True` (`executavel.py`); MD5 do download marcado `usedforsecurity=False`; coletor do celular só aceita fonte `https://`; `/painel` com CSP própria fechada (`default-src 'none'`, só o próprio endereço; o middleware só põe a do site se faltar); `/oportunidades` só mostra pendente/rejeitado com o token do administrador.
- Aceitos de propósito: FTP do CAGED (o servidor do governo só oferece FTP) e scripts `diag_*` (só diagnóstico, não rodam em produção); SQL por texto em `busca.py` usa só nomes de tabela/coluna fixos do código.
- Ainda abertos: `GET /fontes-cadastradas` e `GET /ia/perguntas-sem-resposta` são leitura pública (a API só escuta 127.0.0.1/Tailscale; se for exposta, pôr token); o teste `test_nenhuma_rota_de_escrita_alem_das_conhecidas` reprova por defeito do próprio teste (lista de rotas chega vazia) e as rotas de escrita novas (`/fontes-cadastradas`, `/oportunidades`) precisam entrar nele quando for consertado.
- Subir no PC em um comando: `powershell -ExecutionPolicy Bypass -File instalar\atualizar-e-subir.ps1` (git pull → fecha o programa → gera → abre; dados em `~/BRASILMais` intactos; migrações rodam na abertura).
- Cursos, eventos e concursos: tabela `oportunidades` (migração 0016), `GET/POST /oportunidades`, `/aprovar` e `/rejeitar`, seção no painel. Falta a aba no site público.

## Organizador de links (nov/2026)
- `POST /organizar` (`app/organizador.py`, token de administrador): recebe texto com links e devolve uma PROPOSTA por link (categoria, formato, intervalo, destinos). Usa o Gemini (`GEMINI_API_KEY`, `GEMINI_MODEL` no `.env`, saída validada) e, sem chave ou com resposta ruim, a regra local por palavras do endereço. Não baixa o link nem grava nada; ainda NÃO testado com chave real. Na prévia (artefato) a barra fica na aba Bots e usa só a regra local.

## Instalador e atualização automática (nov/2026)
- `.github/workflows/instalador.yml` (botão ou tag `vX.Y.Z`): PyInstaller sem janela (`--noconsole`), teste que abre o `.exe` e espera `/pronto`, Inno Setup (`instalar/BRASILMais.iss`, instala só para o usuário, atalhos, abrir ao ligar o Windows) e Release com `BRASILMais-Setup.exe` + `.sha256`. Versão em `app/versao.py` (o workflow troca).
- Programa: ícone perto do relógio (`app/bandeja.py`, pystray), uma instância só (mutex `BRASILMaisMutex`), `--sem-bandeja`, `--versao`. `app/atualizador.py`: a cada 6 h consulta a última Release, baixa, CONFERE o SHA-256 (sem hash, não instala) e roda o instalador em silêncio. `ATUALIZAR_AUTO=0`, `ATUALIZAR_TOKEN` (repositório privado), `ATUALIZAR_REPO`. Testes: `tests/test_atualizador.py`.
- NUNCA rodado num Windows real ainda (só o teste do workflow no GitHub); Mac/Linux fora do escopo por enquanto.

## Automação painel ↔ BRASIL+ (nov/2026)
- Categorias do painel acompanham o menu do site: `categorias_atuais()` (`app/categorias.py`) lê `const NAV` de `site/index.html` na hora; seção nova no menu vira categoria nova (`nova: true`, ícone padrão `ICONE.outras`). A lista fixa `CATEGORIAS` só dá a ordem e o plano B.
- Coleta nova sem seção em `MAPA`: continua caindo em Relatórios e Dados, mas `/fontes/status` traz `sem_secao` (por fonte e a lista) e o painel mostra a faixa amarela "Novas coletas sem seção".
- Quadro genérico `GET /fontes-novas` (`app/fontes_novas.py`): fontes cadastradas pela tela (`campos.categoria` opcional, validado contra o menu) e as do coletor do celular com `adaptador = "linhas"` (`categoria` no `meta.json`). Aparecem no painel (`/fontes/status`, `origem`) e no site (Relatórios e Dados › "Fontes novas"). Tela bonita de verdade para uma fonte continua sendo trabalho de código (rota + `P.<nome>`).
## Leveza e limpeza (10/11/2026)
- Pacotes da cópia estática (`scripts/pacotes_copia.py`, chamado pelo exportador; manifest → `pacotes`): as chaves pequenas de cada assunto ficam juntas em
  `dados/p/<inicio|economia|governo|escandalos|ambiente|geral|eleicoes>.json` (eleicoes só vale na tela de eleições). O site (`snapMapaPacotes`, `snapPacote`) lê o pacote e,
  se falhar, a parte s<N> como antes. `snapGet` não procura nas partes consultas de lista que não existem (só as `bases`). Resumos prontos da inicial: `/inicio/proposicoes` e os
  últimos registros. Medido no celular: Início 21 MB → 2,5 MB, Eleições 27,6 → 8,4 MB. Para uma cópia pronta: `python -m scripts.pacotes_copia site/dados`.
- Fotos só são buscadas perto da tela (`FOTO_IO`); no celular não há pré-carga em segundo plano. Troca de tema: só superfícies grandes animam fundo/borda (0,4 s) — animar
  todos os elementos travava (Eleições 3,7 s) e View Transitions deixava a tela em branco no app do Claude.
- CSS: `python -m scripts.enxuga_css site/index.html` tira declarações sobrescritas e seletores impossíveis (conferido: estilo calculado idêntico em 42 telas).
- Contratos com data de assinatura no futuro (erro do PNCP) vão para o fim da ordem por data e ganham "data a conferir" (`dataFutura`, `dataContrato`).
- `admin_padrao` (conta admin/admin) é false por padrão; o `.env.local` do PC liga. O teste de rotas de escrita olha dentro dos `_IncludedRouter` do FastAPI 0.16x.
- Salários por profissão (10/11): nomes da lista OFICIAL da CBO (`app/dados/cbo_nomes.json`: `cbo2002-ocupacao.csv` + `cbo2002-familia.csv` do gov.br; o FTP da RAIS não tem a lista). Comparação
  entre anos: `python -m app.collectors.rais_profissoes 2024` grava `profissoes_rais_2024.json` (workflow com campo "ano"); `/profissoes` devolve `anos` e `historico` (nominal). Aviso de RAIS nova:
  `rais-monitor.yml` (dia 7; só pelo branch padrão) coleta e abre issue; o coletor usa o ano completo mais novo e nunca troca dado completo por parcial.
  RAIS 2024 entrou em 10/11 (`app/dados/profissoes_rais_2024.json`, 48,45 mi vínculos; 2025: 50,48 mi). Média ponderada geral +6,0% (nominal); mediana das profissões com 5 mil+ vínculos +5,3%.
  Variação acima de 50% num ano vira "a conferir" e sai das ordens de aumento/queda (`prfVar`): ex.: procurador da República R$ 5,5 mil na RAIS 2024 → R$ 58 mil em 2025.
- Eleições: pacotes `p/el-<ano>-<cargo>-<turno>.json` (mapas por município + resumo por estado) e `p/el-outros.json`; chave grande vai no pacote como marcador `{"__arquivo": "g/…"}` (`snapSegue`).
  Trocar de ano: 12 MB -> 1,4 MB.
- Código da página dividido por tela foi testado (estilo e texto idênticos) e NÃO publicado: sem ganho medido (o navegador só compila função usada).

## Empresas públicas, privadas e concessões (10/11/2026)
- `app/empresas_tipo.py` (tipo pela natureza jurídica: 2011 empresa pública, 2038 economia mista, 1xxx órgão público, cooperativa, sem fins lucrativos, resto privada; concessão pela
  ATIVIDADE (CNAE) em energia, água e esgoto, rodovias, ferrovias, metrô, aeroportos, portos, gás canalizado, telefonia fixa, ônibus — indício, não o contrato).
- Coletor `python -m app.collectors.empresas_tipo [site/dados]` (fora do registro de tarefas; roda daqui ou no robô): CVM (cadastro; controle acionário do FCA mais novo — o do cadastro geral
  fica velho, ex.: Sabesp privada desde 22/07/2024; DFP do último ano cheio: receita 3.01, lucro 3.11, empréstimos 2.01.04+2.02.01, versão mais nova, consolidado), cadastro do CNPJ (BrasilAPI,
  reserva minhareceita.org; CNPJ já consultado não é pedido de novo) e a dívida com a União das 600 empresas de `/dividas/empresas`. Grava `app/dados/empresas_tipos.json`; `GET /empresas-tipos`.
  Conferido em 10/11: 1.110 empresas, 643 com faturamento (2025), 48 do governo, 180 concessões. Faturamento por empresa só existe aberto para companhias abertas.
- Site: aba "Públicas e privadas" em Empresas e Contratos (`telaTiposEmp`, `etChips`, `etCard`): filtro por tipo, ordem por faturamento/lucro/dívida, estado e busca; etiquetas acima do nome
  também em "Maiores empresas". S.A. privada de controle estatal (subsidiária) mostra só "Controle estatal" e não conta como privada.
- Falta: estatais federais que não são companhia aberta nem estão nas 600 (ex.: Correios, BNDES) — viriam da lista da SEST (Panorama das Estatais).

## Saúde por município, votos dos tribunais e Mata Atlântica (10/11/2026)
- Coletas novas (registradas em `app/collectors/__init__.py`, robô `EXTRAS`/`VALIDADE`/`LIMITES`, agendador mensal): `saude-leitos-municipios` e `saude-vacinacao`
  (`app/collectors/saude_mun.py`), `siconfi-saude-minimo` (RREO Anexo 14, `ano=`, `ids=` refaz só alguns entes; o SIOPS bloqueia robôs; cidades com menos de 50 mil habitantes entregam o
  "RREO Simplificado" — `anexo_rreo` lê os dois, e `siconfi-tributos` também passou a ler), `stj-votos` (`app/collectors/stj.py`) e `tse-relatorias`
  (`app/collectors/tse_relatorias.py`). Detalhes e números conferidos em `docs/FONTES.md`.
- API: `/saude/municipios?uf=` ganhou leitos (existentes, SUS, UTI, por mil), `vacinacao` (cobertura por vacina, 2022) e `saude_minimo_*`, mais `fontes` (fonte, link,
  período, status da coleta, data). `/saude/painel` traz `saude_minimo_*` e `vacinacao` por estado e `fontes_novas`. Novas: `/saude/vacinacao` (série por estado e vacina)
  e `/saude/minimo`. `/votos-tribunais` (`app/votos_tribunais.py`): por ministro do STJ, decisões por maioria com a posição de cada um, e o TSE com `votos_individuais: false`.
- Regras: dado indisponível ≠ zero (chave ausente/None e "sem dado" na tela; 0 só quando a fonte foi lida e não tem o item, como município sem hospital; UBS não coletada não
  vira 0). Leito existente ≠ disponível. Vacinação de 2023+ não é estimada. Posição de ministro só a escrita na certidão (acompanhou, vencido, ausente, impedido, não
  participou; "Participaram do julgamento" em decisão por maioria vira "participou", sem deduzir o voto); presidir não é voto. Resultado do colegiado à parte.
- Site: Saúde (seletor com vacinas e "Impostos aplicados em saúde", gráfico da cobertura vacinal, tabela dos municípios com leitos, Penta e mínimo, rodapé das fontes —
  `saudeFontes`, `saudeVacMonta`), Leis e Projetos › Julgamentos dos tribunais (`votosTrib`: ministros do STJ, decisões por maioria com etiqueta por ministro, quadro do TSE),
  Meio ambiente (`maCarregar`: PRODES e MapBiomas da Mata Atlântica lado a lado).
- Cópia pronta: `DATABASE_URL=... python -m scripts.copia_saude_tribunais [site/dados]` junta os campos novos nas chaves existentes (não apaga nada) e atualiza os pacotes.

## Mapas por município de 2006, 2010 e 2014 (11/11/2026)
- `tse-resultados ano=2014|2010|2006` (banco SQLite à parte) + `python -m scripts.mapa_eleicao_copia <ano> site/dados` (código IBGE pelo código TSE dos mapas de 2018/2022; zeros à esquerda ignorados).
- No Artifact (limite de 511 arquivos por versão) esses anos ficam só em 2 pacotes por ano, `p/el-<ano>-presidente.json` e `p/el-<ano>-estaduais.json`, com os valores dentro
  (sem `g/` nem chave nas partes s<N>). No repositório os pacotes seguem o padrão do `pacotes_copia` (um por cargo e turno).

## Concursos e cursos · Eventos (12/11/2026)
- Menus novos (`NAV`: `concursos` = "Concursos e cursos" com abas Concursos / Cursos gratuitos, `#/concursos/<aba>`; `eventos` = "Eventos", `#/eventos/<UF>`), código no bloco
  "Concursos e cursos · Eventos" do site (`P.concursos`, `opConcursos`, `opCursos`, `P.eventos`, `evBrasil`, `evEstado`, `evPatro`). Coletores em `app/collectors/oportunidades.py`, leitura em
  `app/oportunidades.py`, rotas `/concursos`, `/cursos`, `/eventos[?uf=]`, `/eventos-patrocinios[?uf=]` (`app/routers/oportunidades.py`). Tarefas: `concursos`, `cursos-gratuitos`, `eventos-shows`, `eventos-patrocinios`.
- Concursos: busca do DOU (`in.gov.br/consulta/-/buscar/dou`, seção 3, bloco JSON `BuscaDouPortlet_params`, até 75 por página, janelas de 7 dias) + texto do artigo; só edital de ABERTURA de vaga
  (`eh_abertura`: fora retificação/resultado/homologação/convocação, seleção de alunos, licitação). Vagas, salário, inscrições, cargos e banca só se escritos (`detalhes_edital`). Municipais pelo Querido Diário
  (`api.queridodiario.org.br`, 503/520 em 12/11 → aviso). Estaduais (delegado da Polícia Civil etc.) NÃO entram: cada estado tem seu diário. Conferido em 12/11: 28 editais de abertura em 14 dias.
- Cursos: Escola Virtual.Gov (`api-evg.enap.gov.br/v1/cursos`, 1.026 cursos, link `/cursos/<slug>`) + Sebrae (GraphQL da loja `loja.sebrae.com.br/graphql`, só preço 0: 489). Senai/Senac/Sesi/CRAS sem catálogo aberto:
  só links em "Onde mais procurar" (`ONDE_PROCURAR`).
- Eventos: PNCP `contratacoes/publicacao` modalidade 9 (inexigibilidade) filtrada por `SHOW`/`NAO_SHOW` no objeto; artista, festa e data só do texto (`ler_show`; `reprocessar_eventos` relê os gravados).
  O PNCP responde devagar (≈10 s/página): dias em paralelo (`paralelos=6`). Valor homologado, senão estimado (marcado). Palco/som/estrutura não somam. 7 dias de nov/2026: 726 shows, R$ 64,8 mi.
- Patrocínio: não há base aberta de patrocínio de festa de prefeitura. Lei Rouanet (SALIC `api.salic.cultura.gov.br/api/v1/projetos`, área 3 = Música, com captado > 0; o detalhe `/projetos/<PRONAC>` traz
  `_embedded.captacoes` com o doador). Pessoa física só somada, sem nome. Outras áreas deixam a leitura em horas.
- Artifact (limite de 511 arquivos): três pacotes só da tela — `p/concursos.json`, `p/eventos.json` e `p/eventos-uf.json` — sem chave nas partes s<N>.
- Artifact também tem limite de 256 MiB no total da versão (12/11: estava no teto). Para caber, os mapas por município de TODOS os anos ficaram só nos pacotes `p/el-*`
  (as cópias repetidas nas partes s<N> saíram: −14,4 MB); patrocínio por estado é filtrado na tela a partir da lista do país (`evPatroUF`). Antes de publicar algo grande, some os tamanhos do `list scope=files`.

## Concursos estaduais e municipais, eventos por categoria (12/11/2026)
- `concursos-estaduais` (`app/collectors/concursos_estaduais.py`): `REGISTRO` com os 27 diários; cada estado roda sozinho (`coletar_estado`) e grava `concurso_uf_status`
  (status ok/sem_coletor/indisponivel/erro, `ultima_sucesso` preservada quando falha, histórico). Com coletor: SP (API `do-api-web-search.doe.sp.gov.br/v2/advanced-search/publications`
  + texto completo em `v2/publications/<id>`, órgão pelo `hierarchy`) e MT, ES, GO (plataforma comum `/busca/busca/buscar/query/<pág>/di:/df:/?q=`, texto da página; link
  `/portal/edicoes/download/<diário>/<página>`; o de ES inclui diários de municípios capixabas → `esfera` municipal). Os outros 23 com o motivo (busca só na tela ou site que não
  responde daqui — testar pelo robô). Conferido 12/11 (15 dias): SP 888 atos (83 aberturas), MT 88, ES 89, GO 67.
- Atos (`classificar_ato`): abertura, processo_seletivo, convocacao, nomeacao, homologacao, retificacao, prorrogacao, outro ("outro" = menção de passagem: gravado, não mostrado).
  Áreas com as polícias separadas (Civil, Militar, Penal, Bombeiros; vaga de professor = Educação). `/concursos?ato=` e `/concursos/cobertura`.
- `concursos-municipais` (Querido Diário, tarefa própria): até 5 tentativas com espera; `concursos_status` (histórico de falhas, última coleta boa) e `cobertura` (municípios
  monitorados pela lista `/cities`; sem cobertura só se a tabela `municipios` do IBGE estiver no banco). Trechos (`trecho_apenas`). 12/11: fora do ar (503) o dia todo.
- Eventos (`eventos-shows modalidades=9,8,6,12`): `categorias_evento` → cachê, palco, som, iluminação, segurança, estrutura, produção ("varios" quando o contrato tem mais de um:
  o valor NÃO é dividido; produtora que representa o artista não é "produção"; contrato com o próprio ECAD não é evento). Soma (`conta`) só homologado, fora de ata de registro de
  preços (`srp`) e sem possível republicação (mesmo órgão + objeto + valor, `_marcar_duplicatas`); o resto vai em `fora_da_soma`. 12/11: de R$ 439,7 mi somados antes, R$ 314,5 mi
  são contratação homologada distinta (R$ 121,8 mi só estimados, R$ 3,3 mi republicações).
- Página do PNCP que falha vira `pncp_pendencia` (nunca apagada; `resolvida` com data) e as páginas seguintes continuam (antes a coleta do dia parava ali). `eventos-pendencias`
  relê; pendência na página 1 relê o dia inteiro. `datas=AAAA-MM-DD,...` refaz dias exatos. Registros guardam `publicado`, `coletado_em` e `primeira_coleta`.
- Diagnóstico dos 27 diários com os endereços da lista do Felipe (`scripts/diag_diarios.py`, também pelo robô `diag-diarios.yml`): os endereços dados para AP, AM, CE, GO, RO, SC e SE
  NÃO existem no DNS (AM, GO, RO e SC respondem pelo endereço antigo, que fica no `REGISTRO`; os da lista em `ALTERNATIVOS`); BA, DF e TO não respondem de fora do Brasil; AL, MG e PR têm
  certificado incompleto. Querido Diário fora do ar também pelo robô (12/11).
- Valor fora do normal (`valor_suspeito` em `app/oportunidades.py`: cachê acima de R$ 5 mi, outros acima de R$ 50 mi) fica visível com "a conferir" e sai da soma (`fora_da_soma.valor_a_conferir`); não é corrigido. Ex.: R$ 399,99 mi de "parceria institucional" em Natal/RN (12/11).
- `tests/conftest.py` recusa rodar se `DATABASE_URL` não tiver "test" no nome do banco (um `export DATABASE_URL=...` antes do pytest apagou o banco local de coleta em 12/11).

## Catástrofes e acidentes (13/11/2026)
- Aba "Catástrofes e acidentes" (`#/catastrofes/<tragedias|rodovias|noticias>`, `P.catastrofes`; NAV após Segurança Pública). API `GET /catastrofes?tipo=` e `GET /catastrofes/rodovias?ano=` (`app/catastrofes.py`, `app/routers/catastrofes.py`).
- Tragédias: cadastro curado em `app/dados/catastrofes.json` (cada uma com URL de fonte; registro sem fonte é descartado). O número de mortos é o que a fonte cita; `mortos_nota` diz o que a conta inclui (ex.: Brumadinho 272 pela Wikipédia, 270 na denúncia do MPMG).
- Rodovias por estado: coletor `prf-pessoas` (`app/collectors/prf.py`, arquivo "Agrupados por pessoa" da PRF): por UF e ano, OCORRÊNCIAS com pedestre, motociclista, carro, caminhão/carreta, ônibus e bicicleta (uma ocorrência conta em cada categoria que tiver). Porcentagem = sobre os acidentes do estado. Motoboy não é separável (o arquivo traz o condutor de moto).
- Notícias: feeds `tema="catastrofe"` em `app/collectors/noticias.py` (Google Notícias, 7 dias; veículo vem da tag `<source>`).
- Cópia estática: `FIXAS` do `exportar_snapshot.py` e `python -m scripts.catastrofes_copia site/dados` (pacote `p/catastrofes.json`).
- Testes: `tests/test_catastrofes.py`.

## Entrega automática e migrações (nov/2026)
- `app/entrega.py`: com `ENTREGA_GIT_PASTA` no `config.env`, o agendador do programa (a cada 6 h) gera `site/dados` e envia ao branch atual, só com mudança e só essa pasta (`commit -- site/dados`). Sem a variável, não faz nada. Testes: `tests/test_entrega.py` (remoto Git local).
- `scripts/exportar_snapshot.py`: só troca `s<N>.json`, `g/` e `manifest.json`; o resto da pasta (pacotes `p/`, eleições, eventos, catástrofes) é guardado e volta. Teste: `tests/test_exportar_preserva.py`.
- Migrações 0015 (aceite dos termos) e 0016 (Google/papel) só adicionam o que falta, para um banco que já tenha algumas colunas de outra versão do branch. 0019 e 0020 (fontes cadastradas e oportunidades) criam a tabela só se ela não existir.
## Catástrofes: mapa, matéria e repasses (13/11/2026)
- Aba "Tragédias marcantes": mapa do Brasil em cinza com um ponto vermelho por tragédia (`catMapa`, `catAfim`: projeção Albers do mapa do IBGE + ajuste linear sobre o centro aproximado de cada estado, `CAT_CENT`). O ponto é aproximado: mostra a cidade ou o estado, não o local exato (o cartão diz "Ponto no mapa").
  Tocar no ponto aproxima a câmera no estado e abre a matéria (`catAbrir`, `catHistoria`): resumo do verbete da Wikipédia (CC BY-SA, com link), foto com autor e licença, número de mortos com a nota da fonte.
- Coordenadas, verbete e foto por tragédia: `app/dados/catastrofes.json` (`lat`, `lon`, `ponto`, `wiki`, `imagem`). `imagem: null` = sem foto. Gerar matérias e fotos: `python -m scripts.catastrofes_midia site/midia` (grava `app/dados/catastrofes_midia.json` e `site/midia/catastrofes/*.webp`). Foto só entra se mostrar o acontecimento (revisada à mão; ilustrações de avião e estrada vazia ficaram de fora).
- Pacote `p/catastrofes.json` leva as fotos embutidas (data URI): o Artifact tem limite de 511 arquivos, então não se publica arquivo novo para isso.
- Repasses federais para defesa civil ficam dentro de "Tragédias marcantes" (cartão "Dinheiro federal para defesa civil"). Abas de notícias e de dinheiro foram removidas.
- Eventos, concursos e cursos: números em cartões coloridos, "fora da soma" recolhido (`ev-fora`), cor por tipo de ato e por oferta (`ATO_COR`, `corDeNome`).

## Painel novo "Coletas do BRASIL+" (13/11/2026)
- `/painel` agora serve `app/static/painel_novo.html` (visual do artefato "Coletor", ligado aos dados REAIS deste computador); o painel anterior (cadastro de fontes, cursos/eventos/concursos, perguntas sem resposta) fica em `/painel/antigo` (`app/static/painel.html`). Mesma política de segurança (`_CABECALHOS_PAINEL` em `app/main.py`).
- Abas reais: Início, Bots (categorias e chat organizador), Dados, IA e Atividade. Sem login falso, sem Instagram/Acessos/Correção/Notícias (essas existem só no artefato de prévia). Os dados vêm de `GET /fontes/status` e `GET /coletas?limit=200` pelo tradutor `adaptar()` (atualiza a cada 60 s); o histórico por robô é só o das últimas 200 coletas. IA: `GET /ia/pergunta`. Organizador: com a chave do administrador digitada na página (só em memória) chama `POST /organizar` (Gemini); sem chave usa a regra local.
- O arquivo foi gerado do artefato e agora é mantido à mão; ao mudar o artefato, aplique a mudança aqui também. `tests/test_painel.py` confere que não leva dado de exemplo nem login de mentira.
- Seções: `app/categorias.py` ganhou Catástrofes e acidentes, Salários por profissão, Concursos e cursos e Eventos (mesma ordem do menu do site); "Administração" e "Início" do menu não viram categoria (`SECOES_DE_SISTEMA`). Ícones novos em `ICONE` (painel e artefato), incluindo `outras` para seção nova sem ícone.

## Login e acessos do painel (13/11/2026)
- `/painel` exige login (contas do site, cookie de sessão). Papéis em `app/painel_acesso.py`: `usuario` (não entra), `leitor`, `editor`, `admin` (e e-mail em `ADMIN_EMAILS`). Permissões por seção (`painel`, `bots`, `dados`, `ia`, `atividade`, `acessos`) com padrão do papel e sobreposição por pessoa em `contas.permissoes` (migração 0021: `bloqueada` e `permissoes`; bloqueio vale só para o painel, não para votar). `acessos` só o administrador altera.
- `GET /painel/contas[?q=]` e `POST /painel/contas/{id}` (`app/routers/painel_contas.py`, só por sessão): lista quem tem papel, procura qualquer conta, muda papel/bloqueio/permissões. Não deixa o administrador tirar o próprio acesso nem mexer em quem é admin por `ADMIN_EMAILS`. `GET /contas/eu` devolve `painel` (permissões) e `papel_painel`.
- Escrita no painel (`/organizar`, `/fontes-cadastradas`, `/oportunidades`): vale a SESSÃO de uma conta com permissão em Bots (`_exige_admin` em `app/routers/fontes_cadastro.py`), ou a chave `X-Admin-Token` (scripts). Sem sessão nem chave: 401; com sessão sem permissão: 403. Testes: `tests/test_painel_contas.py`.
- Primeiro administrador: `ADMIN_EMAILS` no `config.env` (conta criada no site) ou, só para começar, `ADMIN_PADRAO=true` (e-mail `admin`, senha `admin`; deixa de valer quando há outro administrador). Ver `docs/INSTALAR_WINDOWS.md`.

## Painel completo: Notícias, Correção e Instagram (13/11/2026)
- Agora as 9 abas do artefato existem no painel real (Início, Bots, Dados, IA, Notícias, Instagram, Atividade, Acessos, Correção). Permissões por aba em `app/painel_acesso.py` (`SECOES` ganhou `noticias`, `instagram`, `correcao`; editor: Correção e IA "alterar", resto "ver"; leitor: tudo "ver").
- **Correção/coletor**: `app/coletor_ponte.py` abre o coletor (`coletor/coletor.py`, o mesmo do ciclo de 5 min) e devolve `status_fontes()`; `GET /coletor/status` (qualquer conta do painel), `POST /coletor/decidir` (aprovar/rejeitar dado retido) e `POST /coletor/desfazer` (desfaz a correção de formato), os dois só com permissão "alterar" em Correção. As fontes do coletor entram no quadro de Bots (`coletor: true`). Cuidado: `import coletor` pode pegar a pasta `coletor/` como pacote vazio (a ponte confere `abrir_db`).
- **Notícias**: a tela usa `GET /noticias?limit=1500` (matérias coletadas, 10 dias); estado por veículo pela data da última matéria (em dia < 12 h, lento < 48 h).
- **Instagram**: `app/instagram.py` + `GET /instagram/status`, SÓ LEITURA pela API oficial (`graph.instagram.com`, conta e últimas 12 publicações), com `INSTAGRAM_TOKEN` no `config.env` (token de longa duração, vale 60 dias; renovar à mão). Não publica nada. Sem token, mostra os passos pendentes. NUNCA testado com token real (só com resposta simulada em `tests/test_painel_dados.py`).

## Ensino: professores e redes (14/11/2026)
- Aba Ensino ganhou "Professores" (`/ensino/professores`: RAIS 2024, média ponderada por etapa a partir das ocupações do `profissoes_rais_2024.json`) e "Redes de ensino" (`/ensino/redes?ano=&uf=`: Censo Escolar do INEP, coletor `censo-escolar` em `app/collectors/censo_escolar.py`, escolas/matrículas/professores por estado e rede). Lógica em `app/ensino_extra.py`.
- Desde a unificação: Ensino tem só três abas (Visão geral, Faculdades, Escolas). A "Visão geral" junta IDEB, redes e salários de professores numa tela, com seletor de estado (`ensVisao`, `ensCorpo`). `#/ensino/estados`, `#/ensino/professores` e `#/ensino/redes[/UF]` caem na visão geral (com o estado, quando houver).
- Professores em 4 níveis: fundamental anos iniciais, fundamental anos finais, médio e faculdade (`superior` = toda a família CBO 234, montada a partir da base). Cada card mostra a média do nível e, em "Ver por matéria", a média de cada ocupação.
- A RAIS não separa escola pública de privada no agregado: o salário é de todos os vínculos. Matérias (disciplinas) por rede NÃO estão em base aberta lida: a aba diz isso. Professores por etapa não somam entre etapas.
- Cópia: `python -m scripts.ensino_copia site/dados` (pacote `p/ensino.json`). No Artifact, as chaves foram para `p/geral.json` por causa do limite de 512 arquivos.

## Meio ambiente: mapa por bioma e mapa único (nov/2026)
- Tela do Brasil (`P.ambiente`): um só mapa de estados com seletor (PRODES km², acumulado, série, DETER e, como outra medida, os alertas do MapBiomas em hectares: `AMB_M.alerta`, nunca somados ao PRODES). O painel de alertas do MapBiomas (`mbPainel(el,D,uf,{semMapa:true})`) não repete mais o mapa.
- "Por bioma" mostra o total em km² e a % de cada bioma; no estado, o total do estado e a % de cada bioma.
- "Mapa por bioma" (`BIO_COR`, `#bioMapa`): cada estado na cor do bioma em que mais houve desmatamento no último ano (`por_bioma` do estado). Não é a divisa dos biomas (não há polígono de bioma no sistema) e o painel diz isso. KPI "Biomas monitorados".
- **Mapa por bioma por município (17/11/2026):** `scripts/bioma_municipios.py` (biomas 1:250.000 e malha municipal 2025 do IBGE, ambos do `geoftp`) calcula por sobreposição de área o bioma dominante de cada um dos 5.573 municípios (segundo bioma quando passa de 5%) e grava `app/dados/bioma_municipio.json` (116 KB). API `GET /ambiente/bioma-municipios`; cópia: `python -m scripts.bioma_copia [site/dados]` (parte s<N> + pacote `p/ambiente.json` + manifest). No site (`bioMapaIniciar`/`bioMunDesenha`) o painel desenha o mapa dos estados e, quando chega perto da tela, junta as malhas de município (`malhaUF`, as mesmas das eleições, liberadas fora da tela de eleições em `snapLer0`) e pinta cada município com o seu bioma. Sem malha, volta ao mapa por estado (bioma que mais desmatou). A cor mostra ONDE fica o bioma, não quanto desmatou.

## Meio ambiente: abas Animais e Água (17/11/2026)
- Abas no topo da tela (`AMB_ABAS`): Desmatamento · Animais (`#/ambiente/animais`, `ambAnimais`) · Água (`#/ambiente/agua`, `ambAgua`). Dados por arquivo gerado por script, sem banco: `app/dados/fauna_ameacada.json` e `app/dados/agua_superficie.json`; rotas `GET /ambiente/animais` e `GET /ambiente/agua`; cópia: `python -m scripts.ambiente_extra_copia [site/dados]`.
- **Animais** (`scripts/fauna_ameacada.py`): lista oficial de 2026 do MMA (Portaria GM/MMA 1.667/2026 e atualizações; `dados.mma.gov.br/dataset/especies-ameacadas`: arquivos "não peixes" e "aquáticas (peixes e invertebrados)") = 1.280 espécies (CR 297, CR (PE) 25, EN 461, VU 496, EW 1). A categoria vem SEMPRE da lista de 2026. Bioma, estados e ameaças vêm da base de 2020 do MMA (713 espécies constam nela, 587 com bioma); espécie sem a base de 2020 fica sem bioma, nunca estimado. Nome popular: base de 2020 e, quando falta, GBIF (Catálogo Taxonômico da Fauna do Brasil etc., cache em `app/dados/fauna_nomes_gbif.json`, campo `origem_nome_comum` = mma|gbif); 321 espécies seguem só com o nome científico. Não há contagem de indivíduos nem "raridade" além da categoria de risco.
- **Água** (`scripts/agua_superficie.py`): MapBiomas Água, Coleção 5, estatísticas de superfície de água anual (ha) por bioma, estado e região hidrográfica, 1985–2025 (planilhas BIOMES, STATES e HYDROGRAPHIC_REGIONS). É ÁREA (km²), não o comprimento dos rios. O total do Brasil é a SOMA DOS 27 ESTADOS (18,16 Mha em 2025 = os 18,2 Mha do panorama do MapBiomas); a soma dos biomas dá 18,8 Mha (recortes diferentes) e por isso cada painel usa o próprio total para as %. A série varia com cheia e seca: a tela avisa que não indica sozinha perda ou ganho.
- A contagem animada de números do site (`anima`) sobrescreve textos que começam com número: contadores que mudam com filtro levam `data-nocount`.
- **Tela do Brasil (17/11/2026, modelo do Felipe):** painel "Desmatamento por bioma" (`.dbio`: nome com a cor do bioma, barra, km² e % em chip) e, ao lado do gráfico de evolução no PC (`.amb-par`, um embaixo do outro no celular), o "Mapa por bioma". O mapa por bioma NÃO tem clique nem animação (sem `bindMap`, `pointer-events:none`, `animation:none`) e os números do painel levam `data-nocount`; ver o estado continua pelo mapa com seletor logo abaixo.
- Embaixo do gráfico "Desmatamento no Brasil" ficam 3 blocos de **focos de calor** (INPE Queimadas, `D.focos.total` do `/ambiente`, anos completos desde 2018): menor índice e o ano, maior índice e o ano, e a variação do último ano sobre o anterior (vermelho se subiu, verde se desceu). Foco de calor não mede área queimada; o painel diz isso. Código: `fogo`/`.fogo-b` em `P.ambiente`.
- **Desmatamento: só anos completos (17/11/2026).** Cada bioma fecha o ano numa data (o Cerrado antes da Amazônia) e nos anos antigos alguns biomas não têm mapa. `app/lacunas.py::ambiente` (e `ambCompleto` no site, para cópia antiga) usa só (1) até o `ano_completo` = último ano que TODOS os biomas fecharam e (2) a última sequência ANO A ANO em que todos têm dado (hoje 2016–2025, `serie_desde`); o ano que só alguns têm vai em `anos_parciais` e aparece só no painel por bioma. Antes disso o gráfico despencava no fim (2026 só com o Cerrado) e tinha pico/serrilhado antes de 2016, e estados como RO apareciam com 5 km². Siglas do fim das linhas (`linhasGraf`) agora ficam dentro da área do gráfico.
- Mapa "Desmatamento por ano / acumulado" (única opção do seletor além do acumulado): cada município na cor do seu estado (o dado é por estado), em vermelho, só visual (`lacPainel` com `mun:true`, `munCamada`, `quandoPerto`; sem clique nem animação). Gráfico e mapa por bioma lado a lado têm a mesma altura.

## Desmatamento por município (18/11/2026)
- Mapa "Desmatamento por ano / acumulado" do Meio ambiente: cada município na cor do SEU desmatamento (antes, a cor do estado). `scripts/desmatamento_municipios.py` soma, na malha municipal do IBGE 2025, os polígonos
  `main_class = DESMATAMENTO` dos shapefiles anuais de cada bioma do INPE (`terrabrasilis.dpi.inpe.br/download/dataset/<bioma>-prodes/vector/yearly_deforestation_biome_*.zip`; o catálogo é `GET /business/api/v1/download/all`;
  2,7 GB no total). Polígono vai para o município que contém o seu ponto central (média dos vértices); polígono de 2 km² ou mais é repartido pela área em cada município. DBF da Amazônia/Cerrado é Latin-1.
  Rodada de 18/11 (Amazônia v20261016, Cerrado v20261016, Caatinga v20260805, Mata Atlântica v20260806, Pantanal v20260717, Pampa v20260807): ~6,8 mi de feições em ~11 min; só 0,2–4,9 km² por bioma ficam sem município; soma por estado
  bate com a série por estado (PRODES via WFS) em 0,12% em 2016–2025. Arquivo `app/dados/desmatamento_municipio.json` (anos 2008+, 5.526 municípios, 0,9 MB), `GET /ambiente/desmatamento-municipios`, cópia: `python -m scripts.ambiente_extra_copia site/dados`.
- Site: `lacPainel(..., munVal)` recebe `munDes(m)` (ano completo ou soma da série), pinta cada município por faixas de mesmo número de municípios (`faixasDe`) e troca a legenda (valores pequenos com decimais; cinza = "sem corte raso mapeado").
  Sem o arquivo, volta à cor do estado. Continua só visual (sem clique nem animação). A malha de MG fica em arquivo `g/` à parte: ao testar à mão, copie também esse arquivo.
- Limites: é a área do INPE, não a área do município; município sem polígono no ano é "sem corte raso mapeado" (não prova ausência de desmatamento fora das áreas que o PRODES monitora); polígono na divisa vai inteiro para um só município.

## Alertas do MapBiomas em km² (18/11/2026)
- O MapBiomas publica em hectares; o site mostra em km² (100 ha = 1 km², a mesma unidade do PRODES, só para dar escala). Continua proibido somar ou comparar com o PRODES no mesmo número.
- Painel do MapBiomas: aviso curto único (não é a taxa oficial do PRODES; nenhuma propriedade rural nem pessoa), "Por bioma" dentro do painel principal e sem o KPI "Estados com alertas" (o mapa já mostra). Mata Atlântica: um só cabeçalho explicando que as duas medidas não se somam.
- Meio ambiente, topo da tela: os três cartões (desmatamento de 2025, biomas monitorados, alertas em 12 meses) ficam numa linha só (`kpiCls:"kpis-3"` no `lacPainel`; no celular a regra de último cartão ímpar em linha cheia, de 520 px, é desligada para eles).
- Painel do MapBiomas: sem totais de área e de alertas no topo nem no título de "Por bioma" (a lista por bioma já mostra cada total). Na Mata Atlântica, sem a frase de contagem: só o gráfico e o cartão do PRODES.
- Meio ambiente: saíram o cartão "Resumo" do fim da tela (o texto genérico de "taxas por 100 mil habitantes" não se aplica a desmatamento) e os botões 5 anos / 1 ano / Todos do gráfico do MapBiomas da Mata Atlântica (`periodo:false`; a série tem 8 anos).
- Meio ambiente: o bloco "Alertas de desmatamento do MapBiomas" saiu da tela do Brasil e da ficha do estado (funções `mbPainel`/`mbCarregar` removidas), e a Mata Atlântica mostra só o PRODES. A rota `GET /alertas-mapbiomas/territorio` e a cópia continuam no backend, mas o site não as usa mais.
- Animais ameaçados: nome popular e foto. A base do MMA põe "Desconhecido" quando não tem o nome: isso agora é falta de dado (vai ao GBIF). `scripts/fauna_fotos.py` busca no GBIF a foto de observação com licença aberta (CC0 ou CC BY 4.0, filtro na própria busca do GBIF), reduz para 200 px em WebP (`app/dados/fauna_fotos/`) e grava autor, licença e link da observação (`app/dados/fauna_fotos.json`). Rota `GET /ambiente/animais/fotos`; cópia: `python -m scripts.fauna_fotos_copia site/dados` (pacote `p/ambiente.json`). Sem foto aberta, a espécie aparece sem foto ("sem foto aberta"), nunca com imagem de outra espécie ou sem licença.
- Fotos CC BY-NC (uso não comercial, com crédito) entraram por decisão do Felipe: `python -m scripts.fauna_fotos --com-nc`. Total: 514 de 1.280 espécies com foto (o restante não tem foto com licença aberta no GBIF). O pacote do Meio ambiente ficou com ~5 MB por causa das fotos (o Artifact aceita 512 arquivos, então elas vão dentro de `p/ambiente.json`).
- Água por município: `scripts/agua_municipios.py` lê a planilha MUNICIPALITIES do arquivo "Múltiplos territórios" do MapBiomas Água (GEOCODE = código IBGE, 5.570 municípios; soma confere com os estados) e grava `app/dados/agua_municipio.json` (2016–2025, hectares). Rota `GET /ambiente/agua/municipios`; cópia no pacote do Meio ambiente (`ambiente_extra_copia`). Na aba Água, o mapa pinta cada município pela superfície de água de 2025 (km², só visual); `lacPainel` aceita `munSem` para o rótulo de "sem dado".

## População e sobrenomes (nov/2026)
- `GET /populacao` (`app/populacao.py`, `app/routers/populacao.py`): Censo 2022 por estado e Brasil, cor ou raça e sexo, em % (SIDRA, tabelas 9605 e 9514). Dados em `app/dados/populacao_censo.json`, gerados por `python -m scripts.populacao_censo`; cópia: `python -m scripts.populacao_copia site/dados` (grava `/populacao` na parte s<N>).
- O Censo 2022 NÃO tem pergunta de ascendência (italiana, francesa, russa, canadense, estadunidense): esses números não existem em base aberta e não são mostrados. "Misoginia" só aparece como divisão por sexo; a base não mede desigualdade de gênero.
- Indígenas: pela cor ou raça declarada (1,23 mi). O critério de pertencimento a povo indígena do IBGE dá número maior; a API traz o aviso.
- Vacinação, mortes e internações na aba vêm de `/saude/painel` (banco do servidor). Não estão na cópia publicada: sem servidor, a tela mostra só o Censo.
- Sobrenomes (`GET /sobrenomes?nome=`, `app/sobrenomes.py`): resumo da Wikipédia em português (páginas "<nome> (sobrenome)", "(família)" ou o próprio nome), com link e licença CC BY-SA 4.0. Só aceita página que fale de sobrenome, apelido ou família; desambiguação não serve. Não é teste genético nem prova de parentesco. Sem origem registrada → 404 (ex.: Barros). Precisa do servidor: não existe na cópia estática.
- Site: `P.populacao` (`#/populacao`, `#/populacao/<UF>`, `#/populacao/sobrenomes`), ícone `populacao`, categoria "População" em `app/categorias.py` (sem coleta própria). Testes: `tests/test_populacao.py`.

## Plantas e fungos ameaçados (nov/2026)
- Aba "Plantas e fungos" no Meio ambiente (`#/ambiente/plantas`, `ambPlantas`). Dados: `scripts/flora_ameacada.py` → `app/dados/flora_ameacada.json` (`GET /ambiente/plantas`; cópia: `python -m scripts.ambiente_extra_copia site/dados`).
- Categoria de risco: lista oficial de 2026 do MMA (flora, Portaria 1.783/2026; fungos de 2026). Bioma, estados, grupo (angiospermas, gimnospermas, pteridófitas, briófitas) e nome comum vêm da base de 2020 só quando a espécie consta nela; sem isso, "Não informado" (nunca estimado). Nome popular faltante: GBIF (`flora_nomes_gbif.json`, `fungos_nomes_gbif.json`).
- A lista oficial não diz quais espécies são árvores; não há filtro de árvore. Líquens e algas não aparecem nestas listas. Sem fotos nesta aba.
- Testes: `tests/test_flora_ameacada.py`.

## Religião: população por estado e organizações religiosas (nov/2026)
- Aba "Religião" em População (`#/populacao/religiao`) e bloco de religião na ficha de cada estado (`#/populacao/<UF>`, `popReligiaoUF`). `GET /religiao` (`app/religiao.py`), dados em `app/dados/religiao.json`, gerados por `python -m scripts.religiao`; cópia: `python -m scripts.religiao_copia site/dados` (grava `/religiao` na parte s<N>).
- Religião: Censo 2022, IBGE tabela 9537, pessoas de 10 anos ou mais (uma religião por pessoa). "Várias religiões" NÃO é medido: o Censo não tem essa pergunta; a API e a tela dizem isso.
- Organizações religiosas: Cadastro Central de Empresas, IBGE tabela 9528, classe CNAE 94.91-0 (unidades locais registradas, 2022 a 2024). Não é a contagem de todas as igrejas (grupos sem registro ficam de fora). A tabela 6450 (2006–2021) não é comparável: em 2021 dá 85.806 e em 2022, 197.594. Por isso não entra na série.
- Diferença de até 2 pessoas entre o total e a soma das religiões em alguns estados (arredondamento do IBGE): a tela avisa.
- Testes: `tests/test_religiao.py`.

## Saúde e trabalho na população (nov/2026)
- Aba "Saúde e trabalho" em População (`#/populacao/saude-trabalho`, `popSaudeTrabalhoTela`). `GET /populacao/extra` (`app/habitantes.py`), dados em `app/dados/habitantes_extra.json`, gerados por `python -m scripts.habitantes_extra`; cópia: `python -m scripts.habitantes_copia site/dados` (parte s<N>).
- Interiorização: Censo 2010 (tabela 1378) e 2022 (tabela 9514), municípios agrupados pelo tamanho que tinham em 2010. O Censo mostra população por cidade, não de onde as pessoas vieram: NÃO é medida de migração. Resultado 2010→2022: cidades de 100 a 500 mil +11,9%; acima de 500 mil +2,5%; até 20 mil +2,6%.
- Depressão: PNS 2013 (tabela 4407), só Brasil: 11,06 milhões de adultos que declaram depressão. Não há porcentagem nem dado por estado nessa tabela (o total com doença crônica vem sem valor no SIDRA). Dado antigo, de 2013.
- Trabalho por aplicativo: PNAD Contínua 2025 (tabela 10482), só Brasil: 1,959 milhão (transporte particular 1,056 mi; entregas 585 mil; serviços gerais 313 mil; táxi 232 mil). Sem detalhe por estado no SIDRA.
- Pedidos de demissão (quem sai das empresas): NÃO está na base; o CAGED guarda desligamento sem motivo nos números do BRASIL+.
- Testes: `tests/test_habitantes_extra.py`.

## Espécies por município e mini-mapa de bioma (22/11/2026)
- Mapas de Animais e Plantas e fungos por MUNICÍPIO: `scripts/especies_municipios.py` (`mapear` liga o município do GADM 4.1 ao código do IBGE pelo ponto interno do polígono → `app/dados/gadm_ibge.json`; `coletar [animais|plantas]` pergunta ao GBIF, uma chamada por espécie da lista do MMA,
  com a faceta `gadmLevel2Gid` — registros com coordenada, sem problema geoespacial, só presença, sem exemplar cultivado nem fóssil —, retoma de onde parou e guarda o cache fora do repositório, `ESPECIES_GBIF_CACHE`; `agregar` grava `app/dados/especies_municipio.json`: por município, quantas espécies
  diferentes por grupo têm ≥ 1 registro, e os 12 municípios com mais espécies por grupo). API `GET /ambiente/especies-municipios`; cópia: `python -m scripts.ambiente_extra_copia site/dados` (chave no pacote `p/ambiente.json`).
- Registros de centroide saem da conta (descobertos em 22/11: São José do Xingu/MT, onde fica o centroide do Brasil, aparecia com 347 plantas): `coletar-centroides` (filtro `distanceFromCentroidInMeters=0,5000` do GBIF, só nos poucos municípios que concentram centroide, `_municipios_de_centroide`) e `coletar-caixa` (caixa em volta de -10,8339/-52,8731, ponto-padrão de um banco de sementes que o GBIF não marca). Desconto por município = o MAIOR dos dois (se sobrepõem). Rodar nesta ordem: coletar → coletar-centroides → coletar-caixa → agregar. Resultado: 890 de 1.280 animais (3.169 municípios) e 3.517 de 3.754 plantas/fungos (3.417 municípios) com registro; o resto não tem registro no GBIF e fica de fora.
- Aviso obrigatório (está na tela e no `metodo`): o GBIF reflete onde há mais observação (cidades, parques, estradas); município sem registro NÃO quer dizer que a espécie não vive lá. Espécie sem chave do GBIF ou sem registro fica fora da conta (nunca estimada). Código no site: `espMapaPinta`/`espMapaLiga(lista,ufIdx,grupoIdx,tipo)`, faixas de números inteiros (`espFaixas`, `espLegenda`, `ESP_ESC`); sem o arquivo, volta ao mapa por estado da base de 2020 do MMA.
- Mini-mapa no seletor de bioma (PRODES): `scripts/bioma_mini.py` desenha o país em cinza e o bioma em azul (`app/dados/bioma_mini.json`, ~14 KB, colado em `BIO_MINI` no site); `<option data-mini="Bioma">` faz a pílula mostrar o desenho depois do nome. Cada município vai inteiro para o bioma dominante: é ícone, não serve para medir área.
- Cuidado ao publicar no Artifact: o repositório NÃO tem o PRODES (`/ambiente`) nem as malhas municipais (`/malhas/<UF>` = 404 no repositório); só o Artifact publicado tem. Nunca publique o `site/dados/p/ambiente.json` do repositório por cima: baixe o do Artifact, acrescente só a chave nova e a registre em `pacotes["p/ambiente.json"].chaves` do manifest (ver `scratchpad/monta_artefato.py` desta sessão). Para testar o mapa municipal localmente, baixe do Artifact as 27 partes `s<N>` com `/malhas/` (+ `g/43f59571.json`) e tire as chaves `/malhas/*` 404 do `p/eleicoes.json` e do manifest local.

## Pesquisas (25/11/2026) — leia `docs/PESQUISAS_FONTES.md`
- Aba "Pesquisas" (`#/pesquisas/<visao|projetos|instituicoes|fontes>`, `P.pesquisas`; janelas `#/pesquisa/<id>` e `#/instituto/<id>` em `DETAIL`): projetos de pesquisa financiados com dinheiro público, com título, pesquisador (só se a fonte publica), instituição que executa, estado, área, datas e valor.
  Fontes ligadas (cinco): **FINEP — ICTs** (`download.finep.gov.br/Contratacao.xlsx`, aba "Projetos Não Reembolsável ICTs": 9.114 projetos de 2002 a 2026, R$ 25,6 bi contratados e R$ 21,1 bi **liberados** — coluna "Valor Pago" = soma do que a FINEP já repassou ao projeto na posição da planilha, 20/11/2026; todos os estados; sem pesquisador), **FINEP — subvenção a empresas** (mesma planilha, abas "Subvenção Direta" 2.104 projetos, R$ 8,4 bi contratados, e "Subv. Descentralizada" 3.165 projetos do Centelha/Tecnova via fundações estaduais — FAPERGS, FAPES, FAPESC, FUNCAP… —, parte da FINEP R$ 479 mi, com `Total Liberado - Finep` e o nome do coordenador que a FINEP publica; grupo 2 = fora de rankings e somas de pesquisa, aparece em Projetos › Empresas; crédito reembolsável não entra), **FAPERJ** (busca pública, 10.197 projetos desde 2007: pesquisador, instituição, programa, título e área; NÃO publica valor — `tipo_valor` "nd", valor nulo; estado RJ pela regra da fundação), **FAPEMIG** (`projetos-contratados.xlsx` + `instituicoescadastradas.xlsx`; 23.445 projetos 2007–2026, R$ 4,13 bi **contratado**, só MG; a planilha de bolsas de cota NÃO entra: são nomes de estudantes) e **INT** (listas anuais de P&D contratados 2022–2025; 130 contratos, valor **pactuado**, dinheiro que o INT recebe do cliente, sem pesquisador).
- Coleta: `python -m scripts.faperj` varre a busca da FAPERJ (POST `busca_resultados.phtml`, `edicao=0`, `pagina=N`, 10 por página até vir vazia, ~17 min com 4 conexões, retomável) e grava `app/dados/faperj_projetos.json`; depois `python -m scripts.pesquisas` baixa as outras fontes, lê esse arquivo e grava `app/dados/pesquisas.json` (listas compactas: `p` = projetos como arrays, `inst`, `areas`, `chamadas`, `modalidades`, `fontes`; colunas em `COLS` de `app/pesquisas.py`). Não passa pelo banco nem pelo robô de coletas; rodar quando a FAPEMIG publicar (trimestral) ou o INT (anual).
  API (`app/pesquisas.py`, `app/routers/pesquisas.py`): `GET /pesquisas/base` (tudo; a tela filtra no navegador, igual no servidor e na cópia estática), `/pesquisas` (filtrada e paginada), `/pesquisas/resumo`, `/pesquisas/instituicoes`, `/pesquisas/instituicao/{id}`, `/pesquisas/projeto/{id}`. Cópia estática: `python -m scripts.pesquisas_copia site/dados` (pacote `p/pesquisas.json`, telas pesquisas/pesquisa/instituto; a base vai comprimida em gzip/base64 — `{"__gz": …}` — e o site descomprime com `DecompressionStream`; ~3,3 MB).
- Regras: valor é do tipo que a fonte diz (contratado ≠ pactuado ≠ pago) e tipos diferentes NUNCA entram na mesma soma; nenhuma fonte aberta informa quanto foi pago nem o andamento científico (a tela diz isso; o único "percentual" é o prazo do contrato decorrido, pelas datas da fonte, rotulado como tal); campo ausente = "não informado", nunca zero.
  Instituição = nome exato normalizado (sem acento e caixa), unido entre fontes (FAPEMIG e FINEP completam sigla/estado/tipo uma da outra); unidades que a FINEP escreve como executor ("UFMG – Instituto de Ciências Exatas", departamentos de Física etc.) ficam como instituições próprias, sem unir por semelhança. A coluna 13 de cada projeto é o grupo: 0 pesquisa, 1 programa da própria FAPEMIG (SEDE), 2 empresa (subvenção FINEP). Percentual liberado = pago ÷ contratado e só existe onde há `pago` (FINEP, as duas fontes; coluna 15 de cada projeto); na subvenção descentralizada o contratado é a "Participação Finep" e o liberado é "Total Liberado - Finep" (o "Valor total" do projeto, com parceiros e empresa, fica em `extra.valor_total`); 5 projetos têm liberado acima do contratado e aparecem como vieram.
  Executora SEDE da FAPEMIG (287 termos e programas, R$ 792 mi, ex.: R$ 70 mi do BDMG) = programa da própria fundação: fica fora de rankings e somas (`institucional`) e só aparece em Projetos › "Termos e programas". Instituição executora ≠ gestora (fundação de apoio, como a FUNDEP). Estado vem do cadastro da própria fonte (INT = RJ, sede). Projetos só se unem entre arquivos do INT quando título, data, valor e cliente são iguais (linhas iguais no mesmo arquivo são registros distintos).
- Nomes de pessoas: só o coordenador que a FAPEMIG publica; sem CPF/e-mail; nunca ligar a outra base ou ao Lattes por nome. O "Gerente de Projeto" que o INT traz em 2022 NÃO é usado.
- Não integrados (ver o inventário): FINEP crédito reembolsável e `Liberacao.xlsx` (desembolsos por data), CAPES custeio e capital (PROAP/PROEX: repasses por programa de pós-graduação, não projetos), EMBRAPII e FAPES (páginas dinâmicas/painéis, sem lista aberta), CNPq (painéis agregados em Tableau/Power BI; `dadosabertos.cnpq.br` reseta a conexão até pelo robô), FAPESP (a Biblioteca Virtual estourou o tempo no robô), as outras fundações (FAPES tem "Resultados de Projetos Apoiados"; FAPEG, FAPEMA, FAPERN, FAPESPA, FAPEMAT, FUNDECT, FAPERGS, FACEPE, FAPESB, Fundação Araucária só têm transparência/editais; FUNCAP, FAPESC, FAPDF, FAPEAM, FAPEAL, FAPESQ, FAPITEC não abriram pelo robô), Portal da Transparência (Favorecidos PJ e Convênios existem como download; o de despesas deu 403 no HEAD) e Transferegov (hosts de dados abertos não resolvem DNS no robô). Diagnóstico pelo robô: `scripts/diag_pesquisas.py` + `diag-pesquisas.yml`. A tela "Fontes e limites" lista o que falta.
- Artifact: o limite é de 512 arquivos e 256 MiB por versão; para abrir a vaga do pacote saiu `dados/revisao.json`; para caber nos 256 MiB saíram 7 arquivos `dados/g/*.json` ÓRFÃOS (03fa5049, 04b76bef, 04fa51dc, 18eb66ce, 1cb9d04e, 1fe4b60e, bbb27bd6: ~4,4 MB que nenhuma parte s<N>, pacote p/* ou index.html referencia; sobram quando uma resposta grande é regravada com outro hash). Antes de apagar `g/` do Artifact, baixe todas as partes e pacotes e varra as referências `g/<hash>.json` (nenhuma tela o lê; o repositório continua com ele). O repositório e o Artifact têm manifestos diferentes. Para publicar, baixe o `dados/manifest.json` do Artifact, acrescente `pacotes["p/pesquisas.json"]` e publique junto com `dados/p/pesquisas.json` (não sobrescreva o manifest do repositório).

## Artistas e famosos (25/11/2026)
- Aba "Artistas e famosos" (`#/famosos/<musicos|atores|dubladores|arquitetos|engenheiros|redes|profissoes>`, `P.famosos`; janela `#/famoso/<Q…>` em `DETAIL`, `P.famoso`; NAV após Prêmios; ícone microfone): brasileiros por profissão, com
  estado de nascimento, gêneros, ocupações, prêmios, obras (mais conhecidas e mais recentes), contas em redes, seguidores e fãs. API (`app/famosos.py`, `app/routers/famosos.py`): `GET /famosos/base` (tudo; a tela filtra no navegador),
  `/famosos/resumo`, `/famosos/pessoa/{Q…}`. Cópia estática: `python -m scripts.famosos_copia site/dados` (pacote `p/famosos.json`, telas famosos/famoso, base em gzip/base64 `{"__gz":…}`, o mesmo `pqDescomprime` de Pesquisas).
- Coleta: `python -m scripts.famosos` (não passa pelo banco nem pelo robô de coletas; `FAMOSOS_CACHE` guarda cada consulta e retoma de onde parou; `--teste`, `--so-lista`). Wikidata SPARQL (User-Agent descritivo, 1,2 s entre consultas, lote dividido ao meio quando estoura o tempo):
  pessoas com `P27 = Brasil` e ocupação (com subclasses, `P279*`) em `GRUPOS` (músico/cantor, ator, dublador, arquiteto, engenheiro, redes: youtuber, influenciador, streamer, blogueiro…) e `PROFS` (humorista, apresentador, esportista, escritor, diretor, modelo, jornalista, chef,
  cientista, dança, artista plástico, empresário; com mínimo de idiomas na Wikipédia para não virar catálogo inteiro); mais todo brasileiro com 1 milhão+ de seguidores registrados que não seja só político (grupo `rede`).
  Estado = ISO 3166-2 do local de nascimento (`P19` → `P131*` → `P300 BR-XX`). Seguidores = `P8687` com data (`P585`) e a REDE pelo qualificador (YouTube P2397, Instagram P2003, X P6552/P2002, TikTok P7085, Facebook P2013, Spotify P1902); vale o mais recente de cada rede.
  Obras: atuação `P161`, voz `P725`, álbuns/singles/músicas `P175` (tipos em `TIPOS_MUSICA`), projetos `P84`/`P287` (arquitetos e engenheiros), obra notável `P800`; "mais conhecidas" = mais idiomas da Wikipédia, "mais recentes" = data (`P577`/`P571`) mais nova.
- Deezer: `https://api.deezer.com/artist/<id>` (`nb_fan`, sem chave, ~0,12 s entre pedidos) SÓ para quem tem o ID do Deezer no Wikidata (`P2722`) — identidade certa, nunca busca por nome (homônimo). Guarda `[fãs, data da leitura, id]`.
- REGRAS: NÃO existe base aberta de HORAS OUVIDAS por artista (Spotify, YouTube Music e Apple Music não publicam; Last.fm e Spotify exigem chave e não dão horas): o ranking de música é por fãs no Deezer ou seguidores com data, e a tela diz isso. Seguidores de redes diferentes NUNCA se somam; o número é do dia
  registrado, não de hoje; campo ausente é "não informado", nunca zero; o estado é o de NASCIMENTO; "atualizações" dos atores foi tratada como trabalhos mais recentes que o Wikidata registra (incompleto). MusicBrainz e pageviews da Wikimedia limitaram (503/429) e não são usados. Sem foto: avatar com iniciais (a Wikimedia não pode ser carregada pelo site publicado).
- Conferido em 25/11/2026 (coleta completa, ~1 h pelo Wikidata, cache reaproveitável): 14.674 pessoas (músicos 4.920, atores 4.517, dubladores 176, arquitetos 403, engenheiros 902, redes 670; profissões: esportistas 2.930, jornalistas 566, cientistas 498, modelos 430, escritores 425, apresentadores 412,
  empresários 303, diretores 273, humoristas 164, dança 114, plásticos 104, chefs 10); 12.804 com estado de nascimento, 675 com fãs no Deezer (topo: Marília Mendonça 14,5 mi, Gusttavo Lima 9,2 mi, Anitta 7,4 mi), 1.633 com seguidores registrados. Arquivo `app/dados/famosos.json` (3,7 MB); pacote `p/famosos.json` 1,1 MB.
  Sem Deezer no Wikidata o músico fica sem número de fãs ("sem esse número na fonte"). Rodar de novo: `python -m scripts.famosos` (cache) e `python -m scripts.famosos_copia site/dados`.
- Artifact: publicado na versão 457 com UM arquivo novo (`dados/p/famosos.json`, 506 de 512 arquivos): baixe o `dados/manifest.json` do Artifact, acrescente `pacotes["p/famosos.json"]` (chaves `/famosos/base` e `/famosos/resumo`, telas `famosos` e `famoso`) e publique junto com o pacote; não use o manifest do repositório.

- **Correção (26/11): o grupo Dubladores usava o código errado** (`Q214917` é dramaturgo: vieram Machado de Assis, Chico Buarque…). O certo é `Q2405480` (ator de voz). `python -m scripts.famosos --dubladores` atualiza só esse grupo no arquivo pronto (sem refazer as consultas): 163 dubladores, 33 com personagem dublado (`P725`: personagem ou obra; só o que o Wikidata registra). A tela escreve "Dublador de X" ou "personagens não informados no Wikidata".
- **Fotos (26/11)**: `python -m scripts.famosos_fotos` (imagem principal `P18` do Wikidata → arquivo do Wikimedia Commons; miniatura de 120 px pela API do Commons, cortada em quadrado de 96 px WebP; do alto quando é retrato em pé) grava `app/dados/famosos_fotos/<Q>.webp` e `app/dados/famosos_fotos.json` (`{Q: [autor, licença, link da licença, página do arquivo]}`).
  Só entra foto com licença livre legível no Commons (`LIC_OK`: CC0, CC BY, CC BY-SA, domínio público); sem licença ou sem autor legível não entra / mostra "autor não informado". 3.278 fotos (de 7.462 pessoas com imagem no Wikidata; escolhidas por `LIMITES`: as mais conhecidas de cada grupo): domínio público 688, CC BY 2.0 656, CC BY-SA 4.0 484, CC BY 3.0 416… O Commons limita a API por IP (429 com espera de ~40 s): ritmo lento nos metadados (6 s) e 6 conexões nas miniaturas, retomável.
  Tela: foto quadrada ao lado do nome com anos (nasceu em X / X – Y), local, ocupações, gêneros e uma linha de destaque que depende da aba (`fmDestaque`: dublador de quê, principais obras de arquitetos e engenheiros, mais conhecido por…); crédito no `title` da foto, no perfil ("Foto: autor · licença · Wikimedia Commons", com links) e no painel "Créditos das fotos" de cada aba.
- Entrega das fotos: `GET /famosos/fotos/{0..4}` (servidor: base64 por foto) e, na cópia estática, UMA FOLHA de miniaturas por arquivo (`p/famosos-fotos-N.webp`, 32 colunas) + `p/famosos-fotos-N.json` com `__sprite` e `{Q: [posição, autor, licença, link, página]}` (o cliente usa `background-position` em %). O arquivo de cada pessoa (`ft`) vem de `app/famosos.py::arquivo_da_foto` (0 músicos, 1 atores, 2 redes, 3 dubladores/arquitetos/engenheiros, 4 demais) e só é baixado quando a tela precisa.
- **Artifact (26/11, versão 458)**: o total estava a ~1,5 MB do teto de 256 MiB (sem arquivos `g/` órfãos: varredura de todas as partes, pacotes e da página). As folhas (5,1 MB) NÃO entram na versão: sobem como **assets** (`publish` com `asset: true` e `file_paths`; vira `/_blob/<id>`; a capacidade `assets` já está declarada) e o `url` de `__sprite` nos pacotes publicados aponta para esse endereço (no repositório fica `dados/p/famosos-fotos-N.webp`). Para republicar: refaça `famosos_copia`, suba as folhas de novo (ou reaproveite os ids se não mudaram), troque o `url` dos 5 JSON e publique com o manifest BAIXADO do Artifact (+ os 5 pacotes).
  Ids atuais: 0 `a1ee368d…`, 1 `1bd11b64…`, 2 `7cc5a86e…`, 3 `3c000418…`, 4 `5f91b76a…`. A versão tem 511 de 512 arquivos.

## Multas e penalidades (16/12/2026)
- Aba "Multas e penalidades" (`#/multas/<visao|energia|ferrovias|financeiro|rodovias|pesquisar|fontes>`, `P.multas`; janela `#/multaempresa/<i>` em `DETAIL`, `P.multaempresa`; NAV após Escândalos e crimes; ícone de recibo): multas que agências aplicam a EMPRESAS reguladas. API (`app/multas.py`, `app/routers/multas.py`):
  `GET /multas/resumo` (números e maiores de cada fonte; a Visão geral, Rodovias e Fontes só usam isso), `/multas/base` (tudo, em listas; as demais abas filtram no navegador) e `/multas/empresa/{i}`. Cópia estática: `python -m scripts.multas_copia site/dados` (pacote `p/multas.json`,
  telas multas/multaempresa, base em gzip/base64 colunar `{"__gz":…}` lida por `pqDescomprime`/`mlBase`; ~314 KB).
- Coleta: `python -m scripts.multas` (sem banco e fora do robô de coletas; `MULTAS_CACHE` guarda os arquivos baixados; `--so-resumo`) → `app/dados/multas.json` (1,4 MB). Fontes (todas abertas e alcançáveis daqui em 16/12/2026):
  **ANEEL** `auto-infracao.csv` (CKAN `dadosabertos.aneel.gov.br`, 1.639 autos de PJ; valor lançado `VlrPenalidade`, depois da decisão = `VlrMultaAposDiretoria` senão `VlrMultaAposJuizo`; ANEEL e agências estaduais; R$ 3,79 bi lançados, 306 autos com valor depois da decisão: R$ 1,61 bi → R$ 1,41 bi);
  **ANTT ferrovias** `controle-de-penalidades-aplicadas` (`dados.antt.gov.br`, CSV cp1252 com ';', 2.587 autos de 18 concessionárias pela SIGLA, sem CNPJ; 1ª e 2ª instância, pagamento e situação; valor final = 2ª instância se manteve multa, 0 se cancelou/virou advertência, senão a 1ª; R$ 899 mi na 1ª, R$ 713 mi depois do recurso, R$ 196 mi pagos, 964 judicializados, R$ 125 mi cancelados na 2ª);
  **Banco Central** API Olinda `Gepad_QuadroPenalidades/QuadroGeralProcessoAdministrativoSancionador` (17.321 linhas; só CNPJ = 3.813 processos de 2.591 empresas, `(PAS, CNPJ)` repetido conta uma vez; R$ 906 mi de valor final; multa paga R$ 122 mi, transferida para cobrança R$ 468 mi; o BC informa a situação, não o valor recebido);
  **ANTT rodoviária** SIFAMA passageiros e cargas 2018–2026 (só contagens por tipo, UF e mês: 1,42 mi de autos; sem empresa nem valor; os totais por ano oscilam muito e a tela avisa).
- REGRAS: só pessoa jurídica (CPF nunca entra); o valor é do tipo que a fonte diz (lançado, depois da decisão, pago) e NUNCA se soma entre fontes; valor ausente = "não informado"; multa aplicada ≠ paga (a tela repete isso e o aviso de que aparecer numa lista não indica irregularidade atual); sigla da concessionária da ANTT NÃO é expandida (não há fonte).
  Multas contratuais por atraso de obra NÃO têm base aberta (PNCP/ObrasGov não publicam). Reportagens citadas na tela (Poder360, Agência iNFRA) falam de auditoria do TCU sobre o que as agências recebem das multas; só os links, nenhum número tirado delas.
- Não integrados (ver `FONTES_FALTANDO` em `app/multas.py`; ANAC, ANS e ANP entraram na expansão abaixo): Anatel (PADO: sem arquivo aberto com empresa e valor), ANTAQ, ANA, CVM (o `processo_sancionador.zip` não traz valor de multa). As multas da CGU (CEIS/CNEP) e do IBAMA continuam nas abas Empresas punidas e Meio ambiente.
- Artifact: o limite de 511 arquivos estava cheio (famosos); o `dados/p/catastrofes.json` (48 bytes, aponta para um `g/` que nem existe) foi removido para abrir a vaga do `p/multas.json`. Para republicar: baixe o manifest do Artifact, acrescente `pacotes["p/multas.json"]` (chaves `/multas/base` e `/multas/resumo`, telas `multas` e `multaempresa`).
- Testes: `tests/test_multas.py` (9).

## Reforma tributária (16/12/2026)
- Expansão (16/12/2026): mais três fontes na mesma aba, com abas próprias `#/multas/aeroportos` (ANAC), `#/multas/saude` (ANS) e `#/multas/combustiveis` (ANP); `scripts/multas.py` (`ler_anac`, `ler_ans`, `ler_anp`, `baixar_anp`, `montar(anac=, ans=, anp=)`); `app/multas.py` (`AVISO`, `FONTES_FALTANDO`, `resumo()` e `_top()` das três). Site: `mlSetor` (genérica) + `mlAeroportos`/`mlSaude`/`mlCombustiveis`; `ML_SETOR`, `ML_ABA_DE`; ficha `P.multaempresa` com colunas próprias das três.
  * ANAC: CSV em `sistemas.anac.gov.br` (207 processos, 12 concessionárias); "R$ 10,608,000.00" (vírgula de milhar, ponto decimal), N/A = sem valor. Sem CNPJ; sem pagamento.
  * ANS: CSV latin-1 com ';' (111.418 processos, 2.289 operadoras com CNPJ). O campo de pagamento (VL_PAGO_A_VISTA_ANS / VL_PARCELAS_ANS_PAGAS) dá mais que a multa em ~20 mil processos: NÃO é somado nem mostrado. Processos arquivados ficam fora do total de valor (`valor_arquivados` separado). Base com competência de março/2025: 2025 vem incompleto (avisado).
  * ANP: uma planilha por período (2016a2019, 2020, 2022–2025); cabeçalho depois de linhas de aviso; 2023 e 2025 são cp850 (não cp1252); só CNPJ de 14 dígitos (CPF fora); 30.683 multas de 18.913 empresas; "Valor Total Pago" é o que a ANP informa.
  * Anatel continua em `FONTES_FALTANDO` (sem arquivo aberto com empresa e valor). ANTAQ, ANA e CVM também ficaram de fora (ver a lista).
  * Tamanho: `app/dados/multas.json` ~14,5 MB (era 1,4 MB) e `p/multas.json` 3,1 MB comprimido (era ~0,3 MB): vêm das 111 mil linhas da ANS. Refazer: `python -m scripts.multas` e `python -m scripts.multas_copia site/dados`.
  * Artifact (v462, 16/12): o limite é de 256 MiB e a versão completa passou dele. Publicado um pacote REDUZIDO: aneel/ferro/bcb e ANAC completos; ANS com resumos e sem linhas de processo; ANP com resumos e sem empresas nem linhas (`ents` do fim, as da ANP, tirados). As telas avisam "não está nesta cópia". O arquivo do repositório (`site/dados/p/multas.json`) segue completo. Para publicar a completa, abrir espaço no Artifact (ex.: os pacotes `el-*` antigos) ou aceitar a versão reduzida.
- Aba "Reforma tributária" (`#/reforma/<visao|aliquotas|calendario|leis|obrigacoes|impostos>`, `P.reforma`; NAV após Multas; ícone de porcentagem): guia CURADO em `app/dados/reforma_tributaria.json`, gerado por `python -m scripts.gera_reforma_dados`
  (a lista fica no próprio script, com a fonte de cada item). `GET /reforma-tributaria` (`app/reforma_tributaria.py`): item sem link `https://` de fonte é descartado ao carregar. Cópia estática: `python -m scripts.reforma_copia site/dados` grava a chave `/reforma-tributaria`
  DENTRO de `p/geral.json` (sem arquivo novo) e registra no manifest. Testes: `tests/test_reforma_tributaria.py`.
- Conteúdo conferido em 16/12/2026 nos textos oficiais: EC 132/2023 (ADCT 125–129), LC 214/2025 (alíquotas de referência art. 18; reduções de 60% art. 128 e 30% art. 127; alíquota zero arts. 143–164; cashback arts. 112–124; Simples art. 41/47; documento fiscal art. 60), LC 227/2026 (Comitê Gestor do IBS, penalidades),
  MP 1.399/2026 (alíquotas do Imposto Seletivo de 2027, efeitos em 2/2/2027; ainda precisa ser votada), Lei 15.270/2025 (IR), resolução do Senado da CBS de 2027 = 10,5% (aprovada 9/12/2026, aguarda promulgação; TCU calculara 11,3%), cronograma de documentos fiscais da Receita (19/11/2026).
- NÃO afirmar: data do split payment (a Receita não publica; fica em "O que ainda não está definido"), CBS de 2028+ e IBS (ainda serão fixados pelo Senado), arrecadação de CBS/IBS (não existe fonte oficial; o monitor está em Indicadores). Não há estimativa própria de valores: as citadas são do governo e do TCU, com a fonte.
  A aba "Todos os impostos" junta `IMP_GRUPOS` (alíquotas de 2026, conferidas em 29/10/2026) com o destino de cada tributo na reforma. Ao mudar a lei (nova resolução, MP votada, PL do IS de 2028), edite o script e regere o JSON e a cópia.
- Artifact: a chave vai dentro do `p/geral.json` do Artifact (baixe o dele, acrescente a chave e a registre em `pacotes["p/geral.json"].chaves` do manifest do Artifact); a versão estava em 511/511 arquivos.
- Catástrofes no Artifact (16/12): faltava `g/1206d009.json`; foi publicada uma versão leve (420 KB, fotos a 640 px) e removidos `contadores_externos.json` (vencido) e `p/catastrofes.json` (vazio). O arquivo do repositório (731 KB) segue intacto.

## Roubos e furtos (17/12/2026)
- Aba "Roubos e furtos" (`#/roubos/<visao|temporadas|sp|rj|fontes>`, `P.roubos`; NAV após Segurança Pública). Dados: `app/dados/crimes_patrimonio.json`, gerado por `python -m scripts.crimes_patrimonio --dir <pasta> --baixar` (baixa ~800 MB de SP, Sinesp e ISP; `--anos-sp`, `--anos-sinesp`). Leitura: `app/roubos.py` (`base()`, `resumo()`), rotas `GET /roubos/base` e `/roubos/resumo` (`app/routers/roubos.py`). Cópia: `python -m scripts.roubos_copia site/dados` (pacote `p/roubos.json`). Testes: `tests/test_roubos.py`.
- Três bases, sem somar entre elas: **Sinesp VDE** (Brasil, por ESTADO e mês, 2019 e 2021–2025; roubo e furto de veículo, roubo de carga; só abrangência "Estadual"; para veículo o município vem "não informado" nos anos 2021–2025, então não há ranking municipal de veículo no Brasil; 2018 e 2020 não baixaram com arquivo válido); **SSP-SP** (`SPDadosCriminais_AAAA.xlsx`, boletins 2022–2025: município, mês, horário, tipo de local, bairro e rua sem número); **ISP-RJ** (`BaseDPEvolucaoMensalCisp.csv`, município e mês desde 2018: roubo de celular, furto de celular, veículos recuperados).
- Confirmado: Sinesp SP 2025 roubo de veículo = 25.024 = SSP-SP. ISP-RJ 2025 roubo de veículo = 25.235.
- Não existe na base aberta: marca ou modelo de carro roubado (o ranking do Susep IVR tem modelo; ainda não integrado), marca ou modelo de celular, celular separado em SP (cai em "roubo: outros"), veículos recuperados fora do RJ.
- Horário: só ~4% dos boletins de roubo de veículo em SP trazem o horário. A tela diz isso.
- Temporada (índice por mês, média dos anos completos): SP roubo de veículo fica +16% acima da média do ano em dezembro; Brasil +5% em dezembro; RJ roubo de celular −5% em dezembro. Não há "+30% no fim do ano" nessas bases.
- Regras: UF sem os 12 meses do ano fica "não informado" (nunca soma parcial); município com menos de 100 registros fica fora dos rankings de taxa; taxas por 100 mil usam a população do Censo 2022.

## Artefato mais leve (17/12/2026)
- `python3 -I scripts/enxugar_artefato.py <pasta_baixada> [--midia <pasta>] [--aplicar]` limpa uma cópia BAIXADA do Artifact (não a do repositório): tira das partes s<N> as chaves que já estão em pacote sem `telas`
  (o site lê o pacote primeiro), apaga as respostas que nenhuma tela pede (`NAO_USADAS`: /ocorrencias, /caged, /acidentes-rodovias, /escandalos-fila, /fidelidade, /doadores, /diarios-oficiais, /empresas-setores) e os `g/` só delas,
  embute as imagens de `midia/premios/*.webp` na resposta `/premios` (data URI; o site usa `prmSrc`) e tira do manifest os campos que o site não lê (contagem, consultas, bytes). Grava `enxugar_relatorio.json`.
- Rodada de 17/12 (v463/v464): −2,2 MB de dados, 36 arquivos a menos (511 → 476 com o pacote `p/roubos.json`); 37 telas comparadas antes/depois no navegador com o mesmo texto e as mesmas imagens. Código morto tirado do site (`fmMetricaBase`, `deterMensal`, `lacKm2`, `mlVC`).
- O resto do peso está em uso: eleições (~35 MB nas partes + pacotes `el-*`), fotos (~44 MB) e parlamentares (~19 MB). Os JSON já são compactos.

## Calculadora de impostos (18/12/2026)
- Aba "Calculadora de impostos" em Reforma tributária (`#/reforma/calculadora`, `rfCalculadora`, `ctCalcular`; bloco "Calculadora de impostos" do script do site). O cálculo roda no navegador (funciona na cópia estática), ano a ano de 2026 a 2033
  (padrão: o próximo ano/2027; só anos do presente em diante, com a etiqueta "entra daqui X"). Tipos: CPF sem CNPJ (nanoempreendedor), CPF com CNPJ ("CNPJ técnico" = CNPJ da Pessoa Física com Atividade Econômica, PFAE, obrigatório desde 1º/1/2027
  para PF contribuinte de CBS/IBS, Decreto 13.075/2026), MEI, Simples e lucro presumido; 13 atividades (anexo do Simples, Fator R, presunção do presumido, ICMS ou ISS, redução de CBS/IBS de 30/40/60%). Mostra cada imposto (% e R$ por mês),
  o total, os limites (MEI 81 mil → 110 mil em 2027 → 140 mil em 2028, LC 238/2026; nanoempreendedor = 50% do limite do MEI; Simples 4,8 mi; presumido 78 mi), avisos, comparação entre os tipos e a linha do tempo.
- Dados: `scripts/gera_calculadora_tributos.py [--receita]` → `app/dados/calculadora_tributos.json` (cada regra com fonte; o que não foi fixado = null e o total fica "incompleto": CBS de 2028+, IBS de 2029+). Tabelas do Simples: `python -m scripts.simples_anexos <lc123.md> <lc214.md>`
  (texto do Planalto em Markdown, por um leitor de página: o Planalto barra o curl) → `app/dados/simples_anexos.json`: 2026 = LC 123; 2027 a 2033 = Anexos XVIII a XXII da LC 214 (redação da LC 227), que trocam PIS/Cofins por CBS no DAS e passam ICMS/ISS para o IBS de 2029 a 2033
  (a redação que aparece por último no texto vale; a soma de cada faixa é conferida). Teto do ISS no DAS (nota dos Anexos III e IV): o que passa vai proporcionalmente aos outros tributos.
- Sem número inventado: salário mínimo de 2027 sem decreto (campo editável, padrão R$ 1.621); split payment SEM data oficial (não é "2027→2028"); tabela do IR de 2026 repetida nos anos seguintes (avisado). ISS do autônomo (fixo por município) fica fora do total.
- Receita Federal: calculadora oficial da CBS/IBS é código aberto (github.com/ReceitaFederal/calculadora-rtc-regime-regular e calculadora-rtc-simples-nacional, MIT) com versão on-line de testes (`piloto-cbs.tributos.gov.br/.../api/calculadora`, base de homologação;
  responde às vezes vazio → 3 tentativas). API: `GET /tributos/calculadora`, `GET /tributos/receita/aliquotas?data=&uf=&municipio=` (dados abertos, cache 1 h) e `POST /tributos/receita/regime-geral` (repasse do cálculo por item, até 50 itens, nada guardado; limite das rotas pesadas).
  `RECEITA_CALC_URL` troca para o programa da Receita no PC (`http://127.0.0.1:8080/api/calculadora`). No site com servidor, PFAE/presumido em 2027 têm o botão "Conferir a CBS e o IBS na calculadora oficial da Receita" (cClassTrib 000001, NBS 122011200, alíquotas da simulação).
  Para 2028+ a base da Receita repete números provisórios: a calculadora só usa alíquota fixada em lei ou resolução.
- Cópia: `python -m scripts.reforma_copia site/dados` grava `/reforma-tributaria` e `/tributos/calculadora` em `p/geral.json`. Artifact v465: a chave foi acrescentada ao `p/geral.json` baixado do Artifact (manifest do Artifact). Testes: `tests/test_calculadora_tributos.py`.
- Corrigido no mesmo dia: `mlResumo` (Multas › Visão geral) pedia `/roubos/base` no lugar de `/multas/resumo` (sobra da edição de Roubos).

## Busca por profissão na calculadora (18/12/2026)
- Na Calculadora de impostos a pessoa escreve a profissão ("costureira", "engenheiro civil", "lava rápido", "food truck") e a calculadora acha a atividade, o CNAE e se pode ser MEI. Sem IA paga: busca própria no navegador (`ctBuscar` em `site/index.html`: sem acento, ignora "sou/trabalho com", palavras parecidas casam — costureira = costureiro —, `CT_SIN` troca revendedor por comerciante; vale também na cópia estática).
- Catálogo `app/dados/ocupacoes_tributos.json` (`python -m scripts.ocupacoes_calc`, ~1.790 itens, `GET /tributos/ocupacoes`; na cópia, chave `/tributos/ocupacoes` comprimida em `p/geral.json`): (m) 470 ocupações permitidas ao MEI do Anexo XI da Resolução CGSN 140 (`scripts/ocupacoes_mei.py` lê o texto do PDF da Receita → `app/dados/ocupacoes_mei.json`; MEI comércio/serviço/ambos pelas colunas ISS e ICMS da própria tabela; Tabela B = caminhoneiro), (c) as 1.261 subclasses da CNAE 2.3 do IBGE (API `servicodados.ibge.gov.br/api/v2/cnae/subclasses`; fora bancos, seguros, administração pública, associações), (p) 57 profissões comuns que não são MEI, cada uma ligada a uma subclasse que o programa confere (recusa código que não existe). `APELIDOS` só ajudam a achar a ocupação oficial.
- A atividade da calculadora vem da divisão da CNAE (`atividade_da`): é aproximação do anexo do Simples (a tela avisa para confirmar com o contador). Duas atividades novas: `limpeza_vigilancia` (Anexo IV) e `profissional` (Anexo V/III). Escolher a profissão troca o ramo; mexer no ramo solta a profissão (`st.ocup`). MEI "ambos" paga ICMS e ISS fixos.
- Corrigido junto: `ctNum` lia "55.000" como 55 (ponto de milhar sem vírgula).
- Para refazer: baixe o CNAE (`python -m scripts.ocupacoes_calc`) e rode `python -m scripts.reforma_copia site/dados`. Testes: `tests/test_calculadora_tributos.py` (15).
- Modo simples (18/12/2026): a tela abre só com o campo da profissão e o faturamento; o tipo de contribuinte é escolhido sozinho (`st.auto`: entre os possíveis, o de menor imposto; MEI fora do limite ou não permitido sai) e o resto (tipo, ramo, ano, compras, folha, estado, ISS, salário mínimo) fica em "Ajustar detalhes" (`#ctAdv`). Só calcula depois de escolher profissão ou ramo (`st.ocup`/`st.ramoManual`); clicar num tipo desliga o automático ("Voltar ao automático").


## Calculadora: lucro real e empresa grande (18/12/2026)
- Novo tipo "Empresa no lucro real" (`real` em `perfis`; bloco `real` em `app/dados/calculadora_tributos.json`, gerado por `scripts/gera_calculadora_tributos.py`): até 2026 PIS 1,65% e Cofins 7,6% não cumulativos sobre faturamento menos compras (Leis 10.637 e 10.833); de 2027, CBS/IBS e ICMS/ISS como no presumido; IRPJ 15% (+10% sobre o lucro acima de R$ 20 mil/mês) e CSLL 9% sobre o LUCRO que a pessoa informa (campo "Lucro da empresa, % do faturamento", `st.margem`, visível no presumido e no real); encargos da folha iguais aos do presumido.
- Sem lucro informado, IRPJ e CSLL ficam "informe o lucro" (valor nulo, total marcado incompleto), nunca zero. `pula` (retorno de `ctCalcular`): o real só entra na escolha automática e na comparação quando há lucro informado ou quando é obrigatório (faturamento acima de R$ 78 mi/ano); CPF e CPF com CNPJ também saem da escolha automática acima do limite do Simples (R$ 4,8 mi/ano), com aviso de que a atividade deixa de ser prática como pessoa física.
- Não calculado: compensação de prejuízo fiscal (só avisa o limite de 30%), regimes especiais, lucro real trimestral × anual, créditos por tipo de despesa (a conta usa "compras" inteiras como crédito).

## V2 do site (23/12/2026) — versão separada, REJEITADA pelo Felipe (ficou estranha e sem a originalidade); só os dados corrigidos dela seguem na V3
- Pedido do Felipe: refazer o site num artefato à parte para avaliar antes de levar ao original. Código em `site-v2/`, programas em `scripts/v2/`, testes em `tests/test_v2_dados.py` e `scripts/v2/telas/*.js`. `site/` e o artefato original
  ("Dados BRASIL+") NÃO são tocados por nada disso. Artefato da V2: "BRASIL+ V2" (`https://claude.ai/artifact/D2YXGb4q3icxph1FG18wnY`, slug `6164d56f-b117-41e9-8f0b-d1fa756074e1`; próximas versões grandes: V3 em outro artefato).
- Leia antes de mexer: `site-v2/docs/ARQUITETURA.md` (pastas, caminho do dado, comandos), `BRASIL_MAIS_ROADMAP.md` (o que está pronto, parcial ou depende de chave), `AUDITORIA_DADOS.md` e `FONTES_E_METODOLOGIAS.md` (os dois últimos são
  gerados por `python3 -m scripts.v2.documentos`; não edite à mão).
- Mudança pequena de tela: edite `site-v2/js` ou `site-v2/css/v2.css`, copie para a pasta montada e suba só o arquivo alterado (`publish_files` com `slug` e `base_version`; o resto fica). Mudança de dado: `scripts.v2.gerar` → `montar_v2` → subir.
  A montagem final (472 arquivos, 128 MB, comprimida) não vai para o repositório: refaz-se com a cópia baixada do artefato original.
- Regras próprias: CPF nunca entra (`scripts/v2/cpf.py`; o original ainda tem CPF em nomes de MEI e em notas da cota); contrato com valor impossível para a cidade aparece com "valor a conferir" e fica fora de somas e rankings;
  toda mudança de número entra em `conferencia.json` (`mudancas`); presidente, governador e prefeito mostram "o que aconteceu no período", nunca "o que ele causou".
- **Defeito a corrigir no original antes de coletar a cota de novo:** os arquivos da Câmara de dez/2026 trazem `vlrLiquido` com o sinal trocado em ~75% das notas; `app/collectors/camara.py` (linhas 140–158) gravaria negativos. A regra certa está em `valor_cota` (`scripts/v2/gerar_empresas.py`).

## V3 do site (24/12/2026) — a que vale para avaliar; o original e a V2 não mudam
- Pedido do Felipe: "minimalismo e simplicidade, mas muito bem explicado; bater o olho e entender"; as categorias do menu ficam **como no original**. Por isso a V3 parte do original (mesma cara, mesmo menu, mesmas telas), sem nenhuma tela nova da V2,
  sobre os dados corrigidos. Artefato "BRASIL+ V3": `https://claude.ai/artifact/R6UompJxjHWVATfv2cAbGP`, slug `c31f2ed9-a308-42d5-833d-159ad88b42bc` (323 arquivos, 112 MB). Se ele aprovar, a V3 vira a base para levar ao original.
- Código em `site-v3/` (o original separado em `js/` e `css/`; `20-capa.js` = Início, `21-clareza.js` = frase de cada tela e "ler mais"; `css/v3.css` = o que muda no visual). Montar: `python3 -m scripts.v3.montar_v3 <pasta montada da V2> <saida> [--so-pagina]`
  (a pasta da V2 vem de `scripts/v2/montar_v2.py`; a página final é UM `index.html` com tudo dentro). Mudança só de tela: `--so-pagina` e suba só o `index.html` (`publish_files` com `slug` e `base_version`).
- Regras de clareza (seguir em toda tela nova): (1) uma frase no topo com a resposta principal em palavras comuns, calculada dos dados na hora (`FRASE` em `21-clareza.js`); sem dado, sem frase; (2) no máximo 3 ou 4 números em destaque, com nome do dia a dia
  ("Já gastou", "Voltou de cada R$ 1 pago"), nunca o termo técnico sozinho; (3) nota longa fica em 2 linhas com "ler mais", menos presunção de inocência e "não indica irregularidade", que ficam sempre inteiras; (4) nada repetido na mesma tela.
- `scripts/v3/dados_v3.py` conserta os dados ao montar (cada conserto está explicado no topo do arquivo): CPF de fornecedor pessoa física sai; respostas de erro que escondiam as boas saem; composição dos partidos recontada (513 deputados, 81 senadores);
  bancada de cada estado só com quem está no cargo; acidentes por estado da PRF (`site-v3/dados/rodovias.json`, de `scripts/v3/rodovias.py`). O original ainda tem esses defeitos, mais: "inscrições abertas" e "próximos shows" calculados na data da coleta (a V3 usa a data de hoje),
  eleições abrindo no 1º turno, botão Eleições da ficha do estado sem conteúdo.
- Falta: lista de obras de GO, DF, SC, RS, PR, MS e MT (o ObrasGov recusa o acesso daqui; a tela diz que não foi coletada).
- Testes: `tests/test_v3_dados.py` e `node scripts/v3/telas/uso.js <endereço da V3> [endereço do original]` (27 conferências: menu igual ao original, eleições, filtros, buscas, celular).
