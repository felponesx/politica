# Arquitetura da V2

A V2 é uma versão separada do site. O original (`site/` e o artefato dele) não é lido em tempo de execução nem alterado por nenhum programa daqui.

## Pastas

| Pasta | O que é |
|---|---|
| `site-v2/index.html` | só a estrutura da página; o código saiu para arquivos |
| `site-v2/css/base.css` | estilo herdado do original |
| `site-v2/css/v2.css` | linguagem visual da V2; tudo o que é novo ou foi redesenhado |
| `site-v2/js/01…14` | o código do original, dividido por assunto, com correções |
| `site-v2/js/15-nucleo.js` | peças comuns da V2: leitura da base, formatos, gráficos, mapas, busca, exportação, "de onde vem" |
| `site-v2/js/20…26` | telas novas: início, mapa e comparador, dinheiro, investigação, município e governos, fontes, assistente |
| `site-v2/js/99-partida.js` | liga a página depois que tudo carregou |
| `site-v2/dados/v2/` | base nova da V2 (indicadores, municípios, órgãos, empresas, emendas Pix, governos, fontes, conferência) |
| `scripts/v2/` | coleta, auditoria, geração da base, montagem e testes de tela |
| `site-v2/docs/` | estes documentos |

Não há framework nem etapa de compilação: são arquivos simples, na ordem do `index.html`. Nenhuma dependência nova foi criada.

## Como o dado chega na tela

1. A cópia dos dados do original (somente leitura) é a base.
2. `scripts/v2/coletar.py` lê de novo, nas fontes, o que estava faltando, errado ou velho.
3. `scripts/v2/aplicar_copia.py` junta as correções e registra cada mudança de valor.
4. `scripts/v2/gerar.py` monta `site-v2/dados/v2`.
5. `scripts/v2/montar_v2.py` monta a pasta final: aplica as correções, tira CPF, redistribui as consultas em 96 partes e comprime tudo.
6. No navegador, `snapGet` (`04-dados.js`) busca só a parte que a tela pede; `v2Ler` (`15-nucleo.js`) busca os arquivos da base nova. Os dois guardam em memória o que já leram.

Arquivo comprimido: `{"__z": "<gzip em base64>"}`. O navegador abre com `DecompressionStream`; em aparelho antigo entra o descompactador próprio (`inflar`), testado contra o oficial.

## Regras do código

- Cada bloco da tela carrega sozinho (`bloco`). Se uma consulta falha, só aquele bloco mostra o erro, com o botão de tentar de novo.
- Todo número novo tem `procede` ou `sobreInd`: o que é, período, fonte, link, classe, método e limite.
- `null` é "sem dado". Nunca troque por zero.
- Gráfico: linha para tempo, barra para comparar, barra dividida para composição, pontos para relação. As roscas do original viraram barra dividida.
- Até 6 séries por gráfico, com cores conferidas para daltonismo nos dois temas.
- Texto vindo de fonte ou de pessoa passa por `esc`; endereço, por `esu`.
- `alert`, `confirm` e `print` não funcionam em página incorporada: use `toast`, `confirmar` e a exportação.

## Como rodar

```bash
# pastas: COPIA = cópia baixada do artefato original; CACHE = onde ficam as coletas; TRAB = pasta de trabalho
python3 -m scripts.v2.coletar <tarefa> CACHE           # especiais, dca, transferencias, idhm, comex, series, economia
python3 -m scripts.v2.fontes CACHE                     # confere se cada endereço responde e guarda o histórico
python3 -m scripts.v2.auditar COPIA TRAB/aud.json      # procura problemas na cópia
python3 -m scripts.v2.aplicar_copia COPIA TRAB/novos TRAB/ultimos TRAB/novos_aplicar.jsonx
python3 -m scripts.v2.gerar COPIA CACHE site-v2/dados/v2 empresas extra indicadores
python3 -m scripts.v2.montar_v2 COPIA TRAB/novos_aplicar.jsonx TRAB/ultimos SAIDA --partes 96
python3 -m scripts.v2.documentos                       # refaz fontes e auditoria a partir da base
python3 -m http.server 8772 --directory SAIDA          # abrir no navegador
```

## Como testar

```bash
rm -f teste.db; DATABASE_URL=sqlite:///./teste.db python3 -m pytest tests/test_v2_dados.py
node scripts/v2/telas/varredura.js http://localhost:8772/ pc 1200 $(cat scripts/v2/telas/rotas.txt)   # ou "cel"
node scripts/v2/telas/uso.js http://localhost:8772/                                                   # 15 ações em 4 aparelhos
node scripts/v2/telas/perguntas.js http://localhost:8772/                                             # assistente
```

## Segurança e privacidade

- Nenhuma chave no código nem na base; o teste procura.
- CPF é retirado na gravação e na montagem. Conta bancária das emendas Pix não é copiada.
- O que a pessoa acompanha fica só no navegador dela.
- Investigação, denúncia e condenação são coisas diferentes nas telas, e alerta automático nunca é apresentado como irregularidade.

## Para levar a V2 ao original

1. Guarde uma cópia do artefato original e do repositório.
2. Corrija antes o sinal da cota da Câmara em `app/collectors/camara.py` (ver `AUDITORIA_DADOS.md`).
3. Troque `site/` pelo conteúdo de `site-v2/` e aponte `scripts/exportar_snapshot.py` para gerar também `dados/v2`.
4. Atualize os testes que leem `site/index.html` em um arquivo só (menu, cores, leitura de categorias em `app/categorias.py`).
