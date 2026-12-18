"""Catálogo de profissões e atividades da calculadora de impostos (app/dados/ocupacoes_tributos.json).

Três fontes oficiais, nada inventado:
  m = ocupações permitidas ao MEI (Anexo XI da Resolução CGSN 140, com o CNAE de cada uma; app/dados/ocupacoes_mei.json, scripts/ocupacoes_mei.py)
  c = subclasses da CNAE 2.3 do IBGE (https://servicodados.ibge.gov.br/api/v2/cnae/subclasses): toda atividade econômica do país
  p = profissões comuns que não são MEI (engenheiro, advogado, dentista...), ligadas a uma subclasse real da CNAE (o programa recusa código que não exista)

A parte "p" e os apelidos ("lava rápido", "food truck") só ajudam a achar a subclasse certa: a classificação e o CNAE saem da fonte.
Cada item vira uma das atividades da calculadora (scripts/gera_calculadora_tributos.py) pela divisão da CNAE (regra em `atividade_da`).

Uso: python -m scripts.ocupacoes_calc [cnae.json]   (sem argumento, baixa do IBGE)
"""
import json, re, sys, unicodedata
from pathlib import Path

import httpx

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "app" / "dados" / "ocupacoes_tributos.json"
MEI_ARQ = RAIZ / "app" / "dados" / "ocupacoes_mei.json"
F_CNAE = "https://servicodados.ibge.gov.br/api/v2/cnae/subclasses"
F_MEI = "https://www8.receita.fazenda.gov.br/simplesnacional/arquivos/manual/anexo_xi.pdf"

# fora da calculadora: bancos e seguradoras, administração pública, associações, organismos internacionais, atividades sem classificação
EXCLUIR_DIV = {"35", "64", "65", "84", "94", "99"}

# (nome comum, subclasse CNAE 7 dígitos, palavras extras para a busca)
PROFISSOES = [
    ("Engenheiro civil", "7112000", "engenharia obra projeto"), ("Engenheiro eletricista", "7112000", "engenharia"), ("Engenheiro mecânico", "7112000", "engenharia"),
    ("Engenheiro agrônomo", "7112000", "engenharia"), ("Engenheiro ambiental", "7112000", "engenharia"), ("Engenheiro de produção", "7112000", "engenharia"),
    ("Arquiteto e urbanista", "7111100", "arquitetura projeto"), ("Topógrafo e agrimensor", "7119701", "topografia"),
    ("Designer de interiores e decorador", "7410202", "decoração"), ("Designer de produto", "7410203", ""),
    ("Advogado", "6911701", "advocacia escritório"), ("Contador", "6920601", "contabilidade escritório"), ("Auditor", "6920602", ""),
    ("Consultor de empresas", "7020400", "consultoria gestão administrador"),
    ("Médico", "8630503", "consulta clínica"), ("Dentista", "8630504", "odontólogo odontologia"), ("Psicólogo", "8650003", "psicologia terapia"),
    ("Fisioterapeuta", "8650004", "fisioterapia"), ("Nutricionista", "8650002", "nutrição"), ("Enfermeiro", "8650001", "enfermagem"),
    ("Fonoaudiólogo", "8650006", "fonoaudiologia"), ("Terapeuta ocupacional", "8650005", ""), ("Veterinário", "7500100", "veterinária animais"),
    ("Programador e desenvolvedor de sistemas", "6201501", "software aplicativo site analista de sistemas"), ("Criador de sites (web designer)", "6201502", "site web"),
    ("Consultor de tecnologia da informação", "6204000", "ti informática"), ("Suporte e manutenção de informática", "6209100", "ti"),
    ("Publicitário e agência de propaganda", "7311400", "publicidade marketing"), ("Fotógrafo", "7420001", "fotografia"), ("Tradutor e intérprete", "7490101", "tradução"),
    ("Corretor de imóveis", "6821801", "imobiliária"), ("Corretor de seguros", "6622300", ""), ("Representante comercial", "4619200", "vendedor autônomo representação"),
    ("Empreiteiro e construtor", "4120400", "construção obra edifício casa mestre de obras construtora"), ("Construtora de rodovias e obras de infraestrutura", "4211101", ""),
    ("Loja de roupas", "4781400", "vestuário confecção boutique"), ("Mercadinho e supermercado", "4712100", "mercearia minimercado"), ("Padaria e confeitaria", "1091102", "pão bolo panificação"),
    ("Restaurante", "5611201", "almoço comida self-service"), ("Bar e boteco", "5611205", "bebidas"), ("Hamburgueria e pizzaria", "5611203", "lanchonete lanches"),
    ("Food truck, trailer e carrinho de lanche", "5612100", "kombi hambúrguer cachorro-quente pastel tapioca açaí ambulante"),
    ("Farmácia e drogaria", "4771701", ""), ("Pet shop", "4789004", "banho e tosa animais"), ("Oficina mecânica", "4520001", "carro mecânico"),
    ("Loja de autopeças", "4530703", "peças automóvel"), ("Posto de combustível", "4731800", "gasolina"), ("Academia de ginástica", "9313100", "musculação personal trainer"),
    ("Escola infantil e creche", "8511200", ""), ("Hotel", "5510801", ""), ("Gráfica rápida", "1813099", "impressão xerox cópia"),
    ("Organizador de eventos e festas", "8230001", "buffet cerimonial"), ("Dedetização e controle de pragas", "8122200", ""),
    ("Empresa de limpeza", "8121400", "faxineira faxina"), ("Empresa de segurança e vigilância", "8011101", "vigilante"),
    ("Marmoraria", "2391503", "granito mármore"), ("Esteticista e clínica de estética", "9602502", "beleza"),
]

