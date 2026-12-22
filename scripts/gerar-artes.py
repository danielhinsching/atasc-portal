#!/usr/bin/env python3
"""Gera as capas (SVG 1200x630) dos eventos e cursos que ainda não têm foto, a partir do texto.
Uso: python3 scripts/gerar-artes.py   (grava em public/eventos e public/cursos)"""
import html, os, textwrap

RAIZ = os.path.join(os.path.dirname(__file__), '..', 'public')
VERDE, ESCURO, CLARO, OURO = '#266e1e', '#123d0e', '#f4f8ef', '#f2b705'

def motivo(tipo):
    """Desenho central à direita (área ~ 700..1120 x 120..470)."""
    c = '#ffffff'
    if tipo == 'rede':  # encontro de lideranças
        pts = [(910, 190), (1040, 300), (800, 330), (950, 430), (1090, 175)]
        lig = [(0, 1), (0, 2), (1, 3), (2, 3), (1, 4), (0, 4)]
        s = ''.join(f'<line x1="{pts[a][0]}" y1="{pts[a][1]}" x2="{pts[b][0]}" y2="{pts[b][1]}" stroke="{c}" stroke-opacity=".55" stroke-width="5"/>' for a, b in lig)
        s += ''.join(f'<circle cx="{x}" cy="{y}" r="{34 if i == 0 else 24}" fill="{OURO if i == 0 else c}"/>' for i, (x, y) in enumerate(pts))
        return s
    if tipo == 'mesa':  # reunião de diretoria / conselho
        s = f'<ellipse cx="930" cy="320" rx="190" ry="86" fill="{c}" fill-opacity=".92"/>'
        for i in range(6):
            import math
            a = math.pi * 2 * i / 6 + .3
            s += f'<circle cx="{920 + 225 * math.cos(a):.0f}" cy="{320 + 125 * math.sin(a):.0f}" r="30" fill="{OURO if i == 0 else c}" fill-opacity=".95"/>'
        return s
    if tipo == 'fiscal':  # conselho fiscal: documento com visto
        return (f'<rect x="800" y="130" width="260" height="340" rx="22" fill="{c}"/>'
                + ''.join(f'<rect x="835" y="{185 + i * 62}" width="190" height="14" rx="7" fill="{VERDE}" fill-opacity=".35"/>' for i in range(4))
                + f'<circle cx="1030" cy="430" r="62" fill="{OURO}"/><path d="M1000 430l22 24 42-52" fill="none" stroke="{ESCURO}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>')
    if tipo == 'congresso':  # capelo + espigas
        s = f'<path d="M930 160 L1110 245 L930 330 L750 245Z" fill="{c}"/><path d="M820 290v85c0 40 220 40 220 0v-85l-110 50z" fill="{c}" fill-opacity=".85"/>'
        s += f'<line x1="1090" y1="255" x2="1090" y2="360" stroke="{OURO}" stroke-width="8"/><circle cx="1090" cy="372" r="14" fill="{OURO}"/>'
        for k in range(5):
            s += f'<ellipse cx="{770 + k * 26}" cy="{455 - k * 6}" rx="9" ry="22" fill="{OURO}" transform="rotate({-25 + k * 12} {770 + k * 26} {455 - k * 6})"/>'
        return s
    if tipo == 'curso':  # quadro/lousa com broto
        return (f'<rect x="760" y="140" width="330" height="220" rx="20" fill="{c}"/>'
                f'<rect x="790" y="170" width="150" height="14" rx="7" fill="{VERDE}" fill-opacity=".4"/><rect x="790" y="200" width="220" height="14" rx="7" fill="{VERDE}" fill-opacity=".4"/>'
                f'<path d="M925 460v-90" stroke="{OURO}" stroke-width="10" stroke-linecap="round"/><path d="M925 410c-70 0-95-45-95-80 60 0 95 30 95 80zM925 395c0-55 40-85 95-85 0 45-35 85-95 85z" fill="{OURO}"/>')
    if tipo == 'credito':  # moedas + broto
        s = ''.join(f'<ellipse cx="{900 + (i % 2) * 70}" cy="{420 - i * 38}" rx="115" ry="34" fill="{OURO}" stroke="{ESCURO}" stroke-width="6"/>' for i in range(4))
        return s + f'<path d="M930 190c-60 0-85 40-85 75 55 0 85-28 85-75zM940 205c0-50 38-78 88-78 0 42-32 78-88 78z" fill="{c}"/><path d="M938 290V190" stroke="{c}" stroke-width="9" stroke-linecap="round"/>'
    if tipo == 'solo':  # camadas de solo + broto
        s = ''.join(f'<rect x="740" y="{300 + i * 52}" width="380" height="60" fill="{col}" fill-opacity=".9"/>' for i, col in enumerate(['#8a5a2b', '#6f4520', '#4d2f14']))
        return s + f'<path d="M930 300V190" stroke="{c}" stroke-width="10" stroke-linecap="round"/><path d="M930 240c-70 0-95-45-95-80 60 0 95 30 95 80zM930 225c0-55 40-85 95-85 0 45-35 85-95 85z" fill="{c}"/>'
    if tipo == 'fala':  # balões de fala
        return (f'<rect x="760" y="140" width="250" height="150" rx="34" fill="{c}"/><path d="M810 290l-18 55 70-55z" fill="{c}"/>'
                f'<rect x="880" y="290" width="230" height="140" rx="34" fill="{OURO}"/><path d="M1060 430l24 50-72-50z" fill="{OURO}"/>'
                + ''.join(f'<circle cx="{820 + i * 46}" cy="215" r="12" fill="{VERDE}"/>' for i in range(3)))
    return ''

