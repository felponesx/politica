"""Gera site-v2/docs/FONTES_E_METODOLOGIAS.md e AUDITORIA_DADOS.md a partir da própria base da V2, para o documento nunca dizer outra coisa que o site.

    python3 -m scripts.v2.documentos
"""
from __future__ import annotations

import base64
import gzip
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2] / "site-v2"


def le(nome: str):
    d = json.loads((RAIZ / "dados" / "v2" / f"{nome}.json").read_text("utf-8"))
    return json.loads(gzip.decompress(base64.b64decode(d["__gz"]))) if "__gz" in d else d


def cel(x) -> str:
    return str("" if x is None else x).replace("|", "/").replace("\n", " ").strip()


def tabela(cab: list[str], linhas) -> str:
    return "\n".join(["| " + " | ".join(cab) + " |", "|" + "---|" * len(cab), *("| " + " | ".join(cel(c) for c in l) + " |" for l in linhas)])


def dia(x) -> str:
    x = str(x or "")
    return f"{x[8:10]}/{x[5:7]}/{x[:4]}" if len(x) >= 10 else x


CLASSE = {"oficial": "Oficial", "consolidado": "Consolidado (conta do BRASIL+ sobre dado oficial)", "estimado": "Estimado", "historico": "Histórico", "validacao": "Em validação"}


def fontes() -> str:
    F, I = le("fontes"), le("indicadores")
    un = {"brl": "R$", "usd": "US$", "int": "número", "dec": "número", "pct": "%", "idx": "índice de 0 a 1", "km2": "km²"}
    ok = sum(bool(f["ver"] and f["ver"][-1][1]) for f in F["usadas"])
    return f"""# Fontes e metodologias (V2)

Gerado de `site-v2/dados/v2` em {dia(F['gerado_em'])} por `python3 -m scripts.v2.documentos`. Não edite à mão: mude `scripts/v2/fontes.py` ou o gerador e rode de novo.

## Regras que valem para tudo

- **Sem dado não é zero.** Zero só aparece quando a fonte informa zero.
- **Etapas do dinheiro não se somam.** Orçamento, empenho, liquidação e pagamento são fases do mesmo dinheiro.
- **Ligação só por identificador** (CNPJ, código do IBGE, número do candidato). Nome parecido nunca liga duas pessoas ou empresas.
- **Coleta boa não é "HTTP 200".** O conteúdo precisa ter o mínimo de linhas, somar certo e bater com o total da fonte quando ela publica um.
- **CPF não é guardado nem mostrado.** `scripts/v2/cpf.py` limpa a base e a montagem.
- **Classe do dado:** oficial, consolidado, estimado, histórico, em validação ou indisponível.
- **Valor corrigido** usa o IPCA médio do ano (Banco Central, série 433). O padrão é o valor da época, e a tela diz qual está em uso.

## Fontes usadas ({len(F['usadas'])}; {ok} responderam na última conferência)

{tabela(['Fonte', 'Instituição', 'Endereço', 'Tipo', 'Formato', 'Atualização', 'Cobertura', 'Período', 'Lido em', 'Classe', 'Respondeu?', 'Limite'],
        [[f['nome'], f['orgao'], f['link'], f['tipo'], f['formato'], f['freq'], f['cobertura'], f['periodo'], dia(f['coletado']), CLASSE.get(f['classe'], f['classe']),
          'sim' if f['ver'] and f['ver'][-1][1] else 'não (' + str(f['ver'][-1][2] if f['ver'] else 'sem teste') + ')', f.get('limite')] for f in F['usadas']])}

"Respondeu?" diz só se o endereço abriu na conferência. Fonte que não respondeu continua com o último dado bom, e a data mostra a idade dele.

## Fontes que faltam ({len(F['faltam'])})

{tabela(['Fonte', 'Instituição', 'Situação', 'Motivo'], [[f['nome'], f['orgao'], f['situacao'], f['motivo']] for f in F['faltam']])}

## Indicadores ({len(I['ind'])})

{tabela(['Indicador', 'Unidade', 'Período', 'Classe', 'Estados', 'Municípios', 'O que mede', 'Fonte', 'Como é feito', 'Limite'],
        [[i['nome'], un[i['un']], i['periodo'], CLASSE[i['classe']], i.get('n_uf') or '–', i.get('n_mun') or '–', i['desc'], i['fonte'], i.get('metodo'), i.get('limite')] for i in I['ind']])}
"""


def auditoria() -> str:
    C = le("conferencia")
    grav = {"alta": "Alta", "media": "Média", "baixa": "Baixa"}
    n = {}
    for a in C["alertas"]:
        n[a["t"]] = n.get(a["t"], 0) + 1
    return f"""# Auditoria dos dados (V2)

Gerado de `site-v2/dados/v2/conferencia.json` em {dia(C['gerado_em'])}. A cópia auditada é de {dia(C['copia_de'])} e tem {C['consultas']:,} consultas guardadas. Para refazer: `python3 -m scripts.v2.auditar` e `python3 -m scripts.v2.documentos`.
""".replace(",", ".", 1) + f"""
## O que mudou de valor na V2 ({len(C['mudancas'])})

O original não foi alterado. Toda mudança de número ou de método está nesta lista e na tela Fontes e qualidade › Mudanças.

{tabela(['Área', 'O quê', 'Antes', 'Agora', 'Motivo'], [[m['area'], m['titulo'], m['antes'], m['depois'], m['motivo']] for m in C['mudancas']])}

## Problemas achados ({len(C['ocorrencias'])})

{tabela(['Gravidade', 'Área', 'Problema', 'Casos', 'De', 'Regra', 'O que a V2 faz', 'Limite'],
        [[grav[o['gravidade']], o['area'], o['titulo'], o['n'], o['base'] or '–', o['regra'], o['tratamento'], o['limite']] for o in C['ocorrencias']])}

## Pontos a conferir ({len(C['alertas'])})

São pedidos de conferência feitos por regra automática, não acusações. Lista completa na tela `#/conferir`.

{tabela(['Tipo', 'Casos', 'Regra', 'Pode ter explicação', 'Como é tratado'], [[r[0], n.get(k, 0), r[1], r[2], r[3]] for k, r in C['regras'].items()])}

## Defeito que ainda está no original

Os arquivos anuais que a Câmara publica em dezembro de 2026 trazem `vlrLiquido` com o sinal trocado em cerca de 75% das notas. A V2 já trata isso (`valor_cota` em `scripts/v2/`).
O coletor do original (`app/collectors/camara.py`, perto da linha 146) ainda não trata: uma nova coleta da cota no original gravaria valores negativos. Corrigir antes de rodar `camara-despesas` de novo.
"""


def main() -> None:
    d = RAIZ / "docs"
    d.mkdir(exist_ok=True)
    (d / "FONTES_E_METODOLOGIAS.md").write_text(fontes(), "utf-8")
    (d / "AUDITORIA_DADOS.md").write_text(auditoria(), "utf-8")


if __name__ == "__main__":
    main()
