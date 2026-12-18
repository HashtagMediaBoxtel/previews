#!/usr/bin/env node
// Bouwt dehaan/index.html uit het Claude Design-canvas (variant A, Impeccable).
// Gebruik: node dehaan/build.js <pad naar Main.dc.html>
// De afbeeldingen staan al in dehaan/assets/ als <blob-id>.<ext>; een nieuwe blob moet je daar eerst bij zetten.
const fs = require('fs'), path = require('path');
const HIER = __dirname, raw = fs.readFileSync(process.argv[2], 'utf8');
const assets = Object.fromEntries(fs.readdirSync(path.join(HIER, 'assets')).map((f) => [f.split('.')[0], f]));

const x = raw.slice(raw.indexOf('<x-dc>') + 6, raw.indexOf('</x-dc>'));
const helmet = x.match(/<helmet>([\s\S]*?)<\/helmet>/)[1];
let body = x.replace(/<helmet>[\s\S]*?<\/helmet>/, '');
const js = raw.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
class DCLogic { constructor(p) { this.props = p; } setState() {} }
const vals = new (new Function('DCLogic', js + '\nreturn Component;')(DCLogic))({}).renderVals();
const ev = (e, scope) => new Function('v', 'with(v){return (' + e + ')}')(scope);
const gaten = (s, scope) => s.replace(/\{\{([^}]*)\}\}/g, (_, e) => String(ev(e, scope)).replace(/&/g, '&amp;').replace(/</g, '&lt;'));

body = body.replace(/\s(on[A-Z]\w*)="\{\{\s*(\w+)\s*\}\}"/g, (_, evt, k) => ` data-dc-${evt.slice(2).toLowerCase()}="${k}"`);
body = body.replace(/<sc-if\s+value="\{\{([^}]*)\}\}"[^>]*>([\s\S]*?)<\/sc-if>/g, (_, e, inner) => (ev(e, vals) ? inner : ''));
body = body.replace(/<sc-for\s+list="\{\{([^}]*)\}\}"\s+as="(\w+)"[^>]*>([\s\S]*?)<\/sc-for>/g,
  (_, lijst, as, inner) => ev(lijst, vals).map((item) => gaten(inner, { ...vals, [as]: item })).join(''));
body = gaten(body, vals);

const html = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>De Haan Natuursteen en Hout · voorbeeld</title>
<link rel="icon" href="/_blob/f4644853cde196eea9ff6c0895edea50">
${helmet.trim()}
</head>
<body>
${body.trim()}
<script>
// Formulieren: in het voorbeeld wordt niets verstuurd, alleen de bevestiging getoond.
document.querySelectorAll('form[data-dc-submit]').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault();
  if (f.id === 'advies') { location.hash = 'contact'; return; }
  if (!f.querySelector('[role=status]')) f.lastElementChild.insertAdjacentHTML('beforeend', '<span role="status" style="font-weight: 600">Dank u. We nemen zo snel mogelijk contact met u op.</span>');
}));
</script>
</body>
</html>
`;
const uit = html.replace(/\/_blob\/([0-9a-f]{32})/g, (_, id) => {
  if (!assets[id]) throw new Error('blob ontbreekt in assets/: ' + id);
  return 'assets/' + assets[id];
});
fs.writeFileSync(path.join(HIER, 'index.html'), uit);
console.log('geschreven: dehaan/index.html');
