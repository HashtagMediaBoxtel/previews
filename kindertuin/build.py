#!/usr/bin/env python3
"""Bouwt Home en Vind een locatie in kindertuin/<versie>/ uit het Claude Design-canvas.

Gebruik: python3 kindertuin/build.py <versie, bv. v2> <map met .dc.html> <kindertuin.css> <site.css> <locaties.css>
Oude versies blijven staan zoals ze zijn. Nieuwe versie: kopieer preview.css en preview.js uit de vorige versiemap,
bouw, maak <versie>/voorbeeld.jpg (1440x900) en zet een kaart in kindertuin/index.html.
De afbeeldingen zijn gedeeld en staan al in kindertuin/assets/ als <blob-id>.<ext>; een nieuwe blob moet je daar eerst bij zetten.
"""
import json, os, re, shutil, subprocess, sys, tempfile

HIER = os.path.dirname(os.path.abspath(__file__))
versie, src, *css = sys.argv[1:]
uit = os.path.join(HIER, versie)
assert re.fullmatch(r'v\d+', versie) and os.path.isdir(uit), 'map bestaat niet: ' + uit
assets = os.path.join(HIER, 'assets')
bestanden = {f.split('.')[0]: f for f in os.listdir(assets)}
# cache-buster: browsers houden css/js van GitHub Pages 10 min vast
v = lambda pad: '?v=%d' % os.path.getmtime(pad)

PAGINAS = {  # bord op het canvas: (map, titel)
    'Home': ('', 'Kindertuin · voorbeeld'),
    'Locaties': ('vind-een-locatie/', 'Vind een locatie · Kindertuin · voorbeeld'),
}


def bestand(blob):
    assert blob in bestanden, 'blob ontbreekt in assets/: ' + blob
    return bestanden[blob]


def blobs(tekst, prefix):
    return re.sub(r'/_blob/([0-9a-f]{32})', lambda m: prefix + bestand(m.group(1)), tekst)


def koppel(body, op):
    """Links waarvan de pagina al bestaat laten werken; de rest blijft #."""
    def link(m):
        tekst = re.sub(r'<[^>]*>', '', m.group(3)).strip()
        doel = 'vind-een-locatie/' if tekst == 'Vind een locatie' else '' if 'naar de homepage' in m.group(1) + m.group(2) else None
        return m.group(0) if doel is None else '<a%shref="%s"%s>%s</a>' % (m.group(1), op + doel or './', m.group(2), m.group(3))
    return re.sub(r'<a([^>]*)href="#"([^>]*)>(.*?)</a>', link, body, flags=re.S)


def vinder():
    """Locatievinder: opmaak en logica van het canvas in één gewoon script."""
    raw = open(os.path.join(src, 'Locatievinder-v1.dc.html')).read()
    opmaak = raw.split('</helmet>')[1].split('</x-dc>')[0].strip()
    logica = re.search(r'<script type="text/x-dc"[^>]*>\n(.*?)</script>', raw, re.S)[1]
    js = "%s\n%s\nconst OPMAAK = %s;\nnew Component({ luister: true }).start(document.getElementById('locatievinder'), OPMAAK);\n" % (
        open(os.path.join(HIER, 'vinder-basis.js')).read(), logica, json.dumps(opmaak, ensure_ascii=False))
    return re.sub(r'\b[0-9a-f]{32}\b', lambda m: bestand(m[0]), js.replace('/_blob/', '../../assets/'))


for pad in css:
    open(os.path.join(uit, os.path.basename(pad)), 'w').write(blobs(open(pad).read(), '../assets/'))
open(os.path.join(uit, 'locatievinder.js'), 'w').write(vinder())

# export-dc.js kent geen lussen: op Locaties komt een lege plek die locatievinder.js vult
tmp = tempfile.mkdtemp()
shutil.copytree(src, tmp, dirs_exist_ok=True)
pad = os.path.join(tmp, 'Locaties.dc.html')
bord, n = re.subn(r'<dc-import name="Locatievinder-v1"[^>]*></dc-import>', '<div id="locatievinder"></div>', open(pad).read())
assert n == 1
open(pad, 'w').write(bord)

for bord, (map_, titel) in PAGINAS.items():
    op = '../' * map_.count('/')
    out = json.loads(subprocess.check_output(['node', os.path.join(HIER, '..', '_tools', 'export-dc.js'), tmp, bord]))
    links, styles = [], []
    for h in out['helmets']:
        for l in re.findall(r'<link\b[^>]*>', h):
            if l not in links: links.append(l)
        for s in re.findall(r'<style>(.*?)</style>', h, re.S):
            if s.strip() not in styles: styles.append(s.strip())
    body = re.sub(r'(<main[^>]*?) style="--scherm: ?900px"', r'\1', out['body'])  # canvas-bord heeft vaste hoogte; echte pagina vult het scherm
    body = re.sub(r'<a href="Locaties(?:Mobiel)?\.dc\.html"[^>]*>.*?</a>', '', body)  # hulplinks van het canvas
    body = koppel(body, op)
    assert ' ref=' not in body and '.dc.html' not in body
    scripts = ['preview.js'] + (['locatievinder.js'] if 'id="locatievinder"' in body else [])

    html = f'''<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{titel}</title>
{chr(10).join(links)}
{chr(10).join(f'<link rel="stylesheet" href="{op}{os.path.basename(p)}{v(p)}">' for p in css)}
<link rel="stylesheet" href="{op}preview.css{v(os.path.join(uit, 'preview.css'))}">
<style>
{chr(10).join(styles)}
</style>
</head>
<body>
{body}
{chr(10).join(f'<script src="{op}{s}{v(os.path.join(uit, s))}"></script>' for s in scripts)}
</body>
</html>
'''
    os.makedirs(os.path.join(uit, map_), exist_ok=True)
    open(os.path.join(uit, map_, 'index.html'), 'w').write(blobs(html, op + '../assets/'))
    print('geschreven: kindertuin/%s/%sindex.html' % (versie, map_))
