"""Índice de empresas: o que cada base pública diz do MESMO CNPJ.

Ligação só por identificador:
- "Confirmada (mesmo CNPJ)": os 14 dígitos são iguais nas duas bases;
- "Confirmada (mesma empresa, outro estabelecimento)": a raiz (8 dígitos) é igual — matriz e filiais são a mesma pessoa jurídica.
Nome parecido nunca liga nada. Registro sem CNPJ válido fica de fora do índice (e é contado).
CPF nunca é lido nem guardado.
"""
from __future__ import annotations

import csv
import datetime as dt
import io
import re
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

from .auditar import contrato_a_conferir, norm as norm_auditoria
from .comum import arred, cnpj_valido, contratos_unicos, descomprime, norm, salvar

FATIAS = 32
FONTES = {
    "contrato": ["Contratos publicados no PNCP", "https://pncp.gov.br/app/contratos"],
    "cota": ["Cota parlamentar (Câmara, 2023 a 2026, e Senado, 2025 e 2026)", "https://dadosabertos.camara.leg.br/swagger/api.html#staticfile"],
    "campanha": ["Despesas de campanha (TSE)", "https://dadosabertos.tse.jus.br/"],
    "sancao": ["CEIS e CNEP (CGU)", "https://portaldatransparencia.gov.br/sancoes"],
    "multa": ["Multas de agências reguladoras", "https://dados.gov.br/"],
    "divida": ["Dívida ativa da União (PGFN)", "https://www.gov.br/pgfn/pt-br/assuntos/divida-ativa-da-uniao/dados-abertos"],
    "rj": ["Recuperação judicial (cadastro do CNPJ)", "https://dados.gov.br/dados/conjuntos-dados/cadastro-nacional-da-pessoa-juridica---cnpj"],
    "balanco": ["Companhias abertas (CVM)", "https://dados.cvm.gov.br/"],
}


def so_num(x) -> str:
    return re.sub(r"\D", "", str(x or ""))


def data_br(x: str) -> str | None:
    m = re.fullmatch(r"(\d{2})/(\d{2})/(\d{4})", (x or "").strip())
    return f"{m[3]}-{m[2]}-{m[1]}" if m else None


def moeda_br(x: str) -> float:
    x = (x or "").strip().replace(".", "").replace(",", ".")
    try:
        return float(x)
    except ValueError:
        return 0.0


def valor_cota(documento: str, liquido: str) -> float:
    """Valor da nota. Em dez/2026 a Câmara passou a publicar `vlrLiquido` com o sinal trocado em ~75% das notas (o documento segue certo):
    vale o tamanho do valor líquido com o sinal do documento. Documento negativo é devolução de verdade (bilhete aéreo cancelado)."""
    d, liq = float(documento or 0), float(liquido or 0)
    return -abs(liq) if d < 0 else abs(liq) if d > 0 else liq


def ler_cota_camara(pasta: Path) -> dict:
    """{(cnpj, id do deputado na Câmara): [n, valor, nome, anos, fornecedor]} — só fornecedor com CNPJ."""
    r: dict = {}
    for f in sorted(pasta.glob("20*.zip")):
        z = zipfile.ZipFile(f)
        for x in csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]), "utf-8-sig"), delimiter=";"):
            c = so_num(x["txtCNPJCPF"])
            if len(c) != 14 or not x["ideCadastro"] or not cnpj_valido(c):
                continue
            v = valor_cota(x["vlrDocumento"], x["vlrLiquido"])
            a = r.setdefault((c, "C" + x["ideCadastro"]), [0, 0.0, x["txNomeParlamentar"], set(), x["txtFornecedor"]])
            a[0] += 1
            a[1] += v
            a[3].add(int(x["numAno"]))
    return r


def ler_cota_senado(pasta: Path) -> dict:
    r: dict = {}
    for f in sorted(pasta.glob("s20*.csv")):
        with open(f, encoding="latin-1", newline="") as h:
            next(h)
            for x in csv.DictReader(h, delimiter=";"):
                c = so_num(x.get("CNPJ_CPF"))
                if len(c) != 14 or not cnpj_valido(c):
                    continue
                a = r.setdefault((c, "S" + norm(x["SENADOR"])), [0, 0.0, x["SENADOR"].title(), set(), x["FORNECEDOR"]])
                a[0] += 1
                a[1] += moeda_br(x["VALOR_REEMBOLSADO"])
                a[3].add(int(x["ANO"]))
    return r


