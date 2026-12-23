"""Auditoria da cópia dos dados (site/dados ou a pasta baixada do Artifact), sem banco e sem alterar nada.

    python -m scripts.v2.auditar <pasta_do_site> [saida.json]

Cada regra devolve uma ocorrência com: o que é, gravidade, quantos registros, exemplos com o identificador, regra usada,
limitação e o tratamento da V2. Uma ocorrência é um pedido de conferência, nunca acusação de irregularidade.
"""
from __future__ import annotations

import datetime as dt
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path


class Copia:
    """Lê a cópia com a mesma prioridade do site: pacote (p/) antes da parte (s<N>), seguindo os arquivos g/."""

    def __init__(self, pasta: str | Path):
        self.raiz = Path(pasta) / "dados"
        self.manifest = json.loads((self.raiz / "manifest.json").read_text("utf-8"))
        self.d: dict = {}
        for f in sorted(self.raiz.glob("s*.json")):
            self.d.update(self._json(f))
        for arq, p in (self.manifest.get("pacotes") or {}).items():
            if not (self.raiz / arq).exists():
                continue
            P = self._json(self.raiz / arq)
            for k in p.get("chaves", []):
                if k in P:
                    self.d[k] = P[k]

    @staticmethod
    def _json(f: Path):
        return descomprime(json.loads(f.read_text("utf-8")))

    def __getitem__(self, k):
        v = self.d.get(k)
        if isinstance(v, dict) and "__arquivo" in v:
            v = self.d[k] = self._json(self.raiz / v["__arquivo"])
        if isinstance(v, dict) and "__status" in v:
            return None
        return v

    def chaves(self, padrao: str):
        r = re.compile(padrao)
        return [k for k in self.d if r.match(k)]


def descomprime(v):
    if isinstance(v, dict) and set(v) == {"__gz"}:
        import base64
        import gzip
        return json.loads(gzip.decompress(base64.b64decode(v["__gz"])))
    return v


def norm(t) -> str:
    t = unicodedata.normalize("NFD", str(t or ""))
    return re.sub(r"[^A-Z0-9 ]+", " ", "".join(c for c in t if not unicodedata.combining(c)).upper()).strip()


