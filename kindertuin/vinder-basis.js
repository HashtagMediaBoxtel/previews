// Klein stukje weergave voor de locatievinder: vult de opmaak met de gegevens en werkt alleen bij wat verandert.
class DCLogic {
  constructor(props) { this.props = props; this.state = {}; }
  setState(nieuw, klaar) { this.state = { ...this.state, ...nieuw }; if (klaar) this.klaar.push(klaar); this.forceUpdate(); }
  forceUpdate() { if (this.gepland) return; this.gepland = true; queueMicrotask(() => this.teken()); }
  teken() {
    this.gepland = false;
    werkBij(this.plek, bouw(this.opmaak.content.childNodes, this.renderVals(), ''));
    this.klaar.splice(0).forEach((f) => f());
  }
  start(plek, html) {
    Object.assign(this, { plek, klaar: [], opmaak: document.createElement('template') });
    this.opmaak.innerHTML = html;
    this.teken();
    this.componentDidMount?.();
  }
}
const haal = (pad, v) => pad.trim().split('.').reduce((o, k) => o?.[k], v);
// Opmaak + gegevens naar een lijst elementen, elk met een vaste sleutel zodat overgangen op de kaart doorlopen
function bouw(nodes, v, sleutel) {
  return [...nodes].flatMap((n, i) => {
    const k = sleutel + i;
    if (n.nodeType === 3) return [{ k, tekst: n.data.replace(/\{\{(.*?)\}\}/g, (_, p) => haal(p, v) ?? '') }];
    if (n.nodeType !== 1) return [];
    const heel = (naam) => haal(n.getAttribute(naam).slice(2, -2), v);
    if (n.localName === 'sc-if') return heel('value') ? bouw(n.childNodes, v, k + '-') : [];
    if (n.localName === 'sc-for') return heel('list').flatMap((item, x) => bouw(n.childNodes, { ...v, [n.getAttribute('as')]: item }, k + '-' + x + '-'));
    const attrs = [...n.attributes].map((a) => [a.name, /^\{\{[^}]*\}\}$/.test(a.value) ? heel(a.name) : a.value.replace(/\{\{(.*?)\}\}/g, (_, p) => haal(p, v))]);
    return [{ k, n, attrs, kids: bouw(n.childNodes, v, '') }];
  });
}
function werkBij(ouder, lijst) {
  const oud = ouder.ktKids || new Map(), nieuw = new Map();
  for (const d of lijst) nieuw.set(d.k, oud.get(d.k) || (d.n ? document.createElementNS(d.n.namespaceURI, d.n.localName) : document.createTextNode('')));
  oud.forEach((el, k) => { if (!nieuw.has(k)) el.remove(); });
  ouder.ktKids = nieuw;
  lijst.forEach((d, i) => {
    const el = nieuw.get(d.k);
    if (!d.n) { if (el.data !== d.tekst) el.data = d.tekst; }
    else { d.attrs.forEach(([naam, w]) => zetAttr(el, naam, w, !oud.has(d.k))); werkBij(el, d.kids); }
    if (ouder.childNodes[i] !== el) ouder.insertBefore(el, ouder.childNodes[i] || null);
  });
}
function zetAttr(el, naam, w, eerste) {
  if (naam === 'ref') { if (eerste) w(el); }
  else if (typeof w === 'function') el[naam === 'onchange' && el.type !== 'checkbox' ? 'oninput' : naam] = w;
  else if (naam === 'value' || naam === 'checked') { if (el[naam] !== w) el[naam] = w; }
  else if (w == null || w === false) el.removeAttribute(naam);
  else if (el.getAttribute(naam) !== String(w)) el.setAttribute(naam, w);
}
