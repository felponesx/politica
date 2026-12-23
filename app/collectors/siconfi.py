"""Finanças dos estados — API do SICONFI (Tesouro Nacional).
Docs: https://apidatalake.tesouro.gov.br/docs/siconfi/

- Arrecadação/receitas: RREO Anexo 01 (balanço orçamentário) e Anexo 03 (receita corrente líquida)
- Dívida: RGF Anexo 02 (dívida consolidada líquida)
"""
from sqlalchemy import select

from app import http
from app.collectors.base import registrar_coleta
from app.models import Registro
from app.utils import CODIGO_IBGE_POR_UF, UFS, hash_curto, para_float, upsert

BASE = "https://apidatalake.tesouro.gov.br/ords/siconfi/tt"


def _pedir(url: str, params: dict) -> dict:
    """GET com espera longa em 429: o SICONFI limita por minuto e o retry curto do http.get (~30 s) não basta."""
    import time

    import httpx
    for tentativa in range(1, 7):
        try:
            return http.get_json(url, params=params) or {}
        except httpx.HTTPStatusError as e:
            if e.response is None or e.response.status_code != 429 or tentativa == 6:
                raise
            time.sleep(min(60 * tentativa, 300))
    return {}


def paginar(endpoint: str, params: dict):
    offset = 0
    while True:
        resp = _pedir(f"{BASE}/{endpoint}", {**params, "offset": offset})
        itens = resp.get("items", [])
        yield from itens
        if not resp.get("hasMore") or not itens:
            break
        offset += len(itens)


def _salvar(db, tipo: str, uf: str, ano: int, item: dict):
    chave = hash_curto(uf, ano, item.get("periodo"), item.get("cod_conta"), item.get("conta"), item.get("coluna"))
    upsert(db, Registro, {"fonte": "siconfi", "tipo": tipo, "chave": chave}, {
        "uf": uf, "ano": ano, "titulo": item.get("conta"), "valor": para_float(item.get("valor")), "dados": item,
    })


def coletar_receitas_estados(ano: int, bimestre: int = 6, ufs: list[str] | None = None):
    """RREO Anexo 01 (receitas/despesas orçamentárias) e Anexo 03 (RCL) de cada estado."""
    with registrar_coleta("siconfi", "receitas_estados", ano=ano, bimestre=bimestre) as (db, n):
        for uf in ufs or UFS:
            for anexo, tipo in (("RREO-Anexo 01", "rreo-anexo01"), ("RREO-Anexo 03", "rreo-anexo03-rcl")):
                for item in paginar("rreo", {
                    "an_exercicio": ano, "nr_periodo": bimestre, "co_tipo_demonstrativo": "RREO",
                    "no_anexo": anexo, "co_esfera": "E", "id_ente": CODIGO_IBGE_POR_UF[uf],
                }):
                    _salvar(db, tipo, uf, ano, item)
                    n += 1
            db.commit()
    return n.itens


def coletar_divida_estados(ano: int, quadrimestre: int = 3, ufs: list[str] | None = None):
    """RGF Anexo 02 — dívida consolidada de cada estado (poder Executivo)."""
    with registrar_coleta("siconfi", "divida_estados", ano=ano, quadrimestre=quadrimestre) as (db, n):
        for uf in ufs or UFS:
            for item in paginar("rgf", {
                "an_exercicio": ano, "in_periodicidade": "Q", "nr_periodo": quadrimestre,
                "co_tipo_demonstrativo": "RGF", "no_anexo": "RGF-Anexo 02", "co_esfera": "E",
                "co_poder": "E", "id_ente": CODIGO_IBGE_POR_UF[uf],
            }):
                _salvar(db, "rgf-anexo02-divida", uf, ano, item)
                n += 1
            db.commit()
    return n.itens


# ---------- despesa por função (RREO Anexo 02) ----------
from app.utils import sem_acento  # noqa: E402

# As 28 funções de governo (Portaria MOG 42/1999). Linhas com outros nomes são subfunções e ficam de fora.
FUNCOES = ["Legislativa", "Judiciária", "Essencial à Justiça", "Administração", "Defesa Nacional",
           "Segurança Pública", "Relações Exteriores", "Assistência Social", "Previdência Social", "Saúde",
           "Trabalho", "Educação", "Cultura", "Direitos da Cidadania", "Urbanismo", "Habitação", "Saneamento",
           "Gestão Ambiental", "Ciência e Tecnologia", "Agricultura", "Organização Agrária", "Indústria",
           "Comércio e Serviços", "Comunicações", "Energia", "Transporte", "Desporto e Lazer", "Encargos Especiais"]
_FUNCOES_NORM = {sem_acento(f): f for f in FUNCOES}

