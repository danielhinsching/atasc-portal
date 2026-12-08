#!/usr/bin/env python3
"""Gera src/data/mapa-sc.ts (mapa local de Santa Catarina em SVG) a partir dos limites municipais do IBGE.
Fonte: https://github.com/tbrugz/geodata-br (geojson/geojs-42-mun.json, dados do IBGE).
Uso: python3 scripts/gerar-mapa-sc.py caminho/do/geojs-42-mun.json"""
import json, math, sys

TOL = 0.008  # graus (~800 m): simplificação Douglas-Peucker
d = json.load(open(sys.argv[1]))
LAT0 = -27.6
K = math.cos(math.radians(LAT0))
pts = [c for f in d['features'] for poly in ([f['geometry']['coordinates']] if f['geometry']['type'] == 'Polygon' else f['geometry']['coordinates']) for ring in poly for c in ring]
lng0, lng1 = min(p[0] for p in pts), max(p[0] for p in pts)
lat0, lat1 = min(p[1] for p in pts), max(p[1] for p in pts)
W = 1000.0
esc = W / ((lng1 - lng0) * K)
H = (lat1 - lat0) * esc

def proj(lng, lat):
    return ((lng - lng0) * K * esc, (lat1 - lat) * esc)

def dp(p, tol):
    if len(p) < 3: return p
    a, b = p[0], p[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    n = math.hypot(dx, dy) or 1e-12
    mi, md = 0, -1
    for i in range(1, len(p) - 1):
        dist = abs(dy * p[i][0] - dx * p[i][1] + b[0] * a[1] - b[1] * a[0]) / n
        if dist > md: md, mi = dist, i
    if md > tol: return dp(p[:mi + 1], tol)[:-1] + dp(p[mi:], tol)
    return [a, b]

def path(poly):
    out = []
    for ring in poly:
        pts_ = [tuple(c) for c in ring]
        # anel fechado: divide no ponto mais distante do início para a simplificação não colapsar
        k = max(range(len(pts_)), key=lambda i: math.hypot(pts_[i][0] - pts_[0][0], pts_[i][1] - pts_[0][1]))
        r = dp(pts_[:k + 1], TOL)[:-1] + dp(pts_[k:], TOL)
        if len(r) < 4: continue
        xy = [proj(*c) for c in r]
        out.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in xy[:-1]) + 'Z')
    return ''.join(out)

muns = []
for f in d['features']:
    g = f['geometry']
    polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
    dd = ''.join(path(p) for p in polys)
    muns.append((f['properties']['name'], dd))

ts = f'''// GERADO por scripts/gerar-mapa-sc.py (não edite à mão). Limites municipais: IBGE, via github.com/tbrugz/geodata-br.
// Mapa local de Santa Catarina em SVG: funciona sem internet e sem serviço de mapas.
export const mapaSC = {{
  largura: {W:.0f},
  altura: {H:.1f},
  lng0: {lng0},
  lat1: {lat1},
  k: {K:.6f},
  esc: {esc:.4f},
}}

/** Converte latitude/longitude para coordenadas do SVG. */
export function projetar(lat: number, lng: number): [number, number] {{
  return [(lng - mapaSC.lng0) * mapaSC.k * mapaSC.esc, (mapaSC.lat1 - lat) * mapaSC.esc]
}}

/** Municípios: nome e traçado. */
export const municipiosSC: ReadonlyArray<readonly [nome: string, tracado: string]> = {json.dumps(muns, ensure_ascii=False)}
'''
open('src/data/mapa-sc.ts', 'w').write(ts)
print(len(ts) // 1024, 'KB', W, H)
