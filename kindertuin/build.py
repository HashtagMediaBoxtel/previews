#!/usr/bin/env python3
"""Bouwt kindertuin/<versie>/index.html uit het Claude Design-canvas.

Gebruik: python3 kindertuin/build.py <versie, bv. v2> <map met .dc.html> <kindertuin.css> <site.css>
Oude versies blijven staan zoals ze zijn. Nieuwe versie: kopieer preview.css en preview.js uit de vorige versiemap,
bouw, maak <versie>/voorbeeld.jpg (1440x900) en zet een kaart in kindertuin/index.html.
De afbeeldingen zijn gedeeld en staan al in kindertuin/assets/ als <blob-id>.<ext>; een nieuwe blob moet je daar eerst bij zetten.
"""
import json, os, re, subprocess, sys

HIER = os.path.dirname(os.path.abspath(__file__))
versie, src, *css = sys.argv[1:]
uit = os.path.join(HIER, versie)
assert re.fullmatch(r'v\d+', versie) and os.path.isdir(uit), 'map bestaat niet: ' + uit
assets = os.path.join(HIER, 'assets')
bestanden = {f.split('.')[0]: f for f in os.listdir(assets)}
# cache-buster: browsers houden css/js van GitHub Pages 10 min vast
v = lambda pad: '?v=%d' % os.path.getmtime(pad)


def blobs(tekst, prefix):
    def vervang(m):
        assert m.group(1) in bestanden, 'blob ontbreekt in assets/: ' + m.group(1)
        return prefix + bestanden[m.group(1)]
    return re.sub(r'/_blob/([0-9a-f]{32})', vervang, tekst)


for pad in css:
    open(os.path.join(uit, os.path.basename(pad)), 'w').write(blobs(open(pad).read(), '../assets/'))

out = json.loads(subprocess.check_output(['node', os.path.join(HIER, '..', '_tools', 'export-dc.js'), src, 'Home']))
links, styles = [], []
for h in out['helmets']:
    for l in re.findall(r'<link\b[^>]*>', h):
        if l not in links: links.append(l)
    for s in re.findall(r'<style>(.*?)</style>', h, re.S):
        if s.strip() not in styles: styles.append(s.strip())
body = out['body'].replace('<main style="--scherm:900px">', '<main>')  # canvas-bord heeft vaste hoogte; echte pagina vult het scherm

html = f'''<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Kindertuin · voorbeeld</title>
{chr(10).join(links)}
{chr(10).join(f'<link rel="stylesheet" href="{os.path.basename(p)}{v(p)}">' for p in css)}
<link rel="stylesheet" href="preview.css{v(os.path.join(uit, 'preview.css'))}">
<style>
{chr(10).join(styles)}
</style>
</head>
<body>
{body}
<script src="preview.js{v(os.path.join(uit, 'preview.js'))}"></script>
</body>
</html>
'''
open(os.path.join(uit, 'index.html'), 'w').write(blobs(html, '../assets/'))
print('geschreven: kindertuin/%s/index.html' % versie)
