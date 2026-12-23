"""Peças comuns dos geradores da V2: leitura da cópia, tabela de municípios, gravação (JSON puro ou comprimido)."""
from __future__ import annotations

import base64
import gzip
import json
import re
from collections import defaultdict
from pathlib import Path

from .cpf import limpar

from .auditar import Copia, cnpj_valido, contratos_unicos, descomprime, norm  # noqa: F401  (reexportados)

UFS = ("AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO").split()
NOME_UF = {"Acre": "AC", "Alagoas": "AL", "Amazonas": "AM", "Amapá": "AP", "Bahia": "BA", "Ceará": "CE", "Distrito Federal": "DF",
           "Espírito Santo": "ES", "Goiás": "GO", "Maranhão": "MA", "Minas Gerais": "MG", "Mato Grosso do Sul": "MS", "Mato Grosso": "MT",
           "Pará": "PA", "Paraíba": "PB", "Pernambuco": "PE", "Piauí": "PI", "Paraná": "PR", "Rio de Janeiro": "RJ", "Rio Grande do Norte": "RN",
           "Rondônia": "RO", "Roraima": "RR", "Rio Grande do Sul": "RS", "Santa Catarina": "SC", "Sergipe": "SE", "São Paulo": "SP", "Tocantins": "TO"}


def ler_gz(p: Path):
    with gzip.open(p, "rt", encoding="utf-8") as f:
        return json.load(f)


def salvar(saida: Path, nome: str, dado, gz: bool | None = None) -> int:
    """Grava dados/v2/<nome>.json. Acima de 60 KB vai comprimido ({"__gz": base64}); mtime=0 para o arquivo não mudar à toa."""
    f = saida / f"{nome}.json"
    f.parent.mkdir(parents=True, exist_ok=True)
    s = json.dumps(dado, ensure_ascii=False, separators=(",", ":"), sort_keys=False)
    s, _ = limpar(s)                                    # CPF no nome de microempreendedor não é gravado
    if gz or (gz is None and len(s) > 60_000):
        s = json.dumps({"__gz": base64.b64encode(gzip.compress(s.encode("utf-8"), 9, mtime=0)).decode("ascii")})
    f.write_text(s, "utf-8")
    return len(s)


def arred(v, n=2):
    return None if v is None else (round(v, n) if n else int(round(v)))


# grafias diferentes entre o Tesouro/SICONFI e o IBGE (mesmo município, mesmo estado)
APELIDOS = {("SE", "GRACHO CARDOSO"): "GRACCHO CARDOSO", ("RN", "ACU"): "ASSU", ("RN", "ARES"): "AREZ", ("PA", "SANTA ISABEL DO PARA"): "SANTA IZABEL DO PARA",
            ("SP", "BIRITIBA MIRIM"): "BIRITIBA-MIRIM", ("PE", "BELEM DO SAO FRANCISCO"): "BELEM DE SAO FRANCISCO", ("PE", "IGUARACI"): "IGUARACY",
            ("TO", "SAO VALERIO DA NATIVIDADE"): "SAO VALERIO", ("TO", "COUTO DE MAGALHAES"): "COUTO MAGALHAES", ("MT", "SANTO ANTONIO DO LEVERGER"): "SANTO ANTONIO DE LEVERGER",
            ("RN", "JANUARIO CICCO"): "BOA SAUDE", ("RN", "CAMPO GRANDE"): "AUGUSTO SEVERO", ("SP", "FLORINEA"): "FLORINIA", ("SP", "SAO LUIS DO PARAITINGA"): "SAO LUIZ DO PARAITINGA",
            ("BA", "MUQUEM DE SAO FRANCISCO"): "MUQUEM DO SAO FRANCISCO", ("MG", "BRASOPOLIS"): "BRAZOPOLIS", ("MG", "DONA EUSEBIA"): "DONA EUZEBIA", ("MG", "SAO THOME DAS LETRAS"): "SAO TOME DAS LETRAS",
            ("PB", "SERIDO"): "SAO VICENTE DO SERIDO", ("RS", "SANTANA DO LIVRAMENTO"): "SANT ANA DO LIVRAMENTO", ("SC", "PICARRAS"): "BALNEARIO PICARRAS", ("SC", "LAGEADO GRANDE"): "LAJEADO GRANDE",
            ("AL", "MAJOR IZIDORO"): "MAJOR ISIDORO", ("BA", "SANTA TERESINHA"): "SANTA TEREZINHA", ("CE", "ITAPAGE"): "ITAPAJE", ("MG", "BARAO DE MONTE ALTO"): "BARAO DO MONTE ALTO",
            ("MG", "PONTE CHIQUE"): "PONTO CHIQUE", ("MT", "POXOREO"): "POXOREU", ("PA", "ELDORADO DOS CARAJAS"): "ELDORADO DO CARAJAS", ("PE", "LAGOA DO ITAENGA"): "LAGOA DE ITAENGA",
            ("PI", "CAPITAO GERVASIO DE OLIVEIRA"): "CAPITAO GERVASIO OLIVEIRA", ("PI", "PAU DARCO"): "PAU D ARCO DO PIAUI", ("RJ", "TRAJANO DE MORAIS"): "TRAJANO DE MORAES",
            ("RN", "PRESIDENTE JUSCELINO"): "SERRA CAIADA", ("RR", "SAO LUIZ"): "SAO LUIZ DO ANAUA", ("SC", "PRESIDENTE CASTELO BRANCO"): "PRESIDENTE CASTELLO BRANCO",
            ("SC", "SAO MIGUEL DOESTE"): "SAO MIGUEL DO OESTE", ("SE", "AMPARO DE SAO FRANCISCO"): "AMPARO DO SAO FRANCISCO"}


def chave_mun(n: str) -> str:
    t = re.sub(r"[^A-Z0-9]+", "", norm(n))
    return t


class Municipios:
    """Tabela dos municípios do IBGE (nome, UF, população) com busca por nome dentro do estado e por CNPJ da prefeitura."""

    def __init__(self, C: Copia, entes: list[dict] | None = None):
        self.lista = [{"id": str(m["codigo_ibge"]), "nome": m["nome"], "uf": m["uf"], "pop": m.get("populacao"), "pib": m.get("pib"),
                       "capag": m.get("capag")} for m in (C["/municipios"] or {}).get("itens", [])]
        self.por_id = {m["id"]: m for m in self.lista}
        self.por_nome = {(m["uf"], chave_mun(m["nome"])): m["id"] for m in self.lista}
        for (uf, a), b in APELIDOS.items():
            for x, y in ((a, b), (b, a)):
                if (uf, chave_mun(y)) in self.por_nome:
                    self.por_nome.setdefault((uf, chave_mun(x)), self.por_nome[(uf, chave_mun(y))])
        self.por_cnpj = {}
        for e in entes or []:
            if e.get("esfera") == "M" or (e.get("esfera") == "D"):
                c = str(e.get("cnpj") or "").zfill(14)
                if len(str(e["cod_ibge"])) == 7:
                    self.por_cnpj[c] = str(e["cod_ibge"])
        self.sem_par: dict = defaultdict(int)

    def achar(self, uf: str, nome: str) -> str | None:
        i = self.por_nome.get((uf, chave_mun(nome)))
        if not i:
            self.sem_par[(uf, nome)] += 1
        return i
