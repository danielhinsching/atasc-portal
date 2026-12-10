#!/usr/bin/env python3
"""Baixa todas as fotos do portal antigo (WordPress) da ATASC/SINTAGRI.

Uso básico (só precisa do Python 3.8+, sem instalar nada):

    python3 scripts/baixar-fotos-portal-antigo.py

Opções úteis:

    --base URL         site de origem (padrão: https://www.tecnicoagricolasc.com.br)
    --saida PASTA      onde salvar (padrão: fotos-portal-antigo)
    --modo auto|api|rastrear
                       auto    = tenta a API do WordPress e, se estiver bloqueada,
                                 rastreia as páginas (padrão)
                       api     = só a API (/wp-json/wp/v2/media)
                       rastrear = só rastreia sitemap + páginas
    --tamanhos         guarda também as miniaturas (foto-300x200.jpg). Por padrão
                       só baixa o arquivo original.
    --espera SEGUNDOS  pausa entre pedidos, para não sobrecarregar o servidor
                       (padrão: 0.3)
    --limite-paginas N máximo de páginas no rastreio (padrão: 3000)
    --so-listar        não baixa nada, só gera o manifesto

Resultado:

    <saida>/uploads/AAAA/MM/arquivo.jpg   fotos, com a mesma estrutura do WordPress
    <saida>/manifesto.csv                 url, arquivo, título, alt, data, página de origem
    <saida>/falhas.txt                    URLs que não baixaram (se houver)

Pode rodar de novo: arquivos que já existem são pulados (retoma de onde parou).
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from collections import deque
from concurrent.futures import ThreadPoolExecutor, as_completed
from html.parser import HTMLParser
from pathlib import Path

UA = "Mozilla/5.0 (compatible; ATASC-migracao/1.0; +https://github.com/danielhinsching/atasc-portal)"
EXT_IMAGEM = (".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".tif", ".tiff", ".avif")
# miniaturas do WordPress: foto-300x200.jpg  ->  foto.jpg  (e foto-scaled.jpg -> foto.jpg)
RE_TAMANHO = re.compile(r"-(?:\d{2,5}x\d{2,5}|scaled|e\d{10,})(?=\.[A-Za-z0-9]+$)")
RE_CSS_URL = re.compile(r"url\(\s*['\"]?([^'\")]+)['\"]?\s*\)", re.I)


# --------------------------------------------------------------------------- rede
class Cliente:
    def __init__(self, espera: float, tentativas: int = 4, timeout: int = 30):
        self.espera = espera
        self.tentativas = tentativas
        self.timeout = timeout

    def pegar(self, url: str, binario: bool = False):
        """Devolve (corpo, content_type). Levanta urllib.error.HTTPError em 4xx/5xx
        que não valem a pena repetir."""
        ultimo: Exception | None = None
        for i in range(self.tentativas):
            try:
                req = urllib.request.Request(codificar(url), headers={"User-Agent": UA, "Accept": "*/*"})
                with urllib.request.urlopen(req, timeout=self.timeout) as r:
                    corpo = r.read()
                    ct = r.headers.get("Content-Type", "")
                if self.espera:
                    time.sleep(self.espera)
                return (corpo if binario else corpo.decode(_charset(ct), "replace")), ct
            except urllib.error.HTTPError as e:
                if e.code in (400, 401, 403, 404, 410):
                    raise
                ultimo = e
            except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
                ultimo = e
            time.sleep(1.5 * (i + 1))
        raise ultimo if ultimo else RuntimeError(f"falhou: {url}")


def codificar(url: str) -> str:
    """Percent-encode de caminho com acentos/espaços (Técnico.jpg -> T%C3%A9cnico.jpg)."""
    p = urllib.parse.urlsplit(url)
    return urllib.parse.urlunsplit((
        p.scheme, p.netloc.encode("idna").decode("ascii"),
        urllib.parse.quote(urllib.parse.unquote(p.path), safe="/%:@!$&'()*+,;=-._~"),
        urllib.parse.quote(p.query, safe="=&%:/?+,;"), ""))


def _charset(ct: str) -> str:
    m = re.search(r"charset=([\w-]+)", ct or "", re.I)
    return m.group(1) if m else "utf-8"


# --------------------------------------------------------------------------- utilidades
def original(url: str) -> str:
    """Tira o sufixo de tamanho do WordPress para chegar na foto original."""
    p = urllib.parse.urlsplit(url)
    return urllib.parse.urlunsplit((p.scheme, p.netloc, RE_TAMANHO.sub("", p.path), "", ""))


def parece_foto_do_site(url: str, host: str) -> bool:
    p = urllib.parse.urlsplit(url)
    if p.netloc.lower().removeprefix("www.") != host.removeprefix("www."):
        return False
    caminho = p.path.lower()
    return caminho.endswith(EXT_IMAGEM) and "/wp-content/" in caminho and "/themes/" not in caminho \
        and "/plugins/" not in caminho


def caminho_local(url: str, saida: Path) -> Path:
    """.../wp-content/uploads/2019/05/foto.jpg  ->  <saida>/uploads/2019/05/foto.jpg"""
    path = urllib.parse.unquote(urllib.parse.urlsplit(url).path)
    resto = path.split("/wp-content/", 1)[-1].lstrip("/")
    partes = [re.sub(r'[<>:"|?*\\]', "_", x) for x in resto.split("/") if x not in ("", ".", "..")]
    return saida.joinpath(*partes)


# --------------------------------------------------------------------------- modo API
def listar_pela_api(base: str, c: Cliente) -> list[dict]:
    fotos: list[dict] = []
    pagina = 1
    while True:
        url = (f"{base}/wp-json/wp/v2/media?per_page=100&page={pagina}&media_type=image"
               f"&_fields=id,date,title,alt_text,source_url,mime_type,media_details")
        try:
            corpo, _ = c.pegar(url)
        except urllib.error.HTTPError as e:
            if e.code == 400 and fotos:  # página além do fim
                break
            raise
        itens = json.loads(corpo)
        if not isinstance(itens, list) or not itens:
            break
        for it in itens:
            if not str(it.get("mime_type", "image/")).startswith("image/"):
                continue
            fotos.append({
                "url": it["source_url"],
                "titulo": (it.get("title") or {}).get("rendered", ""),
                "alt": it.get("alt_text", ""),
                "data": it.get("date", ""),
                "origem": "api",
                "tamanhos": [s.get("source_url") for s in
                             ((it.get("media_details") or {}).get("sizes") or {}).values()
                             if s.get("source_url")],
            })
        print(f"  API: página {pagina} ({len(fotos)} fotos até agora)")
        if len(itens) < 100:
            break
        pagina += 1
    return fotos


# --------------------------------------------------------------------------- modo rastreio
class Extrator(HTMLParser):
    def __init__(self, base_pagina: str):
        super().__init__(convert_charrefs=True)
        self.base = base_pagina
        self.imagens: list[tuple[str, str]] = []  # (url, alt)
        self.links: list[str] = []
        self._style_aberto = False

    def _add_img(self, valor: str | None, alt: str = ""):
        if valor and not valor.startswith("data:"):
            self.imagens.append((urllib.parse.urljoin(self.base, valor.strip()), alt))

    def _add_srcset(self, valor: str | None, alt: str = ""):
        for pedaco in (valor or "").split(","):
            u = pedaco.strip().split(" ")[0]
            if u:
                self._add_img(u, alt)

    def handle_starttag(self, tag, attrs):
        a = {k: v for k, v in attrs if v is not None}
        alt = a.get("alt", "")
        if tag == "img":
            for k in ("src", "data-src", "data-lazy-src", "data-original", "data-full-url", "data-large_image"):
                self._add_img(a.get(k), alt)
            for k in ("srcset", "data-srcset", "data-lazy-srcset"):
                self._add_srcset(a.get(k), alt)
        elif tag == "source":
            self._add_srcset(a.get("srcset"))
        elif tag == "meta" and a.get("property") in ("og:image", "twitter:image"):
            self._add_img(a.get("content"))
        elif tag == "a" and a.get("href"):
            href = urllib.parse.urljoin(self.base, a["href"].strip())
            if href.lower().split("?")[0].endswith(EXT_IMAGEM):
                self._add_img(href, a.get("title", ""))
            else:
                self.links.append(href)
        if a.get("style"):
            for m in RE_CSS_URL.finditer(a["style"]):
                self._add_img(m.group(1))
        if tag == "style":
            self._style_aberto = True

    def handle_endtag(self, tag):
        if tag == "style":
            self._style_aberto = False

    def handle_data(self, data):
        if self._style_aberto:
            for m in RE_CSS_URL.finditer(data):
                self._add_img(m.group(1))


def urls_do_sitemap(base: str, c: Cliente) -> list[str]:
    candidatos = ["/wp-sitemap.xml", "/sitemap_index.xml", "/sitemap.xml", "/post-sitemap.xml"]
    vistos: set[str] = set()
    paginas: list[str] = []
    fila = deque(base + x for x in candidatos)
    while fila:
        u = fila.popleft()
        if u in vistos:
            continue
        vistos.add(u)
        try:
            corpo, _ = c.pegar(u)
        except Exception:
            continue
        try:
            raiz = ET.fromstring(corpo.encode("utf-8"))
        except ET.ParseError:
            continue
        for loc in raiz.iter():
            if loc.tag.endswith("}loc") or loc.tag == "loc":
                alvo = (loc.text or "").strip()
                if alvo.endswith(".xml"):
                    fila.append(alvo)
                elif alvo:
                    paginas.append(alvo)
    return paginas


def rastrear(base: str, c: Cliente, limite: int) -> list[dict]:
    host = urllib.parse.urlsplit(base).netloc
    mesmo_site = lambda u: urllib.parse.urlsplit(u).netloc.lower().removeprefix("www.") == host.lower().removeprefix("www.")

    fila: deque[str] = deque([base + "/"])
    for u in urls_do_sitemap(base, c):
        fila.append(u)
    print(f"  Rastreio: {len(fila)} páginas iniciais (home + sitemap)")

    visitadas: set[str] = set()
    achadas: dict[str, dict] = {}
    while fila and len(visitadas) < limite:
        url = fila.popleft().split("#")[0]
        if url in visitadas or not mesmo_site(url):
            continue
        if urllib.parse.urlsplit(url).path.lower().endswith(EXT_IMAGEM + (".pdf", ".zip", ".doc", ".docx", ".xls", ".xlsx")):
            continue
        visitadas.add(url)
        try:
            html, ct = c.pegar(url)
        except Exception as e:
            print(f"  ! {url}: {e}")
            continue
        if "html" not in ct.lower():
            continue
        ex = Extrator(url)
        try:
            ex.feed(html)
        except Exception:
            pass
        for img, alt in ex.imagens:
            if parece_foto_do_site(img, host):
                o = original(img)
                reg = achadas.setdefault(o, {"url": o, "titulo": "", "alt": alt, "data": "",
                                              "origem": url, "tamanhos": []})
                if not reg["alt"] and alt:
                    reg["alt"] = alt
                if img != o and img not in reg["tamanhos"]:
                    reg["tamanhos"].append(img)
        for l in ex.links:
            l = l.split("#")[0]
            if mesmo_site(l) and l not in visitadas and "/wp-admin" not in l and "/wp-login" not in l \
                    and "?replytocom" not in l and "/feed" not in l:
                fila.append(l)
        if len(visitadas) % 25 == 0:
            print(f"  Rastreio: {len(visitadas)} páginas lidas, {len(achadas)} fotos, {len(fila)} na fila")
    print(f"  Rastreio terminou: {len(visitadas)} páginas, {len(achadas)} fotos")
    return list(achadas.values())


# --------------------------------------------------------------------------- download
def baixar(foto: dict, saida: Path, c: Cliente, com_tamanhos: bool) -> tuple[str, str, str]:
    """Devolve (status, url, arquivo). status: ok | pulado | falhou:<motivo>"""
    candidatas = [foto["url"]]
    # se o original sumiu mas a miniatura existe, usa a maior miniatura conhecida
    candidatas += sorted(foto.get("tamanhos", []), key=_area, reverse=True)
    for u in candidatas:
        existente = caminho_local(u, saida)
        if existente.exists() and existente.stat().st_size > 0:
            return "pulado", foto["url"], str(existente)
    erro = ""
    for u in candidatas:
        destino = caminho_local(u, saida)
        try:
            corpo, ct = c.pegar(u, binario=True)
        except Exception as e:
            erro = str(e)
            continue
        if "image" not in ct.lower() and not u.lower().endswith(EXT_IMAGEM):
            erro = f"não é imagem ({ct})"
            continue
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_bytes(corpo)
        if u != foto["url"]:
            foto["salvo_como_tamanho"] = u
        if com_tamanhos:
            for t in foto.get("tamanhos", []):
                if t == u:
                    continue
                try:
                    cb, _ = c.pegar(t, binario=True)
                    d = caminho_local(t, saida)
                    d.parent.mkdir(parents=True, exist_ok=True)
                    d.write_bytes(cb)
                except Exception:
                    pass
        return "ok", foto["url"], str(destino)
    return f"falhou: {erro}", foto["url"], ""


def _area(url: str) -> int:
    m = re.search(r"-(\d{2,5})x(\d{2,5})\.[A-Za-z0-9]+$", url)
    return int(m.group(1)) * int(m.group(2)) if m else 0


# --------------------------------------------------------------------------- principal
def main() -> int:
    ap = argparse.ArgumentParser(description="Baixa as fotos do portal antigo (WordPress).")
    ap.add_argument("--base", default="https://www.tecnicoagricolasc.com.br")
    ap.add_argument("--saida", default="fotos-portal-antigo")
    ap.add_argument("--modo", choices=["auto", "api", "rastrear"], default="auto")
    ap.add_argument("--tamanhos", action="store_true", help="baixa também as miniaturas")
    ap.add_argument("--espera", type=float, default=0.3)
    ap.add_argument("--limite-paginas", type=int, default=3000)
    ap.add_argument("--paralelo", type=int, default=4)
    ap.add_argument("--so-listar", action="store_true")
    args = ap.parse_args()

    base = args.base.rstrip("/")
    saida = Path(args.saida)
    saida.mkdir(parents=True, exist_ok=True)
    c = Cliente(args.espera)

    fotos: list[dict] = []
    if args.modo in ("auto", "api"):
        print("1) API do WordPress…")
        try:
            fotos = listar_pela_api(base, c)
        except Exception as e:
            print(f"  API indisponível ({e})")
            if args.modo == "api":
                return 1
    if args.modo == "rastrear" or (args.modo == "auto" and not fotos):
        print("2) Rastreando sitemap e páginas…")
        fotos = rastrear(base, c, args.limite_paginas)
    elif args.modo == "auto":
        # A API só lista a biblioteca de mídia. Fotos que o tema/galerias colocaram
        # direto nas páginas podem ficar de fora; o rastreio complementa.
        print("2) Complementando com o rastreio das páginas (fotos fora da biblioteca)…")
        conhecidas = {original(f["url"]) for f in fotos}
        for f in rastrear(base, c, args.limite_paginas):
            if original(f["url"]) not in conhecidas:
                fotos.append(f)

    # remove duplicadas
    unicas: dict[str, dict] = {}
    for f in fotos:
        unicas.setdefault(original(f["url"]), f)
    fotos = list(unicas.values())
    print(f"\n{len(fotos)} fotos encontradas.")
    if not fotos:
        print("Nenhuma foto encontrada. Confira --base e a sua conexão.")
        return 1

    ok = pulados = 0
    falhas: list[str] = []
    linhas: list[list[str]] = []
    if args.so_listar:
        for f in fotos:
            linhas.append([f["url"], "", f["titulo"], f["alt"], f["data"], f["origem"], "listado"])
    else:
        with ThreadPoolExecutor(max_workers=max(1, args.paralelo)) as ex:
            futuros = {ex.submit(baixar, f, saida, c, args.tamanhos): f for f in fotos}
            for i, fut in enumerate(as_completed(futuros), 1):
                f = futuros[fut]
                status, url, arquivo = fut.result()
                linhas.append([url, arquivo, f["titulo"], f["alt"], f["data"], f["origem"], status])
                if status == "ok":
                    ok += 1
                elif status == "pulado":
                    pulados += 1
                else:
                    falhas.append(f"{url}\t{status}")
                if i % 20 == 0 or i == len(fotos):
                    print(f"  {i}/{len(fotos)} (baixadas {ok}, já existiam {pulados}, falhas {len(falhas)})")

    with open(saida / "manifesto.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["url", "arquivo", "titulo", "alt", "data", "origem", "status"])
        w.writerows(sorted(linhas))
    if falhas:
        (saida / "falhas.txt").write_text("\n".join(falhas) + "\n", encoding="utf-8")

    print(f"\nPronto. Baixadas: {ok} · já existiam: {pulados} · falhas: {len(falhas)}")
    print(f"Fotos em: {saida.resolve()}")
    print(f"Manifesto: {(saida / 'manifesto.csv').resolve()}")
    return 0 if not falhas else 2


if __name__ == "__main__":
    sys.exit(main())
