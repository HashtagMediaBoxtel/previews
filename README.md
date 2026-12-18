# Previews

Klikbare ontwerpvoorbeelden voor klanten, gepubliceerd met GitHub Pages op
https://previews.hashtagwebsites.nl/ (repo: HashtagMediaBoxtel/previews; DNS: CNAME `previews` → `hashtagmediaboxtel.github.io.` in DirectAdmin).
Voorbeeld: https://previews.hashtagwebsites.nl/archimae/
Eén map per klant; elke pagina is een eigen `index.html` (`/klant/`, `/klant/projecten/`).
Alle pagina's hebben `noindex` en `robots.txt` sluit zoekmachines uit.

## Een pagina bijwerken

1. Werk het ontwerp bij in Claude Design.
2. Zorg dat de `.dc.html`-bestanden van het canvas lokaal staan (bv. de map `ontwerp/` van de klant).
3. Draai:

   ```
   python3 _tools/export.py archimae /pad/naar/ontwerp
   ```

4. Commit en push. GitHub Pages staat binnen een minuut live.

## Versies naast elkaar (zoals Archimae)

Elke versie krijgt een eigen map (`archimae/v1/`, `archimae/v2/`); `archimae/index.html` is een overzicht met een kaart per versie.
Een oude versie blijft staan zoals hij is; alleen de versie in `pages.json` wordt opnieuw geëxporteerd.
Nieuwe versie: zet `"v3/index.html": "<Canvaspagina>"` in `pages.json`, draai de export, maak een schermafbeelding `v3/voorbeeld.jpg` (1440×900) en voeg een kaart toe aan het overzicht.

## Een pagina of klant toevoegen

- Nieuwe pagina: zet een regel in `<klant>/pages.json`, bijvoorbeeld `"projecten/index.html": "Projecten"`, en draai de export.
- Nieuwe klant: maak een map met een `pages.json` (titel, `blobs`-adres van het canvas, pagina's).
  Het `blobs`-adres is `https://<canvas-id>.frame.claudeusercontent.com`; afbeeldingen worden eenmalig naar `<klant>/assets/` gehaald.

Links tussen pagina's (`href="#"` in het ontwerp) moeten in het ontwerp naar de echte paden wijzen, zoals `/archimae/projecten/`.
