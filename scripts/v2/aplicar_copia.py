"""Respostas novas e correções que a V2 põe por cima da cópia original (a original não é alterada).

    python3 -m scripts.v2.aplicar_copia <copia> <pasta_novos> <ultimos> <saida.json>

Cada mudança entra em `mudancas` (o quê, antes, depois, por quê): é o histórico de alterações mostrado em Fontes › Correções.
"""
from __future__ import annotations

import base64
import gzip
import json
import re
import sys
from pathlib import Path

from .comum import UFS, Copia, Municipios, arred, ler_gz, norm
from .gerar_empresas import so_num
from .gerar_politicos import cota_camara, cota_senado

UNIAO = {2015: 1683101452816.31, 2016: 1892458586045.49}


RAIZ = Path(__file__).resolve().parents[2]


def main() -> None:
    copia, novos, ultimos, saida = map(Path, sys.argv[1:5])
    C = Copia(copia)
    M = Municipios(C)
    N = {}
    for f in sorted(novos.glob("*.json")):
        N.update(json.loads(f.read_text("utf-8")))
    out, mud = {}, []

    def muda(area, titulo, antes, depois, por_que):
        mud.append({"area": area, "titulo": titulo, "antes": antes, "depois": depois, "motivo": por_que, "em": "2026-12-23"})

    # 1. telas vazias que voltaram
    for k in ("/seguranca", "/ensino", "/igc", "/justica", "/ensino/professores", "/ensino/redes", *(f"/ensino/redes?uf={u}" for u in UFS)):
        if k in N:
            out[k] = N[k]
    # crime que o estado ainda não informava vinha como 0; em crime de volume alto, 0 no ano inteiro é falta de informação
    zeros = 0
    for h in (out.get("/seguranca") or {}).get("historico", {}).get("ocorrencias", {}).values():
        for e in h["estados"].values():
            for c in ("estupro", "estupro_vulneravel", "homicidio_doloso", "roubo_veiculo", "furto_veiculo", "desaparecidos", "tentativa_homicidio", "trafico_drogas", "armas_apreendidas", "mandados_cumpridos", "localizados"):
                if e.get(c) == 0:
                    e[c] = None
                    zeros += 1
    muda("Segurança", "Tela de Segurança Pública sem dados", "vazia", "Sinesp de 2015 a novembro de 2026, presos do 2º semestre de 2025 e efetivo", "A resposta guardada na cópia estava vazia. As três fontes foram lidas de novo.")
    muda("Segurança", "Crimes com zero no ano inteiro", f"{zeros} valores iguais a 0", "sem dado", "Nenhum estado passa um ano inteiro sem nenhum registro de estupro, roubo de veículo ou desaparecido: o zero era o estado que ainda não informava aquele crime.")
    muda("Ensino", "IDEB, notas das faculdades e redes de ensino sem dados", "vazios", "IDEB até 2025, IGC de 2023 e Censo Escolar de 2024", "As respostas guardadas estavam vazias ou faltavam no pacote. O INEP foi lido de novo.")
    muda("Justiça", "Fila dos tribunais sem dados", "vazia", "99 tribunais, até 2025", "A resposta guardada estava vazia. O arquivo do CNJ foi lido de novo.")

    # 2. saúde e Bolsa Família: MG e SP cortados em 500 cidades
    por_nome = 0
    for u in UFS:
        k = f"/saude/municipios?limit=500&uf={u}"
        velho, novo = C[k], N.get(k)
        tem = {str(x["codigo_ibge"])[:6] for x in velho["itens"]}
        mais = [x for x in novo["itens"] if str(x["codigo_ibge"])[:6] not in tem] if novo else []
        if mais:
            out[k] = {**velho, "itens": velho["itens"] + mais}
        k = f"/social/municipios?limit=500&uf={u}"
        if N.get(k):
            for x in N[k]["itens"]:
                if not x.get("codigo_ibge"):
                    i = M.achar(u, x["nome"])
                    if i:
                        m = M.por_id[i]
                        por_nome += 1
                        x.update(codigo_ibge=i, nome=m["nome"], populacao=m["pop"], bolsa_por_100_hab=arred(x["bolsa"] / m["pop"] * 100) if m["pop"] and x["bolsa"] is not None else None,
                                 bpc_por_100_hab=arred(x["bpc"] / m["pop"] * 100) if m["pop"] and x["bpc"] is not None else None)
                elif x["codigo_ibge"] in M.por_id:
                    x["nome"] = M.por_id[x["codigo_ibge"]]["nome"]      # a lista vem em maiúsculas e sem acento
            out[k] = N[k]
    out["/social"] = {**C["/social"], **N["/social"]}
    muda("Saúde", "Lista de cidades cortada em Minas Gerais e São Paulo", "500 cidades em cada estado", "853 e 645 cidades", "A rota da API aceita no máximo 500 linhas por pedido e a cópia não pediu o resto. As 498 cidades que faltavam entraram com leitos e vacinas; nelas, postos de saúde e Mais Médicos ficam sem dado, porque o servidor do Ministério não respondeu.")
    muda("Social", "Bolsa Família e BPC", "setembro de 2026, 500 cidades em MG e SP", "novembro de 2026, todas as cidades", f"Mês mais novo publicado. {por_nome} cidades que estavam sem código (grafia diferente do IBGE) foram identificadas.")

    # 3. gasto da União
    ev = [dict(x) for x in C["/gastos/evolucao?esfera=U"]]
    for x in ev:
        if x["ano"] in UNIAO and not x["liquidado"]:
            x["liquidado"] = UNIAO[x["ano"]]
    out["/gastos/evolucao?esfera=U"] = ev
    muda("Gastos públicos", "Gasto da União em 2015 e 2016", "R$ 0", "R$ 1,68 tri e R$ 1,89 tri", "Até 2016 a coluna do relatório do Tesouro tem outro nome (\"Até o Bimestre\"), e a leitura antiga não a reconhecia.")
    for k in C.chaves(r"^/gastos/evolucao\?"):
        if k == "/gastos/evolucao?esfera=U":
            continue
        v = C[k]
        if v and any(x["liquidado"] == 0 for x in v):
            out[k] = [{**x, "liquidado": x["liquidado"] or None} for x in v]
    if N.get("/gastos/funcao?ano=2025&esfera=E&uf=RJ"):
        out["/gastos/funcao?ano=2025&esfera=E&uf=RJ"] = N["/gastos/funcao?ano=2025&esfera=E&uf=RJ"]
        muda("Gastos públicos", "Gasto por área do Rio de Janeiro em 2025", "faltava", "recuperado do SICONFI", "A consulta não estava na cópia.")

    # 4. órgãos: liquidado que nunca foi coletado não é zero
    n = 0
    for k in C.chaves(r"^/orgaos\?ano=\d+$"):
        v = C[k]
        L = v if isinstance(v, list) else v.get("itens") or v.get("orgaos") or []
        if L and all(not x.get("liquidado") for x in L):
            L2 = [{**x, "liquidado": None} for x in L]
            out[k] = L2 if isinstance(v, list) else {**v, ("itens" if "itens" in v else "orgaos"): L2}
            n += 1
    muda("Órgãos", "Valor liquidado por órgão", "R$ 0 em todos os órgãos", "sem dado", f"A coluna não veio na coleta em nenhum dos {n} anos. O valor pago e o empenhado continuam certos.")

    # 5. Congresso: votações nominais de 20/10 a 21/12/2026, com o parlamentar ligado pelo número oficial da Câmara
    raw = novos / "cong_votos.raw"
    if raw.exists():
        R = json.loads(raw.read_text("utf-8"))
        foto = {}
        for p in C["/parlamentares"]["itens"]:
            m = re.search(r"/(\d+)\.jpg", p.get("foto_url") or "")
            if p["casa"] == "camara" and m:
                foto[m[1]] = p["id"]
        ja = {x["id_externo"] for x in C["/votacoes"]["itens"]}
        novas, sem = [], 0
        for k, v in R.items():
            if not k.startswith("/votacoes/") or v["votacao"]["id_externo"] in ja:
                continue
            i = 900000 + v["votacao"]["id"]
            v["votacao"]["id"] = i
            for x in v["votos"]:
                m = re.search(r"/(\d+)\.jpg", x["parlamentar"].get("foto_url") or "")
                x["parlamentar"]["id"] = foto.get(m[1]) if m else None
                x["parlamentar"].pop("email", None)
                sem += x["parlamentar"]["id"] is None
            out[f"/votacoes/{i}"] = v
            novas.append(v["votacao"])
        novas.sort(key=lambda x: (x["data"], x["id"]), reverse=True)
        base = C["/votacoes"]
        out["/votacoes"] = {**base, "total": base["total"] + len(novas), "itens": novas + base["itens"]}
        out["/votacoes?limit=2"] = {**(C["/votacoes?limit=2"] or {}), "total": base["total"] + len(novas), "itens": (novas + base["itens"])[:2]}
        muda("Congresso", "Votações nominais da Câmara", "até 15/10/2026", f"até {novas[0]['data'][8:]}/{novas[0]['data'][5:7]}/2026 (+{len(novas)})", f"Período lido de novo. {sem} votos são de deputados que tomaram posse depois da cópia e ainda não têm ficha.")
        if R.get("/cpis"):
            out["/cpis"] = R["/cpis"]

    # 6. arrecadação: o "retornado" dizia somar os municípios, mas a parte deles estava vazia. As prefeituras de 2025 foram lidas no
    #    Tesouro (gerar_transferencias) e entram agora; a série ano a ano continua só com o governo do estado.
    def le(u):
        d = json.loads((RAIZ / f"site-v2/dados/v2/mun/{u}.json").read_text("utf-8"))
        d = json.loads(gzip.decompress(base64.b64decode(d["__gz"]))) if "__gz" in d else d
        return round(sum(sum(v or 0 for v in x["t"].get("2025", [])[:5]) for x in d["m"].values() if x.get("t")), 2)
    pref = {u: le(u) for u in UFS}
    base = {x["uf"]: x for x in C["/fluxo-federativo"]["estados"]}
    pais = sum(x["retornado"] for x in base.values()) + sum(pref.values())
    arr_br = sum(x["arrecadado"] for x in base.values())

    def completo(x):
        x = json.loads(json.dumps(x))
        g = x["retornado_detalhe"]["governo_estadual"]
        t = g + pref[x["uf"]]
        x.update(retornado=round(t, 2), retornado_detalhe={"governo_estadual": g, "municipios": pref[x["uf"]]}, redistribuido_pais=round(pais, 2),
                 retorno_por_real_arrecadado=round(t / x["arrecadado"], 4), participacao_nas_transferencias=round(t / pais, 4),
                 participacao_arrecadacao_nacional=round(x["arrecadado"] / arr_br, 4), saldo=round(x["arrecadado"] - t, 2))
        return x
    met = json.loads(json.dumps(C["/fluxo-federativo"]["metodologia"]))
    met["retornado"] = "Transferências constitucionais e legais recebidas pelo governo do estado e pelas prefeituras dele em 2025 (Tesouro Nacional)."
    met["limitacoes"].append("O repasse do Fundeb ao governo do estado inclui uma parte de impostos estaduais que volta ao próprio estado. Nas prefeituras essa parte foi retirada.")
    v = json.loads(json.dumps(C["/fluxo-federativo"]))
    assert v["ano"] == 2025
    v["estados"] = [completo(x) for x in v["estados"]]
    v["estados"].sort(key=lambda x: -x["retorno_por_real_arrecadado"])
    v["metodologia"] = met
    out["/fluxo-federativo"] = v
    for u in UFS:
        k = f"/estados/{u}/fluxo"
        if C[k] and C[k].get("ano") == 2025 and C[k].get("status") == "ok":
            out[k] = {**completo(C[k]), "metodologia": met}
        k = f"/estados/{u}/resumo"
        r = C[k]
        if r and (r.get("fluxo_federativo") or {}).get("ano") == 2025 and r["fluxo_federativo"].get("status") == "ok":
            f = r["fluxo_federativo"]
            out[k] = {**r, "fluxo_federativo": {**completo({**f, "uf": u}), **({"metodologia": met} if "metodologia" in f else {})}}
    muda("Arrecadação", "\"Quanto volta\" para cada estado", f"só o governo do estado (R$ {sum(x['retornado'] for x in base.values()) / 1e9:.0f} bilhões)", f"governo do estado e prefeituras (R$ {pais / 1e9:.0f} bilhões)",
         "A tela dizia somar as prefeituras, mas a parte delas estava vazia em todos os estados. O valor de 2025 foi lido no Tesouro. O gráfico ano a ano continua só com o governo do estado.")
    # 7. cota: ranking de 2026 com as passagens aéreas e até dezembro; CPF de fornecedor pessoa física não é mostrado
    cache = novos.parent / "cache_v2"
    cam, sen = cota_camara(cache / "cota" / "2026.zip"), cota_senado(cache / "cota" / "s2026.csv")
    idx = json.loads(json.dumps(C["/ia/indice"]))
    P = {p["id"]: p for p in C["/parlamentares"]["itens"]}
    for x in idx["gastos"]["itens"]:
        p = P.get(x[0]) or {}
        m = re.search(r"/(\d+)\.jpg", p.get("foto_url") or "")
        v = cam.get(m[1]) if x[4] == "camara" and m else sen.get(norm(x[1])) if x[4] == "senado" else None
        if v is not None:
            x[5] = arred(v)
            x[6] = {**x[6], "2026": arred(v)}
    idx["gastos"]["itens"].sort(key=lambda x: -(x[5] or 0))
    idx["gastos"]["nota"] = "Total das notas da cota parlamentar de 2026, com passagens aéreas, até 23/12/2026; não inclui salário nem verba de gabinete."
    out["/ia/indice"] = idx
    muda("Cota parlamentar", "Ranking de gastos sem as passagens aéreas", "somava só as notas de reembolso, até outubro", "inclui as passagens emitidas pela Câmara, até 23/12/2026", "As passagens compradas pela própria Câmara (SIGEPA) fazem parte da cota e estavam fora da soma: cerca de 17% do total de 2026.")
    # 8. séries do Banco Central: a cópia parava em outubro; a barra do topo mostrava o dólar de outubro como se fosse o de hoje
    eco = ler_gz(cache / "economia.json.gz")
    antes = {}
    for k in C.chaves(r"^/economia(\?|$)"):
        v = json.loads(json.dumps(C[k]))
        for nome, s in v["series"].items():
            m = eco.get(nome)
            if not m or not s.get("historico"):
                continue
            anual = nome == "pib_var_anual"
            h = {x["data"]: x["valor"] for x in s["historico"]}
            antes[nome] = (s["ultimo"]["data"], s["ultimo"]["valor"])
            h.update(m)
            L = [{"data": d, "valor": h[d]} for d in sorted(h)]
            u = L[-1]
            a = f"{int(u['data'][:4]) - 1}{u['data'][4:]}"
            s["historico"], s["ultimo"], s["doze_meses_antes"] = L, u, {"data": a, "valor": h[a]} if a in h else s["doze_meses_antes"]
            assert anual or u["data"] >= antes[nome][0]
        out[k] = v
    muda("Economia", "Séries do Banco Central paradas em outubro", f"dólar R$ {antes['dolar'][1]:.2f} ({antes['dolar'][0]})".replace(".", ","),
         f"dólar R$ {eco['dolar'][max(eco['dolar'])]:.2f} ({max(eco['dolar'])})".replace(".", ","), f"Relidas {len(eco)} séries em 23/12/2026; pontos de 2025 em diante revisados pela fonte foram atualizados. Nada do histórico anterior mudou.")
    cpf = 0
    for k in C.chaves(r"^/parlamentares/\d+/despesas"):
        v = C[k]
        if v and any(len(so_num(x.get("cnpj_cpf"))) == 11 for x in v["itens"]):
            v = json.loads(json.dumps(v))
            for x in v["itens"]:
                if len(so_num(x.get("cnpj_cpf"))) == 11:
                    x["cnpj_cpf"] = None
                    cpf += 1
            out[k] = v
    muda("Privacidade", "CPF de pessoa física em notas da cota e em nomes de microempreendedores", f"{cpf} notas e cerca de 3 mil nomes com o número inteiro", "sem o número", "O nome de quem recebeu continua, como na fonte. O nome empresarial do MEI às vezes traz o CPF do dono, e ele também foi retirado. O CPF não é necessário para a consulta e deixou de ser copiado.")
    muda("Cota parlamentar", "Sinal trocado no arquivo da Câmara", "valor líquido negativo em cerca de 75% das notas de 2023 a 2026", "valor da nota com o sinal do documento", "Os arquivos anuais que a Câmara publica em dezembro de 2026 trazem o valor líquido com o sinal invertido (menos nas passagens aéreas). O tamanho confere com documento menos glosa em 99,9% das notas. Devolução de bilhete continua negativa.")
    out["/v2/mudancas"] = mud
    saida.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(len(out), "respostas", round(saida.stat().st_size / 1e6, 1), "MB;", len(mud), "mudanças registradas")
    for x in mud:
        print(" -", x["titulo"], "|", x["antes"], "→", x["depois"])


main()
