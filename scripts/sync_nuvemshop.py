#!/usr/bin/env python3
"""Lê a loja pública da Òkun na Nuvemshop e gera data/produtos.json para o site.

Usa só páginas públicas (as mesmas que qualquer cliente vê): nada de senha, chave ou painel.
Guarda apenas o que o site mostra: nome, preço, fotos, categoria, tamanhos/cores e estoque.
Campos internos da loja (como custo) são ignorados.

Rodar:  python3 scripts/sync_nuvemshop.py
"""
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

LOJA = "https://lojadoaokun.lojavirtualnuvem.com.br"
SAIDA = Path(__file__).resolve().parent.parent / "data" / "produtos.json"
AGENTE = "Mozilla/5.0 (compatible; okun-site-sync/1.0)"

# Categoria mostrada no site, pelo nome da peça. Muitas peças estão sem categoria na Nuvemshop,
# então o nome decide. A ordem desta lista é a ordem dos filtros no site.
CATEGORIAS = [
    ("Biquínis", r"biqu[ií]ni"),
    ("Maiôs", r"mai[ôo]"),
    ("Vestidos", r"vestido"),
    ("Conjuntos", r"conjunto"),
    ("Kimonos", r"kimono"),
    ("Cangas", r"canga"),
    ("Blusas", r"blusa|\btop\b|body|regata"),
    ("Camisas", r"camisa\b|camisas\b"),
    ("T-shirts", r"t-shirt|camiseta"),
    ("Calças", r"cal[çc]a"),
    ("Shorts", r"\bshort"),
    ("Bolsas", r"bolsa"),
    ("Bonés", r"bon[ée]"),
    ("Óculos", r"[óo]culos"),
    ("Lenços", r"len[çc]o"),
]


def categoria_pelo_nome(nome: str) -> str:
    n = nome.lower()
    for rotulo, padrao in CATEGORIAS:
        if re.search(padrao, n):
            return rotulo
    return "Outros"


def baixar(caminho: str) -> str:
    url = caminho if caminho.startswith("http") else LOJA + caminho
    req = urllib.request.Request(url, headers={"User-Agent": AGENTE})
    for tentativa in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read().decode("utf-8", "replace")
        except Exception:
            if tentativa == 2:
                raise
            time.sleep(2)
    return ""


def dados_da_pagina(html: str) -> dict:
    """A página guarda os dados em linhas 'id:json' dentro de self.__next_f.push(...)."""
    pedacos = re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)', html, re.S)
    bruto = "".join(json.loads('"' + p + '"') for p in pedacos)
    return {m.group(1): m.group(2) for m in re.finditer(r"(?m)^([0-9a-f]+):(.*)$", bruto)}


def resolver(valor, linhas, fundo=0):
    if fundo > 10:
        return valor
    if isinstance(valor, str) and valor.startswith("$") and valor[1:] in linhas:
        try:
            return resolver(json.loads(linhas[valor[1:]]), linhas, fundo + 1)
        except ValueError:
            return valor
    if isinstance(valor, list):
        return [resolver(v, linhas, fundo + 1) for v in valor]
    if isinstance(valor, dict):
        return {k: resolver(v, linhas, fundo + 1) for k, v in valor.items()}
    return valor


def texto(v):
    if isinstance(v, dict):
        return v.get("pt") or next(iter(v.values()), "") or ""
    return v or ""


def produto(handle: str):
    html = baixar(f"/produtos/{handle}/")
    linhas = dados_da_pagina(html)
    for bruto in linhas.values():
        if '"variants":"$' not in bruto or '"canonical_url"' not in bruto:
            continue
        p = resolver(json.loads(bruto), linhas)
        if p.get("handle") and texto(p["handle"]) != handle:
            continue
        if not p.get("published") or p.get("visibility") != "visible":
            return None
        nomes_attr = [texto(a).strip().lower() for a in (p.get("attributes") or [])]
        variantes = []
        precos = []
        for v in p.get("variants") or []:
            if v.get("visible") is False:
                continue
            valores = [texto(x).strip() for x in (v.get("values") or [])]
            item = {}
            for i, val in enumerate(valores):
                nome = nomes_attr[i] if i < len(nomes_attr) else ""
                if "cor" in nome:
                    item["cor"] = val
                else:
                    item["tamanho"] = val
            # A loja às vezes junta cor e tamanho num campo só ("Off G"): separa os dois
            if item.get("cor") and not item.get("tamanho"):
                m = re.match(r"^(.*\S)\s+(PP|P|M|G|GG|XG|\d{2})$", item["cor"])
                if m:
                    item["cor"], item["tamanho"] = m.group(1), m.group(2)
            if item.get("cor"):  # "Verde Musgo" e "Verde musgo" viram a mesma cor
                item["cor"] = item["cor"][:1].upper() + item["cor"][1:].lower()
            # estoque vazio na Nuvemshop = estoque infinito
            estoque = v.get("stock")
            item["estoque"] = 99 if estoque is None else max(int(estoque), 0)
            preco = float(v.get("promotional_price") or v.get("price") or 0)
            item["preco"] = preco
            precos.append(preco)
            variantes.append(item)
        imagens = [i.get("src") for i in sorted(p.get("images") or [], key=lambda i: i.get("position", 0)) if i.get("src")]
        return {
            "id": p.get("id"),
            "nome": texto(p.get("name")).strip(),
            "url": f"{LOJA}/produtos/{handle}/",
            "preco": min(precos) if precos else 0,
            "imagens": imagens,
            "variantes": variantes,
        }
    return None


def todos_os_produtos() -> list:
    """O mapa do site (sitemap.xml) lista todas as peças publicadas, inclusive as sem categoria."""
    mapa = baixar("/sitemap.xml")
    return sorted(set(re.findall(r"/produtos/([a-z0-9\-]+)/", mapa)))


def main():
    produtos = []
    for h in todos_os_produtos():
        try:
            p = produto(h)
        except Exception as erro:  # produto removido ou fora do ar: segue
            print(f"pulando {h}: {erro}", file=sys.stderr)
            continue
        if p and p["nome"]:
            p["categorias"] = [categoria_pelo_nome(p["nome"])]
            produtos.append(p)
        time.sleep(0.4)  # gentil com a loja

    if len(produtos) < 5:
        print("Poucos produtos lidos; mantendo o catálogo anterior.", file=sys.stderr)
        return 1

    ordem = {rotulo: i for i, (rotulo, _) in enumerate(CATEGORIAS)}
    produtos.sort(key=lambda p: (ordem.get(p["categorias"][0], 99), p["nome"]))
    SAIDA.write_text(json.dumps(produtos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(produtos)} produtos salvos em {SAIDA}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