# apelidos que ajudam a achar a ocupação oficial do MEI (texto de busca; a ocupação continua a do Anexo XI)
APELIDOS = {
    "LAVADOR(A) E POLIDOR DE CARRO": "lava rápido lava jato lavagem de carro",
    "AMOLADOR(A) DE ARTIGOS DE CUTELARIA": "afiador de alicate tesoura faca afiação",
    "COLETOR DE RESÍDUOS NÃO-PERIGOSOS": "catador de lixo reciclável papelão latinha",
    "SAPATEIRO(A)": "conserto de sapato calçado",
    "COSTUREIRO(A) DE ROUPAS, EXCETO SOB MEDIDA,": "costura conserto de roupa barra",
    "COSTUREIRO(A) DE ROUPAS SOB MEDIDA": "costura alfaiataria ajuste",
    "DIARISTA": "faxineira faxina empregada doméstica limpeza de casa",
    "MOTORISTA (POR APLICATIVO OU NÃO)": "uber 99 motorista de aplicativo",
    "MOTOBOY": "entregador de moto ifood entrega",
    "TORNEIRO(A) MECÂNICO": "torno usinagem",
    "SERRALHEIRO(A), EXCETO PARA ESQUADRIAS, SOB ENCOMENDA OU NÃO,": "serralheria portão grade",
}


