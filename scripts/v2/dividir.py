"""Separa site/index.html em arquivos menores (site-v2/), sem mudar o comportamento. Rodado UMA vez para criar a V2.

    python -m scripts.v2.dividir site/index.html site-v2

O original só é lido. Os cortes ficam sempre entre blocos do primeiro nível do script; a ordem de carregamento é a mesma.
Depois da primeira vez, edite os arquivos de site-v2/ direto: rodar de novo sobrescreve js/ e css/base.css (por isso o
programa se recusa quando a pasta já existe, a não ser com --de-novo).
"""
import re
import sys
from pathlib import Path

CORTES = [("01-base", "/* ---------- ícones"), ("02-telas-base", "/* ---------- páginas ----------"), ("03-navegacao", "/* ---------- busca global"),
          ("04-dados", "/* ---------- dados reais: servidor BRASIL+ (FastAPI)"), ("05-telas-oficiais", "/* ---------- Agora: o que aconteceu de verdade"),
          ("06-congresso-eleicoes", "/* ---------- roteador"), ("07-constituicao", "/* ---------- Fontes novas: quadro genérico"),
          ("08-ensino-e-temas", "/* ---------- ministros, tribunais e colegiados"), ("09-saude-social-ambiente", "/* ---------- Saúde: UBS e Mais Médicos"),
          ("10-populacao", "/* ---------- População: cor ou raça e sexo"), ("11-obras-ia-voltar", "/* ---------- obras: etapas (como o andamento"),
          ("12-leis-conta", "/* ---------- Leis e Projetos: Constituição, leis"), ("13-orcamento-indicadores", "/* ---------- Arrecadação e repasses › Cortes")]


def dividir(orig: Path, dest: Path) -> list[str]:
    L = orig.read_text("utf-8").split("\n")
    acha = lambda t, a=0: next(i for i in range(a, len(L)) if L[i].startswith(t))  # noqa: E731
    css0, css1 = acha("<style>"), acha("</style>")
    js0 = acha("<script>", css1)
    js1 = acha("</script>", js0)
    ini = [(n, acha(m, js0)) for n, m in CORTES]
    assert ini[0][1] == js0 + 1 and [i for _, i in ini] == sorted(i for _, i in ini)
    partida = next(i for i in range(js1 - 1, js0, -1) if L[i].startswith('addEventListener("hashchange",route)'))
    (dest / "js").mkdir(parents=True, exist_ok=True)
    (dest / "css").mkdir(exist_ok=True)
    (dest / "css" / "base.css").write_text("\n".join(L[css0 + 1:css1]) + "\n", "utf-8")
    nomes = []
    for (n, a), b in zip(ini, [i for _, i in ini[1:]] + [partida]):
        (dest / "js" / f"{n}.js").write_text("\n".join(L[a:b]) + "\n", "utf-8")
        nomes.append(f"js/{n}.js")
    # três blocos pequenos no fim da página (dica das tabelas, contagem animada…) e a partida do site
    resto = "\n".join(L[js1 + 1:])
    extras = re.findall(r"<script>\n?(.*?)</script>", resto, re.S)
    (dest / "js" / "14-extras.js").write_text("\n".join(extras) + "\n", "utf-8")
    (dest / "js" / "99-partida.js").write_text("\n".join(L[partida:js1]) + "\n", "utf-8")
    nomes += ["js/99-partida.js", "js/14-extras.js"]
    sobra = re.sub(r"<script>\n?.*?</script>\n?", "", resto, flags=re.S)
    pagina = "\n".join(L[:css0] + ['<link rel="stylesheet" href="css/base.css">'] + L[css1 + 1:js0] + [f'<script src="{n}"></script>' for n in nomes]) + "\n" + sobra
    (dest / "index.html").write_text(pagina, "utf-8")
    return nomes


if __name__ == "__main__":
    orig, dest = Path(sys.argv[1]), Path(sys.argv[2])
    if (dest / "js").exists() and "--de-novo" not in sys.argv:
        sys.exit("site-v2/ já existe: edite os arquivos direto (ou use --de-novo para refazer do original).")
    print(dividir(orig, dest))