# Código IBGE das 27 capitais (esfera municipal)
CAPITAIS = {"RO": 1100205, "AC": 1200401, "AM": 1302603, "RR": 1400100, "PA": 1501402, "AP": 1600303,
            "TO": 1721000, "MA": 2111300, "PI": 2211001, "CE": 2304400, "RN": 2408102, "PB": 2507507,
            "PE": 2611606, "AL": 2704302, "SE": 2800308, "BA": 2927408, "MG": 3106200, "ES": 3205309,
            "RJ": 3304557, "SP": 3550308, "PR": 4106902, "SC": 4205407, "RS": 4314902, "MS": 5002704,
            "MT": 5103403, "GO": 5208707, "DF": 5300108}


def _nome_funcao(conta: str | None) -> str | None:
    import re
    s = sem_acento(re.sub(r"\(.*?\)|[0-9]+", "", conta or "")).strip(" -.")
    return _FUNCOES_NORM.get(s)


def somar_funcoes(itens) -> dict:
    """{função: {"dotacao", "empenhado", "liquidado"}} a partir das linhas do Anexo 02."""
    out = {}
    for it in itens:
        f = _nome_funcao(it.get("conta"))
        if not f:
            continue
        col = sem_acento(it.get("coluna") or "")
        campo = ("empenhado" if "EMPENHADAS ATE O BIMESTRE" in col else
                 "liquidado" if "LIQUIDADAS ATE O BIMESTRE" in col else
                 "dotacao" if "DOTACAO ATUALIZADA" in col else None)
        v = para_float(it.get("valor"))
        if not campo or v is None:
            continue
        d = out.setdefault(f, {"dotacao": None, "empenhado": None, "liquidado": None})
        # a mesma função pode aparecer de novo no bloco intraorçamentário (valor menor): fica o maior
        d[campo] = v if d[campo] is None else max(d[campo], v)
    return out


def coletar_despesas_funcao(ano: int, bimestre: int = 6, esferas: list[str] | None = None, ufs: list[str] | None = None):
    """Despesa por função da União (U), dos estados (E) e das capitais (C). Ex.: esferas=U,E,C."""
    esferas = [e.upper() for e in (esferas or ["U", "E", "C"])]
    entes = []
    if "M" in esferas:  # todos os municípios (requer ibge-municipios); demora: ~5.570 consultas
        from sqlalchemy import select as _sel

        from app.db import SessionLocal
        from app.models import Municipio
        _db = SessionLocal()
        try:
            capitais = set(CAPITAIS.values())
            for m in _db.scalars(_sel(Municipio).where(Municipio.uf.in_(ufs or UFS))):
                if int(m.codigo_ibge) not in capitais or "C" not in esferas:
                    entes.append(("M", int(m.codigo_ibge), m.uf, f"Prefeitura de {m.nome}"))
        finally:
            _db.close()
    if "U" in esferas:
        entes.append(("U", 1, None, "União"))
    for uf in ufs or UFS:
        if "E" in esferas:
            entes.append(("E", CODIGO_IBGE_POR_UF[uf], uf, f"Governo do estado ({uf})"))
        if "C" in esferas:
            entes.append(("M", CAPITAIS[uf], uf, f"Prefeitura da capital ({uf})"))
    with registrar_coleta("siconfi", "despesas_funcao", ano=ano, bimestre=bimestre, esferas=",".join(esferas)) as (db, n):
        for esfera, id_ente, uf, rotulo in entes:
            itens = list(paginar("rreo", {"an_exercicio": ano, "nr_periodo": bimestre, "co_tipo_demonstrativo": "RREO",
                                          "no_anexo": "RREO-Anexo 02", "co_esfera": esfera, "id_ente": id_ente}))
            ente = (itens[0].get("instituicao") if itens else None) or rotulo
            for funcao, v in somar_funcoes(itens).items():
                upsert(db, Registro, {"fonte": "siconfi", "tipo": "despesa_funcao",
                                      "chave": f"{esfera}-{id_ente}-{ano}-{funcao}"},
                       {"uf": uf, "ano": ano, "titulo": funcao, "valor": v["liquidado"],
                        "dados": {**v, "esfera": ("C" if id_ente in CAPITAIS.values() else "M") if esfera == "M" else esfera,
                                  "id_ente": id_ente,
                                  "ente": ente, "bimestre": bimestre}})
                n += 1
            db.commit()
    return n.itens


# ---------- tributos próprios de estados e municípios (RREO Anexo 03, últimos 12 meses) ----------
# O impostômetro precisa dos impostos estaduais (ICMS, IPVA, ITCD) e municipais (ISS, IPTU, ITBI), que a Receita
# Federal não arrecada. O Anexo 03 (Receita Corrente Líquida) traz cada um com a coluna "TOTAL (ÚLTIMOS 12 MESES)".
TRIBUTOS = {"icms": r"^icms\b", "ipva": r"^ipva\b", "itcd": r"^itc(m)?d\b", "iss": r"^iss(qn)?\b", "iptu": r"^iptu\b",
            "itbi": r"^itbi\b", "irrf": r"^irrf\b"}