def arte(titulo, linha1, linha2, tipo, rotulo):
    esc = html.escape
    linhas = textwrap.wrap(titulo, 19)[:5]
    tam = 54 if len(linhas) <= 3 else 44
    t = ''.join(f'<text x="70" y="{210 + i * (tam + 14)}" font-size="{tam}" font-weight="800">{esc(l)}</text>' for i, l in enumerate(linhas))
    y = 210 + len(linhas) * (tam + 14) + 20
    info = ''.join(f'<text x="70" y="{y + i * 40}" font-size="28" fill="#dcebd2">{esc(x)}</text>' for i, x in enumerate([linha1, linha2]) if x)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" role="img" aria-label="{esc(titulo)}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{VERDE}"/><stop offset="1" stop-color="{ESCURO}"/></linearGradient>
<pattern id="l" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><rect width="46" height="46" fill="none"/><rect y="20" width="46" height="6" fill="#fff" fill-opacity=".05"/></pattern></defs>
<rect width="1200" height="630" fill="url(#g)"/><rect width="1200" height="630" fill="url(#l)"/>
<circle cx="930" cy="310" r="260" fill="#fff" fill-opacity=".07"/>
<g font-family="Montserrat, 'Segoe UI', Arial, sans-serif" fill="#fff">
<rect x="70" y="70" width="{40 + 15 * len(rotulo)}" height="46" rx="23" fill="{OURO}"/><text x="{70 + 20}" y="102" font-size="22" font-weight="800" fill="{ESCURO}" letter-spacing="1">{esc(rotulo.upper())}</text>
{t}{info}
<text x="70" y="585" font-size="26" font-weight="700" fill="#fff" fill-opacity=".85">ATASC · Técnicos Agrícolas de Santa Catarina</text></g>
{motivo(tipo)}
</svg>'''

EVENTOS = {
 'lxxiii-encontro-estadual-de-liderancas': ('LXXIII Encontro Estadual de Lideranças', '26 de janeiro de 2024', 'Campos Novos/SC', 'rede'),
 'lxxiv-encontro-estadual-de-liderancas': ('LXXIV Encontro Estadual de Lideranças', '13 de setembro de 2024', 'Campos Novos/SC', 'rede'),
 'lxxv-encontro-estadual-de-liderancas': ('LXXV Encontro Estadual de Lideranças', '4 de abril de 2025', 'Campos Novos/SC', 'rede'),
 'lxxvi-encontro-estadual-de-liderancas': ('LXXVI Encontro Estadual de Lideranças', '12 de setembro de 2025', 'Campos Novos/SC', 'rede'),
 'lxxvii-encontro-estadual-de-liderancas': ('LXXVII Encontro Estadual de Lideranças', '27 de março de 2026', 'Campos Novos/SC', 'rede'),
 'reuniao-diretoria-executiva-2024': ('Reunião da Diretoria Executiva 2024', '23 de julho de 2024', 'Sede, Florianópolis/SC', 'mesa'),
 'reuniao-conselho-fiscal-2026': ('Reunião do Conselho Fiscal 2026', '3 de fevereiro de 2026', 'Sede, Florianópolis/SC', 'fiscal'),
 'x-conea-xiii-eneasc-vii-cetasc': ('X CONEA · XIII ENEASC · VII CETASC', '9 de setembro de 2026', 'Casa do Cheff, Xanxerê/SC', 'congresso'),
 'teste-reuniao-diretoria-janeiro': ('Reunião da Diretoria', '19 de janeiro de 2027', 'Sede, Florianópolis/SC', 'mesa'),
 'teste-encontro-liderancas-fevereiro': ('Encontro Estadual de Lideranças', '12 de fevereiro de 2027', 'Campos Novos/SC', 'rede'),
 'teste-curso-receituario-marco': ('Curso de Receituário Agronômico', '5 de março de 2027', 'IFC Camboriú/SC', 'curso'),
 'teste-jetasc-xv-abril': ('JETASC XV', '23 de abril de 2027', 'ASTEL, Florianópolis/SC', 'congresso'),
}
CURSOS = {
 'credito-rural-campos-novos-2015': ('Curso de Crédito Rural', '2015', 'Campos Novos/SC', 'credito'),
 'projetos-credito-rural-campos-novos-2014': ('Elaboração de Projetos de Crédito Rural', '2014', 'Campos Novos/SC', 'credito'),
 'projetos-credito-rural-rio-do-sul-2012': ('Elaboração de Projetos de Crédito Rural', '2012', 'Rio do Sul/SC', 'credito'),
 'fertilidade-do-solo-ararangua-2012': ('Curso de Fertilidade do Solo', '2012', 'Araranguá/SC', 'solo'),
 'lideranca-comunicacao-canoinhas-2012': ('Liderança e Comunicação para a Extensão Rural', '2012', 'Canoinhas/SC', 'fala'),
}
for pasta, dados, rot in (('eventos', EVENTOS, 'Evento'), ('cursos', CURSOS, 'Curso')):
    os.makedirs(os.path.join(RAIZ, pasta), exist_ok=True)
    for slug, (t, a, b, m) in dados.items():
        open(os.path.join(RAIZ, pasta, f'{slug}.svg'), 'w').write(arte(t, a, b, m, rot))
print('ok', len(EVENTOS) + len(CURSOS))
