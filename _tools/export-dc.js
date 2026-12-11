#!/usr/bin/env node
// Export a Claude Design page whose components use {{holes}} and renderVals() (export.py can't) to one static HTML body.
// Usage: node _tools/export-dc.js <design-folder> <Page> > body.html
// Holes are filled from renderVals() with default state; event holes (onClick="{{x}}") become data-dc="x"
// so a page script can wire them. <sc-if value="..."> keeps its content only when the value is truthy.
const fs = require('fs'), path = require('path');
const [src, page] = process.argv.slice(2);

class DCLogic { constructor(props) { this.props = props; this.state = undefined; } setState() {} }
const helmets = [];

function split(raw) {
  const x = raw.slice(raw.indexOf('<x-dc>') + 6, raw.indexOf('</x-dc>'));
  const h = x.match(/<helmet>([\s\S]*?)<\/helmet>/);
  if (h) helmets.push(h[1]);
  const js = (raw.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/) || [])[1] || '';
  return { body: x.replace(/<helmet>[\s\S]*?<\/helmet>/, ''), js };
}

function attrs(s) {
  const o = {};
  for (const m of s.matchAll(/([\w-]+)="([^"]*)"/g)) o[m[1]] = m[2];
  return o;
}

function render(name, props) {
  const { body, js } = split(fs.readFileSync(path.join(src, name + '.dc.html'), 'utf8'));
  const Component = js.includes('class Component') ? new Function('DCLogic', js + '\nreturn Component;')(DCLogic) : null;
  const vals = Component ? new Component(props).renderVals() : {};
  const ev = (e) => new Function('v', 'with(v){return (' + e + ')}')(vals);
  let out = body;
  // events -> data-dc hooks
  out = out.replace(/\s(on[A-Z]\w*)="\{\{\s*(\w+)\s*\}\}"/g, (_, evt, k) => ` data-dc-${evt.slice(2).toLowerCase()}="${k}"`);
  // sc-if
  out = out.replace(/<sc-if\s+value="\{\{([^}]*)\}\}"[^>]*>([\s\S]*?)<\/sc-if>/g, (_, e, inner) => (ev(e) ? inner : ''));
  // imports: resolve holes in attributes to real values, then recurse
  out = out.replace(/<dc-import\s+([^>]*)>\s*<\/dc-import>/g, (_, a) => {
    const p = {};
    for (const [k, v] of Object.entries(attrs(a))) {
      if (k === 'name' || k.startsWith('hint-')) continue;
      const m = v.match(/^\{\{([^}]*)\}\}$/);
      p[k] = m ? ev(m[1]) : v === 'true' ? true : v === 'false' ? false : v;
    }
    return render(attrs(a).name, p);
  });
  out = out.replace(/\{\{([^}]*)\}\}/g, (_, e) => String(ev(e)));
  return out;
}

const body = render(page, {});
process.stdout.write(JSON.stringify({ helmets, body }));