def tributos_anexo03(itens: list[dict]) -> dict | None:
    """{"total": impostos, taxas e contribuições de melhoria em 12 meses, "por_tributo": {...}} de um ente."""
    import re as _re
    total, por = None, {}
    for it in itens:
        if not _re.search(r"total.*12\s*meses", sem_acento(str(it.get("coluna") or "")).lower()):
            continue
        conta = sem_acento(str(it.get("conta") or "")).lower().strip()
        cod = str(it.get("cod_conta") or "").lower()
        v = para_float(it.get("valor"))
        if v is None:
            continue
        if total is None and (conta.startswith("impostos, taxas e contribuicoes de melhoria")
                              or "impostostaxasecontribuicoesdemelhoria" in cod):
            total = v
            continue
        for k, rx in TRIBUTOS.items():
            if k not in por and _re.search(rx, conta):
                por[k] = v
    if total is None and por:
        total = sum(por.values())
    return {"total": round(total, 2), "por_tributo": {k: round(v, 2) for k, v in por.items()}} if total else None


def coletar_tributos_entes(ano: int, bimestre: int = 6, esferas: list[str] | None = None, ufs: list[str] | None = None):
    """Impostos próprios em 12 meses de cada estado (E) e de cada município (M; precisa de ibge-municipios)."""
    esferas = [e.upper() for e in (esferas or ["E", "M"])]
    entes = [("E", CODIGO_IBGE_POR_UF[uf], uf) for uf in (ufs or UFS) if "E" in esferas]
    pequenos: set[int] = set()
    if "M" in esferas:
        from app.db import SessionLocal
        from app.models import Municipio
        with SessionLocal() as _db:
            for m in _db.scalars(select(Municipio).where(Municipio.uf.in_(ufs or UFS))):
                entes.append(("M", int(m.codigo_ibge), m.uf))
                if m.populacao and m.populacao < 50_000:
                    pequenos.add(int(m.codigo_ibge))
    with registrar_coleta("siconfi", "tributos_entes", ano=ano, bimestre=bimestre, esferas=",".join(esferas)) as (db, n):
        sem = 0
        for k, (esfera, id_ente, uf) in enumerate(entes):
            itens, _ = anexo_rreo("RREO-Anexo 03", esfera, id_ente, ano, bimestre, id_ente in pequenos)
            t = tributos_anexo03(itens)
            if not t:
                sem += 1
                continue
            upsert(db, Registro, {"fonte": "siconfi", "tipo": "tributos_ente", "chave": f"{esfera}-{id_ente}-{ano}"},
                   {"uf": uf, "ano": ano, "titulo": (itens[0].get("instituicao") if itens else None) or str(id_ente),
                    "valor": t["total"], "dados": {**t, "esfera": esfera, "id_ente": id_ente, "bimestre": bimestre}})
            n += 1
            if k % 200 == 0:
                db.commit()
        if sem:
            n.avisos.append(f"{sem} de {len(entes)} entes sem o Anexo 03 de {ano} (não entregaram ou mudou o formato)")
    return n.itens


def saude_minimo_anexo14(itens: list[dict]) -> dict | None:
    """Mínimo constitucional em saúde do RREO Anexo 14 (demonstrativo simplificado): despesa com ações e serviços públicos de
    saúde (ASPS) paga com impostos, o % mínimo (15% municípios, 12% estados) e o % aplicado até o bimestre. Sem as duas
    porcentagens: None (não entregou ou mudou o formato) — nunca vira zero."""
    alvo = [x for x in itens if "SAÚDE" in (x.get("conta") or "").upper() and "AÇÕES E SERVIÇOS" in (x.get("conta") or "").upper()]
    col = lambda t: next((para_float(x.get("valor")) for x in alvo if t in (x.get("coluna") or "")), None)  # noqa: E731
    minimo, aplicado, valor = col("Mínimo a Aplicar"), col("% Aplicado"), col("Valor Apurado")
    if minimo is None or aplicado is None:
        return None
    suspeito = minimo_suspeito(aplicado)
    return {"valor_asps": valor, "pct_minimo": minimo, "pct_aplicado": aplicado, "cumpriu": None if suspeito else aplicado >= minimo,
            "suspeito": suspeito, "conta": alvo[0].get("conta") if alvo else None}


def minimo_suspeito(pct) -> bool:
    """% aplicado em saúde fora do possível: abaixo de 1% (parece fração digitada: 0,2 em vez de 20%) ou acima de 100% (mais que toda a
    receita de impostos). O número declarado continua guardado; a tela mostra "a conferir" e ele não conta como cumpriu/não cumpriu."""
    return pct is not None and (pct < 1 or pct > 100)


