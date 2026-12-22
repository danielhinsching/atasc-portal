#!/usr/bin/env python3
"""Gera src/data/mapa-sc.ts (mapa local de Santa Catarina em SVG).
Fontes:
  - limites municipais do IBGE: https://github.com/tbrugz/geodata-br (geojson/geojs-42-mun.json). Esses limites incluem
    águas marítimas e baías e estão generalizados: a Ilha de Florianópolis aparece colada em São José e Palhoça.
  - linha de costa: Natural Earth 10m (domínio público), geojson/ne_10m_land.geojson de github.com/nvkelso/natural-earth-vector.
Cada município é recortado pela terra firme (costa levemente alargada, para não comer terra real), o que separa a ilha, abre as
baías Norte e Sul e tira o mar dos polígonos. Depois a geometria é simplificada preservando a topologia.
Requer: pip install shapely
Uso: python3 scripts/gerar-mapa-sc.py geojs-42-mun.json ne_10m_land.geojson > /dev/null   (grava src/data/mapa-sc.ts)"""
import json, math, sys
from shapely.geometry import shape, box, mapping
from shapely.ops import unary_union
import shapely

TOL = 0.003           # graus (~330 m): simplificação (mantém o canal da ilha)
ALARGA_COSTA = 0.0015  # graus (~170 m): folga mínima na costa do Natural Earth
d = json.load(open(sys.argv[1]))
terra = json.load(open(sys.argv[2]))
caixa = box(-54.5, -29.6, -47.8, -25.5)
massa = unary_union([shape(f['geometry']).intersection(caixa) for f in terra['features'] if shape(f['geometry']).intersects(caixa)]).buffer(ALARGA_COSTA)
muns_geo = []
for f in d['features']:
    g = shape(f['geometry']).buffer(0).intersection(massa)
    muns_geo.append((f['properties']['name'], g))
# simplifica tudo junto, mantendo as divisas compartilhadas coladas (shapely >= 2.1); senão, por município com topologia
try:
    simp = shapely.coverage_simplify([g for _, g in muns_geo], TOL)
    muns_geo = [(n, g) for (n, _), g in zip(muns_geo, simp)]
except Exception:
    muns_geo = [(n, g.simplify(TOL, preserve_topology=True)) for n, g in muns_geo]

def polys_de(g):
    return [g] if g.geom_type == 'Polygon' else [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']

pts = [c for _, g in muns_geo for p in polys_de(g) for c in p.exterior.coords]
LAT0 = -27.6
K = math.cos(math.radians(LAT0))
lng0, lng1 = min(p[0] for p in pts), max(p[0] for p in pts)
lat0, lat1 = min(p[1] for p in pts), max(p[1] for p in pts)
W = 1000.0
esc = W / ((lng1 - lng0) * K)
H = (lat1 - lat0) * esc

def proj(lng, lat):
    return ((lng - lng0) * K * esc, (lat1 - lat) * esc)

def path(g):
    out = []
    for p in polys_de(g):
        for ring in [p.exterior, *p.interiors]:
            xy = [proj(*c) for c in ring.coords]
            if len(xy) < 4: continue
            out.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in xy[:-1]) + 'Z')
    return ''.join(out)

muns = [(n, path(g)) for n, g in muns_geo if not g.is_empty]

ts = f'''// GERADO por scripts/gerar-mapa-sc.py (não edite à mão). Limites municipais: IBGE (github.com/tbrugz/geodata-br) recortados pela costa do Natural Earth.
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