def norm(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", s)).strip()


def titulo(s):
    """CAIXA ALTA da fonte → só a primeira letra maiúscula (siglas e algarismos romanos ficam)."""
    t = s.strip().lower()
    return t[:1].upper() + t[1:]


def atividade_da(c7):
    """Atividade da calculadora para uma subclasse CNAE (7 dígitos). Aproximação pelos anexos do Simples e pela natureza do serviço."""
    d, g, k4 = int(c7[:2]), c7[:3], c7[:4]
    if d <= 3: return "comercio"
    if d <= 9: return "industria"
    if d == 33: return "servicos"
    if d <= 32: return "industria"
    if d in (36, 37, 38, 39): return "servicos"
    if d in (41, 42): return "construcao_mat"
    if d == 43: return "construcao_mo"
    if d == 45: return "servicos" if k4 in ("4520", "4543") else "comercio"
    if d in (46, 47): return "comercio"
    if k4 == "4930": return "transporte_carga"
    if d in (49, 50, 51, 52, 53): return "servicos"
    if d == 55: return "servicos"
    if d == 56: return "restaurante"
    if d in (58, 59, 60, 61): return "servicos"
    if d in (62, 63): return "ti"
    if d == 66: return "profissional"
    if d == 68: return "servicos"
    if k4 == "6911": return "advocacia"
    if k4 == "6920": return "contabilidade"
    if d == 71: return "engenharia"
    if d in (69, 70, 72, 73, 74, 75): return "profissional"
    if d in (77, 78, 79): return "servicos"
    if d == 80: return "limpeza_vigilancia"
    if g in ("812",): return "limpeza_vigilancia"
    if d in (81, 82): return "servicos"
    if d == 85: return "educacao"
    if d == 86: return "saude"
    if d in (87, 88, 90, 91, 92, 93, 95, 96, 97): return "servicos"
    return "servicos"


def mei_da(o):
    if o["tabela"] == "B" and "CARGA" in o["ocupacao"].upper() and "TRANSPORTADOR" in o["ocupacao"].upper():
        return "k"
    iss, icms = o["iss"], o["icms"]
    if iss == "S" and icms == "S": return "a"
    if icms == "S": return "c"
    return "s"


def montar(cnae):
    desc = {x["id"]: x["descricao"] for x in cnae}
    mei = json.loads(MEI_ARQ.read_text(encoding="utf-8"))["itens"]
    por_cnae_mei = {}
    itens = []
    vistos_mei = set()
    for o in mei:
        c7 = o["cnae"].replace("-", "").replace("/", "")
        c7 = c7.zfill(7)
        if c7 not in desc:
            raise SystemExit(f"CNAE do MEI não existe na tabela do IBGE: {o['cnae']} ({o['ocupacao']})")
        m = mei_da(o)
        por_cnae_mei.setdefault(c7, m)
        chave = (o["ocupacao"], c7)
        if chave in vistos_mei: continue
        vistos_mei.add(chave)
        at = atividade_da(c7)
        if m == "s" and at in ("industria", "comercio"):
            at = "servicos"   # a própria tabela do MEI diz que a ocupação paga só ISS (ex.: costura sob medida)
        itens.append([titulo(o["ocupacao"]), c7, at, m, "m", APELIDOS.get(o["ocupacao"], "")])
    for nome, c7, extra in PROFISSOES:
        if c7 not in desc:
            raise SystemExit(f"CNAE de '{nome}' não existe na tabela do IBGE: {c7}")
        itens.append([nome, c7, atividade_da(c7), por_cnae_mei.get(c7, ""), "p", extra])
    for c7, d in sorted(desc.items()):
        if c7[:2] in EXCLUIR_DIV: continue
        itens.append([titulo(d), c7, atividade_da(c7), por_cnae_mei.get(c7, ""), "c", ""])
    return itens


def baixar():
    r = httpx.get(F_CNAE, timeout=60, follow_redirects=True)
    r.raise_for_status()
    return r.json()


if __name__ == "__main__":
    cnae = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")) if len(sys.argv) > 1 else baixar()
    itens = montar(cnae)
    SAIDA.write_text(json.dumps({
        "fontes": {"m": F_MEI, "c": F_CNAE, "p": F_CNAE},
        "legenda": {"m": "Ocupação permitida ao MEI (Anexo XI da Resolução CGSN 140)", "c": "Atividade da tabela CNAE 2.3 do IBGE", "p": "Profissão ligada a uma atividade da tabela CNAE 2.3"},
        "itens": itens}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    from collections import Counter
    print(len(itens), "itens", Counter(i[4] for i in itens), Counter(i[2] for i in itens))