def cnpj_valido(c: str) -> bool:
    if not re.fullmatch(r"\d{14}", c or "") or len(set(c)) == 1:
        return False
    for n in (12, 13):
        pesos = ([5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] if n == 12 else [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
        r = sum(int(a) * b for a, b in zip(c[:n], pesos)) % 11
        if int(c[n]) != (0 if r < 2 else 11 - r):
            return False
    return True


def contratos_unicos(C: Copia) -> list[dict]:
    vistos = {}
    for k in ("/contratos?ordenar=valor", "/contratos?ordenar=data"):
        for x in (C[k] or {}).get("itens", []):
            vistos[x["id"]] = x
    return list(vistos.values())


# contrato municipal alto demais para o tamanho da cidade: valor por morador acima deste teto pede conferência
TETO_POR_MORADOR = 10_000.0
TETO_ABSOLUTO = 1_000_000_000.0


def contrato_a_conferir(c: dict, pop: dict) -> str | None:
    """Motivo para conferir o valor (ou None). Não corrige nem diz que está errado."""
    v = c.get("valor") or 0
    if c.get("esfera") == "M":
        p = pop.get((c.get("uf"), norm(c.get("municipio"))))
        if p and v / p >= TETO_POR_MORADOR and v >= 5e6:
            return f"valor equivale a R$ {v / p:,.0f} por morador ({p:,} habitantes)".replace(",", ".")
        if v >= TETO_ABSOLUTO and not (p and p > 1_000_000):
            return "contrato municipal de R$ 1 bilhão ou mais fora das cidades com mais de 1 milhão de moradores"
    return None


def auditar(C: Copia, hoje: dt.date | None = None, maximo: int = 12) -> dict:
    hoje = hoje or dt.date.today()
    oc: list[dict] = []

    def ocorre(codigo, area, titulo, gravidade, n, exemplos, regra, tratamento, limite="", base=None):
        if n:
            oc.append({"codigo": codigo, "area": area, "titulo": titulo, "gravidade": gravidade, "n": n, "base": base,
                       "exemplos": exemplos[:maximo], "regra": regra, "tratamento": tratamento, "limite": limite})

    # --- gastos: falta de dado que virou zero
    zeros = []
    for k in C.chaves(r"^/gastos/evolucao\?"):
        for x in C[k] or []:
            if x.get("liquidado") == 0:
                zeros.append({"consulta": k, "ano": x["ano"]})
    uniao = [z for z in zeros if z["consulta"] == "/gastos/evolucao?esfera=U"]
    ocorre("gastos-zero", "Gastos públicos", "Série de gastos com ano zerado porque o dado não foi lido", "alta", len(zeros), uniao + zeros,
           "liquidado = 0 num ano inteiro de um ente que publica despesa",
           "União 2015 e 2016 relidas no SICONFI; os outros entes aparecem como “sem dado”, nunca zero.",
           "O SICONFI usava outro nome de coluna até 2016 (“Até o Bimestre (d)”), que o coletor não reconhecia.")
    # --- salto do refinanciamento
    ev = {x["ano"]: x["liquidado"] for x in C["/gastos/evolucao?esfera=U"] or []}
    if ev.get(2022) and ev.get(2021) and ev.get(2023) and ev[2022] > 1.3 * ev[2021] and ev[2022] > 1.3 * ev[2023]:
        ocorre("gastos-uniao-2022", "Gastos públicos", "Gasto da União em 2022 inclui rolagem da dívida e não se compara com os outros anos", "alta", 1,
               [{"ano": 2022, "valor": ev[2022]}], "ano mais de 30% acima do anterior e do seguinte",
               "A V2 mostra a série comparável (sem o refinanciamento da dívida) e avisa o que foi separado.",
               "Só em 2022 o RREO da União trouxe as subfunções 843 e 844 (refinanciamento) dentro de Encargos Especiais.")
    # --- órgãos: liquidado não vem no arquivo
    sem_liq = [k for k in C.chaves(r"^/orgaos\?ano=") if (C[k] or {}).get("itens") and all((x.get("liquidado") or 0) == 0 for x in C[k]["itens"])]
    ocorre("orgaos-liquidado", "Órgãos", "Valor liquidado aparece como zero em todos os órgãos", "media", len(sem_liq), [{"consulta": k} for k in sem_liq],
           "liquidado = 0 em todos os órgãos do ano", "A V2 mostra “a fonte não informa” na etapa Liquidação dos órgãos.",
           "O arquivo anual do Portal da Transparência não traz a coluna.")
    # --- somas que precisam fechar
    for k in C.chaves(r"^/gastos/funcao\?"):
        v = C[k]
        if v and v.get("total_liquidado") and abs(sum((f["liquidado"] or 0) for f in v["funcoes"]) - v["total_liquidado"]) > 1:
            ocorre("soma-funcao", "Gastos públicos", "Funções não somam o total", "alta", 1, [{"consulta": k}], "soma das funções = total", "A conferir")
    for k in C.chaves(r"^/orgaos\?ano="):
        v = C[k]
        if v and v.get("total_pago") and abs(sum((o["pago"] or 0) for o in v["itens"]) / v["total_pago"] - 1) > 0.001:
            ocorre("soma-orgaos", "Órgãos", "Órgãos não somam o total pago", "alta", 1, [{"consulta": k}], "soma dos órgãos = total", "A conferir")
    # --- municípios
    mun = (C["/municipios"] or {}).get("itens", [])
    pop = {(m["uf"], norm(m["nome"])): m["populacao"] for m in mun if m.get("populacao")}
    semp = [m for m in mun if not m.get("populacao")]
    ocorre("mun-pop", "Municípios", "Municípios sem população", "media", len(semp), [{"codigo": m["codigo_ibge"], "nome": m["nome"], "uf": m["uf"]} for m in semp],
           "população vazia", "Fica “sem dado” e fora das contas por habitante.", base=len(mun))
    sempib = [m for m in mun if not m.get("pib")]
    ocorre("mun-pib", "Municípios", "Municípios sem PIB", "baixa", len(sempib), [{"codigo": m["codigo_ibge"], "nome": m["nome"], "uf": m["uf"]} for m in sempib],
           "PIB vazio", "Fica “sem dado”.", "Boa Esperança do Norte (MT) foi instalado em 2025; o PIB municipal mais novo é de 2023.", base=len(mun))
    # --- contratos
    ct = contratos_unicos(C)
    sus = [(contrato_a_conferir(c, pop), c) for c in ct]
    sus = sorted([(m, c) for m, c in sus if m], key=lambda x: -(x[1]["valor"] or 0))
    ex = lambda c, **k: {"id": c["id"], "numero": c["numero_controle"], "orgao": c["orgao"], "uf": c["uf"], "fornecedor": c["fornecedor"], "valor": c["valor"], **k}  # noqa: E731
    ocorre("contrato-valor", "Contratos", "Contratos municipais com valor alto demais para o tamanho da cidade", "alta", len(sus), [ex(c, motivo=m) for m, c in sus],
           f"valor ≥ R$ {TETO_POR_MORADOR:,.0f} por morador (e ≥ R$ 5 mi), ou ≥ R$ 1 bi fora das cidades com mais de 1 milhão de moradores".replace(",", "."),
           "Continua visível com “valor a conferir” e sai das somas e rankings da V2.", "Pode ser erro de digitação no PNCP ou contrato regional/consórcio.", len(ct))
    fut = [c for c in ct if (c.get("data_assinatura") or "") > hoje.isoformat()]
    ocorre("contrato-futuro", "Contratos", "Contratos com data de assinatura no futuro", "media", len(fut), [ex(c, data=c["data_assinatura"]) for c in fut],
           "data de assinatura depois de hoje", "Marcados com “data a conferir”.", base=len(ct))
    inv = [c for c in ct if c.get("vigencia_fim") and c.get("data_assinatura") and c["vigencia_fim"] < c["data_assinatura"]]
    ocorre("contrato-vigencia", "Contratos", "Vigência termina antes da assinatura", "media", len(inv), [ex(c, data=c["data_assinatura"], fim=c["vigencia_fim"]) for c in inv],
           "fim da vigência < assinatura", "Marcados com “data a conferir”.", "Contratos registrados depois de executados também caem aqui.", len(ct))
    g = defaultdict(list)
    for c in ct:
        if (c.get("valor") or 0) >= 10_000:
            g[(c["cnpj_orgao"], c["cnpj_fornecedor"], c["valor"], norm(c["objeto"])[:200])].append(c)
    dup = sorted([v for v in g.values() if len(v) > 1], key=lambda v: -(v[0]["valor"] * (len(v) - 1)))
    ocorre("contrato-repetido", "Contratos", "Contratos iguais publicados mais de uma vez", "media", len(dup),
           [ex(v[0], vezes=len(v), numeros=[c["numero_controle"] for c in v][:4]) for v in dup],
           "mesmo órgão (CNPJ), fornecedor (CNPJ), valor e objeto, com números de controle diferentes", "Nas somas da V2, cada grupo conta uma vez.",
           "Podem ser contratos diferentes de verdade (lotes ou parcelas iguais).", len(ct))
    cn = [c for c in ct if len(c.get("cnpj_fornecedor") or "") == 14 and not cnpj_valido(c["cnpj_fornecedor"])]
    ocorre("contrato-cnpj", "Contratos", "CNPJ do fornecedor inválido", "media", len(cn), [ex(c, cnpj=c["cnpj_fornecedor"]) for c in cn], "dígitos verificadores", "Não entra nos cruzamentos.", base=len(ct))
    zero = [c for c in ct if not c.get("valor")]
    ocorre("contrato-sem-valor", "Contratos", "Contratos sem valor informado", "baixa", len(zero), [ex(c) for c in zero], "valor vazio ou zero", "Mostrado como “não informado”.", base=len(ct))
    # --- obras
    ob = (C["/obras"] or {}).get("itens", [])
    exo = lambda o, **k: {"id": o["id"], "id_unico": o["id_unico"], "nome": o["nome"][:110], "uf": o["uf"], "situacao": o["situacao"], "valor": o["valor_previsto"], **k}  # noqa: E731
    vs = [o for o in ob if o.get("valor_suspeito")]
    ocorre("obra-valor", "Obras", "Obras com valor fora do possível", "alta", len(vs), [exo(o) for o in vs], "regra de app/obras_valor.py", "Fora das somas; visível com “a conferir”.", base=len(ob))
    parada = [o for o in ob if o.get("fim_previsto") and o["fim_previsto"] < (hoje - dt.timedelta(days=5 * 365)).isoformat() and norm(o["situacao"]) in ("CADASTRADA", "EXECUCAO", "EM EXECUCAO")]
    parada.sort(key=lambda o: -(o["valor_previsto"] or 0))
    ocorre("obra-sem-atualizacao", "Obras", "Obras com prazo vencido há mais de 5 anos e ainda abertas no cadastro", "media", len(parada), [exo(o, fim=o["fim_previsto"]) for o in parada],
           "fim previsto há mais de 5 anos e situação Cadastrada ou Em execução", "Aparecem em Inconsistências; a situação publicada não é alterada.",
           "Pode ser cadastro não atualizado, e não obra parada.", len(ob))
    dobra = [o for o in ob if o.get("inicio_previsto") and o.get("fim_previsto") and o["fim_previsto"] < o["inicio_previsto"]]
    ocorre("obra-datas", "Obras", "Obras com fim previsto antes do início", "baixa", len(dobra), [exo(o, inicio=o["inicio_previsto"], fim=o["fim_previsto"]) for o in dobra], "fim < início", "Prazo não calculado.", base=len(ob))
    # --- Congresso
    par = (C["/parlamentares"] or {}).get("itens", [])
    ex_c = [p for p in par if p["casa"] == "camara" and p["em_exercicio"]]
    ex_s = [p for p in par if p["casa"] == "senado" and p["em_exercicio"]]
    CAD = dict(SP=70, MG=53, RJ=46, BA=39, RS=31, PR=30, PE=25, CE=22, MA=18, GO=17, PA=17, SC=16, PB=12, ES=10, PI=10, AL=9, AC=8, AM=8, AP=8, DF=8, MT=8, MS=8, RN=8, RO=8, RR=8, SE=8, TO=8)
    passa = {u: n for u, n in Counter(p["uf"] for p in ex_c).items() if n > CAD.get(u, 99)}
    if len(ex_c) != 513 or len(ex_s) != 81:
        ocorre("congresso-cadeiras", "Congresso", "Parlamentares “em exercício” não batem com o número de cadeiras", "alta", abs(len(ex_c) - 513) + abs(len(ex_s) - 81),
               [{"casa": "Câmara", "em_exercicio": len(ex_c), "cadeiras": 513, "estados_acima": passa}, {"casa": "Senado", "em_exercicio": len(ex_s), "cadeiras": 81}],
               "513 deputados e 81 senadores", "A V2 confere com a lista atual da Câmara e do Senado.", "Suplentes que votaram e já saíram continuavam marcados.")
    rep = [n for n, q in Counter((p["casa"], norm(p["nome"])) for p in par).items() if q > 1]
    ocorre("congresso-nomes", "Congresso", "Nomes parlamentares repetidos na mesma casa", "baixa", len(rep), [{"casa": a, "nome": b} for a, b in rep], "mesmo nome e casa",
           "Nunca ligados a outras bases só pelo nome.", base=len(par))
    # --- fontes
    fs = (C["/fontes/status"] or {}).get("fontes", [])
    nunca = [f for f in fs if f["situacao"] == "nunca_coletada"]
    if len(nunca) == len(fs) and fs:
        ocorre("fontes-status", "Fontes", "O painel publicado diz que nenhuma fonte foi coletada", "alta", len(nunca), [{"tarefa": f["tarefa"]} for f in nunca], "todas com situação nunca_coletada",
               "Trocado pela Central de Fontes da V2, que lê a data real de cada conjunto.", "A cópia foi exportada de um banco sem a tabela de coletas.", len(fs))
    # --- idade da cópia
    ger = dt.date.fromisoformat(C.manifest["gerado_em"][:10])
    idade = (hoje - ger).days
    ocorre("copia-idade", "Geral", f"A cópia dos dados tem {idade} dias", "media", 1 if idade > 30 else 0, [{"gerado_em": C.manifest["gerado_em"]}], "mais de 30 dias",
           "Toda tela da V2 mostra a data de referência; séries do Banco Central e listas do Congresso foram relidas.")
    # --- contadores
    ct2 = C["/contadores"] or {}
    if ct2.get("impostometro"):
        ocorre("contadores-projecao", "Contadores", "Impostômetro e gastômetro seguem contando por projeção depois da última leitura", "media", 1, [{"base": ct2["impostometro"].get("base")}],
               "leitura com mais de 24 horas", "A V2 separa “última leitura” de “estimativa agora”.")
    # --- escândalos: toda pessoa com fonte
    semf = []
    for k in C.chaves(r"^/escandalos/[a-z]"):
        for p in (C[k] or {}).get("pessoas", []) or (C[k] or {}).get("envolvidos", []) or []:
            if not (p.get("fonte") or p.get("fontes") or p.get("situacao_fonte")):
                semf.append({"caso": k, "nome": p.get("nome")})
    ocorre("escandalo-fonte", "Escândalos", "Pessoa citada sem link de fonte", "alta", len(semf), semf, "todo nome precisa de fonte", "Retirar até haver fonte.")
    # --- respostas vazias na cópia
    vaz = Counter(re.sub(r"[0-9A-Z]{2,}[0-9-]*", "*", k.split("?")[0]) for k, v in C.d.items() if isinstance(v, dict) and "__status" in v)
    ocorre("respostas-vazias", "Geral", "Consultas guardadas como “sem dados”", "baixa", sum(vaz.values()), [{"grupo": a, "n": b} for a, b in vaz.most_common(12)],
           "resposta 404 guardada na cópia", "Mostradas como “não faz parte desta cópia”. Não são erro: a maior parte são combinações que não existem (ex.: 2º turno num estado decidido no 1º).", base=len(C.d))
    ordem = {"alta": 0, "media": 1, "baixa": 2}
    oc.sort(key=lambda x: (ordem[x["gravidade"]], -x["n"]))
    return {"gerado_em": hoje.isoformat(), "copia_de": C.manifest["gerado_em"], "consultas": len(C.d), "ocorrencias": oc,
            "aviso": "Ocorrências são pedidos de conferência feitos por regra automática. Não indicam irregularidade, fraude nem crime."}


if __name__ == "__main__":
    r = auditar(Copia(sys.argv[1]))
    if len(sys.argv) > 2:
        Path(sys.argv[2]).parent.mkdir(parents=True, exist_ok=True)
        Path(sys.argv[2]).write_text(json.dumps(r, ensure_ascii=False), "utf-8")
    for o in r["ocorrencias"]:
        print(f"[{o['gravidade']:5}] {o['n']:>6} {('/' + str(o['base'])) if o['base'] else '':>7} {o['titulo']}")
        print("        ", json.dumps(o["exemplos"][:2], ensure_ascii=False)[:330])
