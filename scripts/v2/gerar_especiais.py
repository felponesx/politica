"""Transferências especiais ("emendas Pix"): o caminho do dinheiro, plano a plano, pelas chaves do Transferegov.

Encadeamento por IDENTIFICADOR (nunca por nome): plano.id_plano_acao ← empenho.id_plano_acao ← documento hábil.id_empenho
← ordem bancária.id_dh; executor e relatório de gestão também pelo id do plano.

Etapas (não se somam: são o mesmo dinheiro em momentos diferentes):
  indicado  = valor do plano de ação (custeio + investimento);
  empenhado = empenhos ENVIADOS (minuta ainda não é empenho);
  liquidado = documentos hábeis "Enviado com Sucesso" (minuta não conta);
  pago      = documentos hábeis que têm ordem bancária enviada ao banco (a OB não traz valor: usa-se o do documento hábil).
Onde o rastro para, a etapa seguinte fica sem valor. Dado bancário do beneficiário não é guardado.
"""
from __future__ import annotations

from collections import Counter, defaultdict
from pathlib import Path

from .comum import arred, ler_gz, salvar

COLS = ["id", "ano", "parl", "ibge", "benef", "indicado", "empenhado", "liquidado", "pago", "ultimo_pag", "sit", "area", "objeto", "executores", "relatorio", "codigo"]
SITS = ["CIENTE", "IMPEDIDO", "IMPEDIDO_REJEICAO_PLANO_TRABALHO"]


def montar(cache: Path, M) -> dict:
    L = lambda n: ler_gz(cache / "especiais" / f"{n}.json.gz")
    emp_plano, emp_val = {}, defaultdict(float)
    for e in L("empenho_especial"):
        emp_plano[e["id_empenho"]] = e["id_plano_acao"]
        if e["descricao_situacao_empenho"] == "Enviado":
            emp_val[e["id_plano_acao"]] += e["valor_empenho"] or 0
    ob = {}
    for o in L("ordem_pagamento_ordem_bancaria_especial"):
        if (o["descricao_situacao_op"] or "").startswith("OB Enviada"):
            ob[o["id_dh"]] = max(ob.get(o["id_dh"], ""), str(o["data_emissao_ob"] or ""))
    liq, pago, quando = defaultdict(float), defaultdict(float), {}
    for d in L("documento_habil_especial"):
        p = emp_plano.get(d["id_empenho"])
        if d["descricao_situacao_dh"] != "Enviado com Sucesso":
            continue
        liq[p] += d["valor_dh"] or 0
        if d["id_dh"] in ob:
            pago[p] += d["valor_dh"] or 0
            quando[p] = max(quando.get(p, ""), ob[d["id_dh"]])
    execs, objeto = defaultdict(set), {}
    for x in L("executor_especial"):
        execs[x["id_plano_acao"]].add(x["nome_executor"])
        if x.get("objeto_executor") and x["id_plano_acao"] not in objeto:
            objeto[x["id_plano_acao"]] = " ".join(str(x["objeto_executor"]).split())[:180]
    rel = {r["id_plano_acao"]: r["situacao_relatorio_gestao"] for r in L("relatorio_gestao_especial")}
    parls, pi, areas, ai, por_uf = [], {}, [], {}, defaultdict(list)
    sem = 0
    for p in L("plano_acao_especial"):
        i = p["id_plano_acao"]
        cod = str(p["codigo_parlamentar_emenda_plano_acao"])
        if cod not in pi:
            pi[cod] = len(parls)
            parls.append([cod, p["nome_parlamentar_emenda_plano_acao"]])
        # a área vem como "15-Urbanismo / 451-Infraestrutura Urbana": fica a primeira função
        a = str(p["codigo_descricao_areas_politicas_publicas_plano_acao"] or "").split(" / ")[0].split("-", 1)[-1].strip() or "Não informada"
        if a not in ai:
            ai[a] = len(areas)
            areas.append(a)
        cnpj = str(p["cnpj_beneficiario_plano_acao"]).zfill(14)
        ibge = M.por_cnpj.get(cnpj)
        nome = p["nome_beneficiario_plano_acao"] or ""
        uf = p["uf_beneficiario_plano_acao"]
        if not ibge and nome.upper().startswith(("MUNICIPIO DE ", "MUNICIPIO DO ", "MUNICIPIO DA ", "PREFEITURA MUNICIPAL DE ")):
            ibge = M.achar(uf, nome.split(" ", 3)[-1] if nome.upper().startswith("PREFEITURA") else nome.split(" ", 2)[-1])
        if not ibge:
            sem += 1
        sit = SITS.index(p["situacao_plano_acao"])
        por_uf[uf].append([i, p["ano_plano_acao"], pi[cod], ibge, None if ibge else nome,
                           arred((p["valor_custeio_plano_acao"] or 0) + (p["valor_investimento_plano_acao"] or 0)),
                           arred(emp_val.get(i)), arred(liq.get(i)), arred(pago.get(i)), quando.get(i), sit, ai[a],
                           objeto.get(i) or " ".join(str(p["descricao_programacao_orcamentaria_plano_acao"] or "").split())[:120] or None,
                           len(execs.get(i, ())) or None, {"DISPONIBILIZADO": 2, "EM_ELABORACAO": 1}.get(rel.get(i), 0), p["codigo_plano_acao"]])
    prog = Counter()
    for x in L("programa_especial"):
        prog[x["ano_programa"]] += x["valor_obs_geradas_programa"] or 0
    return {"parl": parls, "areas": areas, "por_uf": por_uf, "programa": dict(prog), "sem_ibge": sem}