def anexo_rreo(anexo: str, esfera: str, id_ente: int, ano: int, bimestre: int, pequeno: bool = False) -> tuple[list[dict], str | None]:
    """Itens de um anexo do RREO do ente no RREO ou no "RREO Simplificado" (que as prefeituras com menos de 50 mil habitantes podem
    entregar — em 2025 foram ~3.250 das 5.570; para elas, tenta o simplificado primeiro)."""
    for tipo in (("RREO Simplificado", "RREO") if pequeno else ("RREO", "RREO Simplificado")):
        try:
            itens = list(paginar("rreo", {"an_exercicio": ano, "nr_periodo": bimestre, "co_tipo_demonstrativo": tipo,
                                          "no_anexo": anexo, "co_esfera": esfera, "id_ente": id_ente}))
        except Exception:  # noqa: BLE001
            itens = []
        if itens:
            return itens, tipo
    return [], None


def coletar_saude_minimo(ano: int, bimestre: int = 6, esferas: list[str] | None = None, ufs: list[str] | None = None, ids: list[int] | None = None):
    """% da receita de impostos aplicado em saúde por estado (E) e município (M) — RREO Anexo 14 do SICONFI, o mesmo cálculo do
    SIOPS/LC 141/2012. O SIOPS (siops.datasus.gov.br) recusa o acesso automatizado (BigIP 426/502); o SICONFI traz o resumo oficial
    que o próprio ente entrega ao Tesouro (RREO ou RREO Simplificado). Ente sem o anexo fica contado em "sem_entrega" (dado
    indisponível, não zero). `ids` refaz só alguns entes (os outros registros ficam)."""
    esferas = [e.upper() for e in (esferas or ["E", "M"])]
    if isinstance(ids, str):
        ids = ids.split(",")
    so = {int(i) for i in ids} if ids else None
    entes = [("E", CODIGO_IBGE_POR_UF[uf], uf) for uf in (ufs or UFS) if "E" in esferas]
    pequenos: set[int] = set()
    if "M" in esferas:
        from app.db import SessionLocal
        from app.models import Municipio
        with SessionLocal() as _db:
            for m in _db.scalars(select(Municipio).where(Municipio.uf.in_(ufs or UFS))):
                entes.append(("M", int(m.codigo_ibge), m.uf))
                if m.populacao and m.populacao < 50_000:
                    pequenos.add(int(m.codigo_ibge))
    todos = entes
    if so:
        entes = [e for e in entes if e[1] in so]
    with registrar_coleta("siconfi", "saude_minimo", ano=ano, bimestre=bimestre, esferas=",".join(esferas)) as (db, n):
        for k, (esfera, id_ente, uf) in enumerate(entes):
            itens, tipo = anexo_rreo("RREO-Anexo 14", esfera, id_ente, ano, bimestre, id_ente in pequenos)
            m = saude_minimo_anexo14(itens)
            if not m:
                continue
            upsert(db, Registro, {"fonte": "siconfi", "tipo": "saude_minimo", "chave": f"{esfera}-{id_ente}-{ano}"},
                   {"uf": uf, "ano": ano, "titulo": (itens[0].get("instituicao") if itens else None) or str(id_ente),
                    "valor": m["pct_aplicado"], "dados": {**m, "esfera": esfera, "id_ente": id_ente, "bimestre": bimestre, "demonstrativo": tipo}})
            n += 1
            if k % 200 == 0:
                db.commit()
        db.commit()
        # quem ficou sem o anexo, olhando o banco (vale também quando só alguns entes foram refeitos)
        tem = {c for c in db.scalars(select(Registro.chave).where(Registro.fonte == "siconfi", Registro.tipo == "saude_minimo", Registro.ano == ano))}
        sem: dict = {}
        for esfera, id_ente, uf in todos:
            if f"{esfera}-{id_ente}-{ano}" not in tem:
                sem.setdefault(f"{esfera}-{uf}", []).append(id_ente)
        upsert(db, Registro, {"fonte": "siconfi", "tipo": "saude_minimo_resumo", "chave": f"{ano}-{','.join(esferas)}"},
               {"ano": ano, "titulo": f"mínimo em saúde {ano}", "dados": {"ano": ano, "bimestre": bimestre, "entes": len(todos),
                                                                            "sem_entrega": {k: len(v) for k, v in sem.items()},
                                                                            "sem_entrega_ids": {k: v[:600] for k, v in sem.items()}}})
        faltam = sum(len(v) for v in sem.values())
        if faltam:
            n.avisos.append(f"{faltam} de {len(todos)} entes sem o Anexo 14 de {ano} (não entregaram ou mudou o formato)")
    return n.itens
