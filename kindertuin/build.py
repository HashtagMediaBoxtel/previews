#!/usr/bin/env python3
"""Bouwt kindertuin/index.html uit het Claude Design-canvas.

Gebruik: python3 kindertuin/build.py <map met .dc.html> <kindertuin.css> <site.css>
De afbeeldingen staan al in kindertuin/assets/ als <blob-id>.<ext>; een nieuwe blob moet je daar eerst bij zetten.
"""
import json, os, re, subprocess, sys

HIER = os.path.dirname(os.path.abspath(__file__))
src, *css = sys.argv[1:]
assets = os.path.join(HIER, 'assets')
bestanden = {f.split('.')[0]: f for f in os.listdir(assets)}
# cache-buster: browsers houden css/js van GitHub Pages 10 min vast
v = lambda pad: '?v=%d' % os.path.getmtime(pad)


def blobs(tekst, prefix):
    def vervang(m):
        assert m.group(1) in bestanden, 'blob ontbreekt in assets/: ' + m.group(1)
        return prefix + bestanden[m.group(1)]
    return re.sub(r'/_blob/([0-9a-f]{32})', vervang, tekst)


for pad in css:  # stylesheets naar assets/, blob-urls relatief aan assets/
    open(os.path.join(assets, os.path.basename(pad)), 'w').write(blobs(open(pad).read(), ''))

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
{chr(10).join(f'<link rel="stylesheet" href="assets/{os.path.basename(p)}{v(p)}">' for p in css)}
<link rel="stylesheet" href="preview.css{v(os.path.join(HIER, 'preview.css'))}">
<style>
{chr(10).join(styles)}
</style>
</head>
<body>
{body}
<script src="preview.js{v(os.path.join(HIER, 'preview.js'))}"></script>
</body>
</html>
'''
open(os.path.join(HIER, 'index.html'), 'w').write(blobs(html, 'assets/'))
print('geschreven: kindertuin/index.html')
