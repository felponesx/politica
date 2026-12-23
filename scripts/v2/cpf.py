"""Tira CPF de textos da V2. O nome empresarial do MEI pode trazer o CPF do dono ("FULANO DE TAL 12345678909"): ele não é mostrado nem guardado."""
from __future__ import annotations

import base64
import gzip
import re

FORMATADO = re.compile(r"(?<![\d.]) ?(\d{3})\.(\d{3})\.(\d{3})-(\d{2})(?!\d)")
NO_NOME = re.compile(r"(?<=[A-Za-zÀ-ÿ.,\-]) (\d{11})(?=\"|$|\s*[-–(/]|\s*\\)")       # onze dígitos no fim do nome


def valido(c: str) -> bool:
    if len(c) != 11 or len(set(c)) == 1:
        return False
    for n in (9, 10):
        if (sum(int(c[i]) * (n + 1 - i) for i in range(n)) * 10) % 11 % 10 != int(c[n]):
            return False
    return True


def limpar(t: str) -> tuple[str, int]:
    n = 0

    def troca(m):
        nonlocal n
        if not valido(re.sub(r"\D", "", m[0])):
            return m[0]
        n += 1
        fim = t[m.end():m.end() + 1] in ('"', "")
        return "" if fim and m[0][:1] == " " else (" " if m[0][:1] == " " else "") + "(CPF retirado)"
    t = FORMATADO.sub(troca, t)
    return NO_NOME.sub(troca, t), n


DENTRO = re.compile(r'("__gz": ?")([^"]{100,})(")')


def limpar_json(t: str) -> tuple[str, int]:
    """Limpa o texto de um JSON, inclusive as respostas que estão comprimidas dentro dele."""
    n = 0

    def abre(m):
        nonlocal n
        x, k = limpar(gzip.decompress(base64.b64decode(m[2])).decode("utf-8"))
        n += k
        return m[1] + base64.b64encode(gzip.compress(x.encode("utf-8"), 9, mtime=0)).decode("ascii") + m[3] if k else m[0]
    t = DENTRO.sub(abre, t)
    t, k = limpar(t)
    return t, n + k