def soma(linhas, j):
    return arred(sum(x[j] or 0 for x in linhas))


def etapas(linhas) -> dict:
    """Totais por etapa; `n_*` = quantos planos chegaram a cada etapa."""
    return {"n": len(linhas), "indicado": soma(linhas, 5), "empenhado": soma(linhas, 6), "liquidado": soma(linhas, 7), "pago": soma(linhas, 8),
            "n_empenhado": sum(1 for x in linhas if x[6]), "n_liquidado": sum(1 for x in linhas if x[7]), "n_pago": sum(1 for x in linhas if x[8]),
            "impedidos": sum(1 for x in linhas if x[10]), "valor_impedido": arred(sum(x[5] or 0 for x in linhas if x[10])),
            "relatorio": sum(1 for x in linhas if x[14] == 2)}


def gerar(cache: Path, saida: Path, M, coleta: str) -> dict:
    d = montar(cache, M)
    todas = [x for l in d["por_uf"].values() for x in l]
    anos = sorted({x[1] for x in todas})
    por_parl = defaultdict(list)
    for uf, l in d["por_uf"].items():
        for x in l:
            por_parl[x[2]].append((uf, x))
    # conferência: o que as ordens bancárias somam por ano × o total que o próprio programa informa
    confere = [{"ano": a, "soma_dos_pagamentos": soma([x for x in todas if x[1] == a], 8), "informado_no_programa": arred(d["programa"].get(a))} for a in anos]
    resumo = {"coletado_em": coleta, "fonte": "Transferegov — Transferências Especiais (Ministério da Gestão)", "link": "https://api.transferegov.gestao.gov.br/transferenciasespeciais/",
              "cols": COLS, "sits": SITS, "areas": d["areas"], "parl": d["parl"], "sem_ibge": d["sem_ibge"],
              "total": etapas(todas), "por_ano": [{"ano": a, **etapas([x for x in todas if x[1] == a])} for a in anos],
              "por_uf": {uf: etapas(l) for uf, l in sorted(d["por_uf"].items())},
              "por_parl": [[k, len(v), soma([x for _, x in v], 5), soma([x for _, x in v], 6), soma([x for _, x in v], 8), "".join(sorted({u for u, _ in v}))]
                           for k, v in sorted(por_parl.items())],
              "por_area": sorted([[d["areas"].index(a), n, arred(v)] for a, (n, v) in _areas(d, todas).items()], key=lambda x: -x[2]),
              "confere": confere,
              "metodo": __doc__.split("Etapas")[0].strip().split("\n\n")[-1]}
    n = salvar(saida, "pix/resumo", resumo)
    for uf, l in d["por_uf"].items():
        n += salvar(saida, f"pix/{uf}", sorted(l, key=lambda x: (-(x[1]), -(x[5] or 0))), gz=True)
    print("pix", len(todas), "planos;", round(n / 1e6, 2), "MB; sem município:", d["sem_ibge"], confere)
    mun = defaultdict(list)
    for x in todas:
        if x[3]:
            mun[x[3]].append(x)
    return {"mun": {i: etapas(l) for i, l in mun.items()}, "uf": resumo["por_uf"], "resumo": resumo}


def _areas(d, todas):
    c = defaultdict(lambda: [0, 0.0])
    for x in todas:
        a = c[d["areas"][x[11]]]
        a[0] += 1
        a[1] += x[5] or 0
    return c