def ler_sancoes(pasta: Path) -> list[dict]:
    out = []
    for nome in ("ceis", "cnep"):
        z = zipfile.ZipFile(pasta / f"{nome}.zip")
        for x in csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]), "latin-1"), delimiter=";"):
            c = so_num(x["CPF OU CNPJ DO SANCIONADO"])
            if x["TIPO DE PESSOA"] != "J" or len(c) != 14:
                continue
            out.append({"cnpj": c, "nome": x["RAZÃO SOCIAL - CADASTRO RECEITA"] or x["NOME DO SANCIONADO"], "cad": nome.upper(), "cat": x["CATEGORIA DA SANÇÃO"],
                        "ini": data_br(x["DATA INÍCIO SANÇÃO"]), "fim": data_br(x["DATA FINAL SANÇÃO"]), "orgao": x["ÓRGÃO SANCIONADOR"], "uf": x["UF ÓRGÃO SANCIONADOR"] or None,
                        "esfera": x["ESFERA ÓRGÃO SANCIONADOR"], "abr": x["ABRAGÊNCIA DA SANÇÃO"], "multa": moeda_br(x.get("VALOR DA MULTA", "")) or None})
    return out


def impede(s: dict) -> bool:
    c = norm(s["cat"])
    return bool(re.search(r"IMPEDIMENTO|INIDONEI|^SUSPENSAO$", c))


def alcanca(s: dict, c: dict) -> str | None:
    """A sanção alcança quem contratou? Só responde quando a própria abrangência deixa claro; na dúvida, None (sem alerta)."""
    a = norm(s["abr"])
    if "TODAS AS ESFERAS" in a:
        return "a abrangência registrada é de todas as esferas"
    esf = {"FEDERAL": "F", "ESTADUAL": "E", "MUNICIPAL": "M", "DISTRITAL": "D"}.get(norm(s["esfera"]))
    mesmo = norm(s["orgao"]) == norm(c["orgao"])
    if mesmo:
        return "o órgão que sancionou é o mesmo que contratou"
    if "TODOS OS PODERES DA ESFERA" in a or "NA ESFERA E NO PODER" in a:
        # "no Poder do órgão": o contrato pode ser de outro Poder; só vale quando o contratante é claramente do Executivo
        executivo = not re.search(r"CAMARA|SENADO|ASSEMBLEIA|TRIBUNAL|JUSTICA|MINISTERIO PUBLICO|DEFENSORIA|PROCURADORIA GERAL DA REPUBLICA", norm(c["orgao"]) + " " + norm(s["orgao"]))
        if "NO PODER" in a and not executivo:
            return None
        if esf == "F" and c["esfera"] == "F":
            return "sanção na esfera federal e contrato de órgão federal"
        if esf in ("E", "D") and esf == c["esfera"] and s["uf"] == c["uf"]:
            return "sanção na esfera estadual e contrato do mesmo estado"
    return None


def gerar(C, cache: Path, saida: Path, coleta: str) -> dict:
    hoje = coleta
    E: dict = {}

    def emp(cnpj: str, nome: str | None, uf: str | None = None):
        r = cnpj[:8]
        e = E.setdefault(r, {"nome": None, "cnpj": None, "uf": None, "prio": 0})
        if nome and (e["prio"] == 0 or not e["nome"]):
            e["nome"] = " ".join(str(nome).split())
        if len(cnpj) == 14 and (not e["cnpj"] or (cnpj[8:12] == "0001" and e["cnpj"][8:12] != "0001")):
            e["cnpj"] = cnpj
        e["uf"] = e["uf"] or uf
        return e
    invalidos = Counter()
    # contratos
    contratos = contratos_unicos(C)
    # valor alto demais para a cidade: o contrato aparece na ficha com o aviso, mas não entra em soma, ranking nem concentração
    pop = {(m["uf"], norm_auditoria(m["nome"])): m["populacao"] for m in C["/municipios"]["itens"] if m.get("populacao")}
    suspeito = {c["id"] for c in contratos if contrato_a_conferir(c, pop)}
    for c in contratos:
        n = so_num(c.get("cnpj_fornecedor"))
        if not cnpj_valido(n):
            invalidos["contrato sem CNPJ válido"] += 1
            continue
        e = emp(n, c["fornecedor"])
        e.setdefault("contrato", []).append([c["id"], n, c["orgao"], so_num(c["cnpj_orgao"]), c["uf"], c["municipio"], arred(c["valor"]), c["data_assinatura"], c["esfera"],
                                             " ".join(str(c["objeto"] or "").split())[:140]])
    # cota parlamentar: o identificador do deputado é o número da Câmara (o mesmo do endereço da foto oficial)
    par = {}
    for p in C["/parlamentares"]["itens"]:
        m = re.search(r"/(\d+)\.jpg", p.get("foto_url") or "")
        if p["casa"] == "camara" and m:
            par["C" + m[1]] = p["id"]
        if p["casa"] == "senado":
            par["S" + norm(p["nome"])] = p["id"]
    cota = {**ler_cota_camara(cache / "cota"), **ler_cota_senado(cache / "cota")}
    por_emp, nomes_par = defaultdict(list), {}
    for (cnpj, quem), (n, v, nome, anos, forn) in cota.items():
        por_emp[cnpj[:8]].append([quem, par.get(quem), n, arred(v), min(anos), max(anos), cnpj, forn])
        nomes_par[quem] = nome
    fora_cota = 0
    ranking = Counter()
    for r, l in por_emp.items():
        ranking[r] = sum(x[3] for x in l)
    # sanções
    sanc = ler_sancoes(cache / "sanc")
    for s in sanc:
        e = emp(s["cnpj"], s["nome"], None)
        e.setdefault("sancao", []).append([s["cnpj"], s["cad"], s["cat"], s["ini"], s["fim"], s["orgao"], s["uf"], s["esfera"], s["abr"], s["multa"]])
    # campanha (fornecedores de cada candidatura dos parlamentares)
    for k in C.chaves(r"^/parlamentares/\d+/ligacoes$"):
        v = C[k]
        pid = int(k.split("/")[2])
        for cand in (v or {}).get("candidaturas") or []:
            for f in cand.get("despesas_fornecedores") or []:
                n = so_num(f.get("cnpj"))
                if len(n) != 14 or not cnpj_valido(n):
                    continue
                e = emp(n, f["nome"])
                e.setdefault("campanha", []).append([pid, cand["ano"], cand["cargo"], arred(f["valor"]), n])
    # multas das agências
    b = descomprime(C["/multas/base"])
    for nome, cnpj, fonte, n, v1, v2, pago, a0, a1 in b["ents"]:
        c = so_num(cnpj)
        if len(c) != 14:
            continue
        e = emp(c, nome)
        e.setdefault("multa", []).append([fonte, n, arred(v1), arred(v2), arred(pago), a0, a1, c])
    # dívida ativa e porte
    D = C["/dividas/empresas"]
    for x in {y["cnpj_basico"]: y for y in D["maiores_devedoras"] + D["maiores_empresas"]}.values():
        e = emp(x["cnpj_basico"], x["nome"], x.get("uf"))
        e["nome"], e["prio"] = x["nome"], 1
        e["divida"] = arred(x["divida_uniao"])
        e["ativ"], e["porte"], e["capital"] = x["atividade"], x["porte"], x["capital_social"]
    # recuperação judicial
    for tipo in ("recuperacao_judicial", "falencia", "falida"):
        v = C[f"/recuperacao-judicial?tipo={tipo}"]
        for x in (v or {}).get("itens") or []:
            c = so_num(x["cnpj"])
            e = emp(c, x["razao_social"], x["uf"])
            e.setdefault("rj", x["tipo"])
            e.setdefault("ativ", x["cnae_descricao"])
    # companhias abertas
    for x in C["/empresas-tipos"]["empresas"]:
        c = so_num(x["cnpj"])
        if len(c) < 8:
            continue
        e = emp(c, x["razao_social"] or x["nome"], x.get("uf"))
        e["tipo"] = x.get("tipo")
        if x.get("faturamento") is not None or x.get("lucro") is not None:
            e["balanco"] = [C["/empresas-tipos"]["ano_balanco"], x.get("faturamento"), x.get("lucro")]
    # cota: entra quem já está em outra base ou recebeu R$ 100 mil ou mais no período
    for r, l in por_emp.items():
        if r not in E and ranking[r] < 100_000:
            fora_cota += 1
            continue
        l.sort(key=lambda x: -x[3])
        e = emp(l[0][6], l[0][7])
        e["cota"] = [len(l), sum(x[2] for x in l), arred(ranking[r]), [[x[0], x[1], x[2], x[3], x[4], x[5]] for x in l[:25]]]
    cad = {k.split("/")[2][:8]: C[k]["cadastro"] for k in C.chaves(r"^/empresas/\d{14}$") if C[k] and C[k].get("cadastro")}
    for r, c in cad.items():
        if r in E:
            E[r]["abertura"], E[r]["sit"] = c.get("abertura"), c.get("situacao")
            E[r].setdefault("ativ", c.get("cnae_descricao"))

    # --- alertas de conferência (nunca acusação)
    alertas = []
    for r, e in E.items():
        for c in e.get("contrato", []):
            for s in e.get("sancao", []):
                sd = dict(zip(["cnpj", "cad", "cat", "ini", "fim", "orgao", "uf", "esfera", "abr", "multa"], s))
                if not (c[7] and sd["ini"] and sd["ini"] <= c[7] and (not sd["fim"] or c[7] <= sd["fim"]) and impede(sd)):
                    continue
                por = alcanca(sd, {"orgao": c[2], "esfera": c[8], "uf": c[4]})
                if por:
                    alertas.append({"tipo": "sancao-vigente", "raiz": r, "nome": e["nome"], "contrato": c[0], "valor": c[6], "data": c[7], "quem": c[2], "uf": c[4],
                                    "motivo": f"contrato assinado durante uma sanção registrada ({sd['cat'].lower()}): {por}", "sancao": [sd["cad"], sd["orgao"], sd["ini"], sd["fim"], sd["abr"]]})
                    break
            if e.get("abertura") and c[7]:
                dias = (dt.date.fromisoformat(c[7]) - dt.date.fromisoformat(e["abertura"][:10])).days
                if 0 <= dias < 180 and (c[6] or 0) >= 100_000:
                    alertas.append({"tipo": "empresa-recente", "raiz": r, "nome": e["nome"], "contrato": c[0], "valor": c[6], "data": c[7], "quem": c[2], "uf": c[4],
                                    "motivo": f"empresa aberta {dias} dias antes da assinatura (abertura em {e['abertura'][:10]})"})
    # concentração: órgão com 10 contratos ou mais e 80% ou mais do valor em um fornecedor
    por_org = defaultdict(list)
    for c in contratos:
        if c["id"] not in suspeito and c.get("cnpj_orgao") and c.get("valor") and cnpj_valido(so_num(c.get("cnpj_fornecedor"))):
            por_org[so_num(c["cnpj_orgao"])].append(c)
    for o, l in por_org.items():
        t = sum(c["valor"] for c in l)
        g = Counter()
        for c in l:
            g[so_num(c["cnpj_fornecedor"])[:8]] += c["valor"]
        r, v = g.most_common(1)[0]
        if len(l) >= 10 and v / t >= 0.8:
            alertas.append({"tipo": "concentracao", "raiz": r, "nome": E[r]["nome"], "contrato": None, "valor": arred(v), "data": None, "quem": l[0]["orgao"], "uf": l[0]["uf"],
                            "motivo": f"{v / t * 100:.0f}% do valor dos {len(l)} contratos deste órgão que estão na base foi para um fornecedor"})

    # --- gravação: índice para busca e fatias com o detalhe
    cols = ["raiz", "nome", "uf", "contratos", "valor_contratos", "cota", "sancoes_vigentes", "sancoes", "multas", "divida", "rj", "balanco", "campanha"]
    linhas, fat = [], defaultdict(dict)
    for r, e in sorted(E.items()):
        vig = [s for s in e.get("sancao", []) if not s[4] or s[4] >= hoje]
        linhas.append([r, e["nome"], e["uf"], len(e.get("contrato", [])) or 0, arred(sum(c[6] or 0 for c in e.get("contrato", []) if c[0] not in suspeito), 0) or 0, arred((e.get("cota") or [0, 0, 0])[2], 0) or 0,
                       len(vig), len(e.get("sancao", [])), sum(m[1] for m in e.get("multa", [])), arred(e.get("divida"), 0) or 0, 1 if e.get("rj") else 0, 1 if e.get("balanco") else 0,
                       arred(sum(c[3] or 0 for c in e.get("campanha", [])), 0) or 0])
        e.pop("prio")
        fat[int(r) % FATIAS][r] = {k: v for k, v in e.items() if v is not None}
    # colunas em vez de linhas: comprime melhor
    n = salvar(saida, "emp/indice", {"cols": cols, "v": [list(c) for c in zip(*linhas)], "fatias": FATIAS, "coletado_em": coleta, "fontes": FONTES, "parlamentares": nomes_par,
                                     "base": {"contratos": len(contratos), "sancoes": len(sanc), "pares_cota": len(cota)},
                                     "limites": [f"{fora_cota:,} fornecedores da cota com menos de R$ 100 mil no período e sem registro em outra base ficam fora do índice.".replace(",", "."),
                                                 f"{sum(invalidos.values())} contratos sem CNPJ válido de fornecedor (pessoa física, estrangeiro ou erro de digitação) não entram.",
                                                 "Contratos: amostra dos 5.234 contratos guardados do PNCP (3 mil de maior valor e 3 mil mais novos), não todos os contratos do país.",
                                                 f"{len(suspeito)} contratos com valor a conferir aparecem na ficha da empresa, mas ficam fora das somas e dos rankings.",
                                                 "Dívida ativa: só as 300 maiores devedoras e as 300 empresas de maior capital."]}, gz=True)
    for i in range(FATIAS):
        n += salvar(saida, f"emp/{i}", fat[i], gz=True)
    # caminho de volta (para abrir o grafo aos poucos): do órgão e do parlamentar para as empresas
    org = {}
    for o, l in por_org.items():
        g = defaultdict(lambda: [0, 0.0])
        for c in l:
            x = g[so_num(c["cnpj_fornecedor"])[:8]]
            x[0] += 1
            x[1] += c["valor"]
        org[o] = [l[0]["orgao"], l[0]["uf"], l[0]["esfera"], len(l), arred(sum(c["valor"] for c in l)), sorted(([r, a, arred(b)] for r, (a, b) in g.items()), key=lambda x: -x[2])[:40]]
    de_id, parl = {v: k for k, v in par.items()}, {}
    for r, l in por_emp.items():
        for quem, pid, k, v, a0, a1, *_ in l:
            q = parl.setdefault(quem, [nomes_par[quem], pid, 0, 0.0, [], []])
            q[2] += k
            q[3] += v
            if r in E:
                q[4].append([r, k, v, a0, a1])
    for r, e in E.items():
        for pid, ano, cargo, v, _ in e.get("campanha", []):
            q = parl.get(de_id.get(pid))
            if q:
                q[5].append([r, ano, cargo, v])
    for q in parl.values():
        q[3] = arred(q[3])
        q[4], q[5] = sorted(q[4], key=lambda x: -x[2])[:40], sorted(q[5], key=lambda x: -(x[3] or 0))[:20]
    n += salvar(saida, "emp/orgaos", org, gz=True) + salvar(saida, "emp/parl", parl, gz=True)
    print("órgãos", len(org), "parlamentares", len(parl))
    print("empresas", len(E), "MB", round(n / 1e6, 2), "alertas", Counter(a["tipo"] for a in alertas), dict(invalidos), "cota fora", fora_cota)
    return {"alertas": alertas, "n": len(E)}
