// Ilatek · construye memoria de traducción EN desde las copias históricas.
//
// No publica ni copia HTML: usa la copia inglesa anterior únicamente como
// memoria para emparejar textos del HTML español ACTUAL con su traducción ya
// revisada. El generador siempre parte de la página española actual.
//
//   node tools/build-en-memory.mjs
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { ROOT } from './site-paths.mjs';
import { LANG_PAGES } from './lang-map.mjs';

const HISTORY = {
  home: '.tmp-verify/en-before/home/en/landing-pages/home.en.html',
  'airbnb-turnover': '.tmp-verify/en-before/servicios/airbnb-turnover/en/landing-pages/airbnb-turnover.en.html',
  alfombras: '.tmp-verify/en-before/servicios/alfombras/en/landing-pages/alfombras.en.html',
  'canaletas-y-bajantes': '.tmp-verify/en-before/servicios/canaletas-y-bajantes/en/landing-pages/canaletas-y-bajantes.en.html',
  comunidades: '.tmp-verify/en-before/Comunidades/en/landing-pages/communities.en.html',
  electrodomesticos: '.tmp-verify/en-before/servicios/electrodomesticos/en/landing-pages/electrodomesticos.en.html',
  'empozamiento-de-techos': '.tmp-verify/en-before/servicios/empozamiento-de-techos/en/landing-pages/empozamiento-de-techos.en.html',
  garantia: '.tmp-verify/en-before/garantia/en/landing-pages/ghl-garantia-embed.en.html',
  'impermeabilizacion-de-techos': '.tmp-verify/en-before/categorias/impermeabilizacion-de-techos/en/landing-pages/impermeabilizacion-de-techos.en.html',
  'inspeccion-de-techos': '.tmp-verify/en-before/servicios/inspeccion-de-techos/en/landing-pages/inspeccion-de-techos.en.html',
  'inspeccion-y-mantenimiento-de-techos': '.tmp-verify/en-before/categorias/inspeccion-y-mantenimiento-de-techos/en/landing-pages/inspeccion-y-mantenimiento-de-techos.en.html',
  'instalacion-y-reemplazo-de-techos': '.tmp-verify/en-before/servicios/instalacion-y-reemplazo-de-techos/en/landing-pages/instalacion-y-reemplazo-de-techos.en.html',
  'lavado-a-presion': '.tmp-verify/en-before/servicios/lavado-a-presion/en/landing-pages/lavado-a-presion.en.html',
  'lavado-a-presion-techos': '.tmp-verify/en-before/servicios/lavado-a-presion-techos/en/landing-pages/lavado-a-presion-techos.en.html',
  'limpieza-comercial': '.tmp-verify/en-before/categorias/limpieza-comercial/en/landing-pages/limpieza-comercial.en.html',
  'limpieza-de-mudanza': '.tmp-verify/en-before/servicios/limpieza-de-mudanza/en/landing-pages/limpieza-de-mudanza.en.html',
  'limpieza-de-techos-y-canaletas': '.tmp-verify/en-before/servicios/limpieza-de-techos-y-canaletas/en/landing-pages/limpieza-de-techos-y-canaletas.en.html',
  'limpieza-estandar': '.tmp-verify/en-before/servicios/limpieza-estandar/en/landing-pages/limpieza-estandar.en.html',
  'limpieza-industrial': '.tmp-verify/en-before/categorias/limpieza-industrial/en/landing-pages/limpieza-industrial.en.html',
  'limpieza-profunda': '.tmp-verify/en-before/servicios/limpieza-profunda/en/landing-pages/limpieza-profunda.en.html',
  'limpieza-residencial': '.tmp-verify/en-before/categorias/limpieza-residencial/en/landing-pages/limpieza-residencial.en.html',
  'mantenimiento-de-techos': '.tmp-verify/en-before/servicios/mantenimiento-de-techos/en/landing-pages/mantenimiento-de-techos.en.html',
  'membrana-asfaltica': '.tmp-verify/en-before/servicios/membrana-asfaltica/en/landing-pages/membrana-asfaltica.en.html',
  organizacion: '.tmp-verify/en-before/servicios/organizacion/en/landing-pages/organizacion.en.html',
  politica: '.tmp-verify/en-before/politica-de-privacidad/en/landing-pages/ghl-politica-embed.en.html',
  'post-construccion': '.tmp-verify/en-before/servicios/post-construccion/en/landing-pages/post-construccion.en.html',
  'recubrimiento-elastomerico': '.tmp-verify/en-before/servicios/recubrimiento-elastomerico/en/landing-pages/recubrimiento-elastomerico.en.html',
  'reparacion-de-filtraciones': '.tmp-verify/en-before/servicios/reparacion-de-filtraciones/en/landing-pages/reparacion-de-filtraciones.en.html',
  'reparacion-de-goteras': '.tmp-verify/en-before/servicios/reparacion-de-goteras/en/landing-pages/reparacion-de-goteras.en.html',
  'reparacion-de-grietas-techos': '.tmp-verify/en-before/servicios/reparacion-de-grietas-techos/en/landing-pages/reparacion-de-grietas-techos.en.html',
  'reparacion-de-techos': '.tmp-verify/en-before/categorias/reparacion-de-techos/en/landing-pages/reparacion-de-techos.en.html',
  'reparacion-post-huracan': '.tmp-verify/en-before/servicios/reparacion-post-huracan/en/landing-pages/reparacion-post-huracan.en.html',
  resenas: '.tmp-verify/en-before/resenas/en/landing-pages/resenas.en.html',
  'sellado-acrilico': '.tmp-verify/en-before/servicios/sellado-acrilico/en/landing-pages/sellado-acrilico.en.html',
  'sellado-de-poliuretano': '.tmp-verify/en-before/servicios/sellado-de-poliuretano/en/landing-pages/sellado-de-poliuretano.en.html',
  'sellado-de-silicona': '.tmp-verify/en-before/servicios/sellado-de-silicona/en/landing-pages/sellado-de-silicona.en.html',
  'sellado-de-techos': '.tmp-verify/en-before/categorias/sellado-de-techos/en/landing-pages/sellado-de-techos.en.html',
  'sellado-de-techos-comercial': '.tmp-verify/en-before/servicios/sellado-de-techos-comercial/en/landing-pages/sellado-de-techos-comercial.en.html',
  'sellado-de-techos-industrial': '.tmp-verify/en-before/servicios/sellado-de-techos-industrial/en/landing-pages/sellado-de-techos-industrial.en.html',
  'sellado-de-techos-residencial': '.tmp-verify/en-before/servicios/sellado-de-techos-residencial/en/landing-pages/sellado-de-techos-residencial.en.html',
  servicios: '.tmp-verify/en-before/categorias/servicios/en/landing-pages/servicios.en.html',
  'servicios-techos': '.tmp-verify/en-before/categorias/techos/en/landing-pages/servicios-techos.en.html',
  'techos-de-asfalto': '.tmp-verify/en-before/servicios/techos-de-asfalto/en/landing-pages/techos-de-asfalto.en.html',
  'techos-de-concreto': '.tmp-verify/en-before/servicios/techos-de-concreto/en/landing-pages/techos-de-concreto.en.html',
  'techos-de-madera': '.tmp-verify/en-before/servicios/techos-de-madera/en/landing-pages/techos-de-madera.en.html',
  'techos-de-teja': '.tmp-verify/en-before/servicios/techos-de-teja/en/landing-pages/techos-de-teja.en.html',
  'techos-de-zinc': '.tmp-verify/en-before/servicios/techos-de-zinc/en/landing-pages/techos-de-zinc.en.html',
  'techos-planos': '.tmp-verify/en-before/servicios/techos-planos/en/landing-pages/techos-planos.en.html',
  'techos-por-segmento': '.tmp-verify/en-before/categorias/techos-por-segmento/en/landing-pages/techos-por-segmento.en.html',
  techos: '.tmp-verify/en-before/categorias/techos/en/landing-pages/techos.en.html',
  terminos: '.tmp-verify/en-before/terminos-y-condiciones/en/landing-pages/ghl-terminos-embed.en.html',
  tragaluces: '.tmp-verify/en-before/servicios/tragaluces/en/landing-pages/tragaluces.en.html',
  ventanas: '.tmp-verify/en-before/servicios/ventanas/en/landing-pages/ventanas.en.html',
};

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const strip = (html) => html
  .replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, (all, attrs) => (/ld\+json/i.test(attrs) ? all : ''))
  .replace(/<style\b[\s\S]*?<\/style>/gi, '');
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const sanitizeTarget = (s) => String(s || '')
  .replace(/\$\s?\d[\d,.]*/g, (price) => (/^\$\s?(?:50|250)$/.test(price.replace(/\s/g, '')) ? price : '$250'))
  .replace(/\bFree\s+/gi, '')
  .replace(/\b(?:per|por)\s+(?:sq\.?\s*ft|ft\u00b2|square\s+foot|foot|window|ventana)\b/gi, '')
  .replace(/\s{2,}/g, ' ')
  .trim();
const hasBadPrice = (s) => {
  const prices = String(s || '').match(/\$\s?\d[\d,.]*/g) || [];
  return prices.some((p) => !/^\$\s?(?:50|250)$/.test(p.replace(/\s/g, '')));
};
const looksSpanish = (s) => /[\u00c0-\u00ff]|\b(?:de|del|la|el|los|las|para|con|sin|desde|hasta|tu|su|servicio|servicios|techos|techo|limpieza|más|años|garantía|depósito|agendar|cotización|municipios|casa|casas|agua|tiempo|nuestro|nuestra)\b/i.test(s);

function lcsPairs(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i].sig === b[j].sig ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i].sig === b[j].sig) { out.push([a[i], b[j]]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return out;
}

async function extract(page, html) {
  await page.setContent('<!doctype html><html><body>' + strip(html) + '</body></html>', { waitUntil: 'domcontentloaded' });
  return page.evaluate(() => {
    const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const pathOf = (e, root) => {
      const chain = [];
      while (e && e !== root && e.nodeType === 1) {
        const parent = e.parentElement;
        const index = parent ? [...parent.children].indexOf(e) : 0;
        chain.unshift(e.tagName.toLowerCase() + ':' + index);
        e = parent;
      }
      return chain.join('>');
    };
    const sigOf = (e) => [e.tagName.toLowerCase(), e.className ? String(e.className).split(/\s+/).slice(0, 2).join('.') : '', e.id || ''].join('|');
    const out = {};
    const faq = [];
    const roots = [...document.querySelectorAll('main, section[id], footer')];
    for (const root of roots.length ? roots : [document.body]) {
      const rootKey = root.id || root.tagName.toLowerCase() + ':' + [...(root.parentElement ? root.parentElement.children : [])].indexOf(root);
      const slots = [];
      const attrs = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const value = norm(node.nodeValue);
        if (!value) continue;
        const parent = node.parentElement;
        if (!parent || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/i.test(parent.tagName)) continue;
        if (parent.closest('#ilatek-nav, #ilatek-footer')) continue;
        slots.push({ path: pathOf(parent, root), sig: sigOf(parent), text: value });
      }
      root.querySelectorAll('img[alt], [title], [aria-label], [placeholder]').forEach((el) => {
        if (el.closest('#ilatek-nav, #ilatek-footer')) return;
        for (const name of ['alt', 'title', 'aria-label', 'placeholder']) {
          const value = norm(el.getAttribute(name));
          if (!value) continue;
          attrs.push({ path: pathOf(el, root) + '@' + name, sig: sigOf(el) + '|' + name, text: value });
        }
      });
      out[rootKey] = { slots, attrs };
      root.querySelectorAll('details').forEach((d) => {
        const h = d.querySelector('summary h3, h3');
        if (!h) return;
        const ps = [...d.querySelectorAll('p')];
        const answer = norm(ps.map((p) => p.textContent).join(' '));
        const q = norm(h.textContent);
        if (q && answer) faq.push({ q, a: answer });
      });
    }
    return { roots: out, faq };
  });
}

const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
].filter(Boolean).find((p) => fs.existsSync(p));
if (!chrome) throw new Error('Chrome/Edge no disponible');

const browser = await chromium.launch({ executablePath: chrome, headless: true });
const context = await browser.newContext();
const page = await context.newPage();
await context.route('**/*', (route) => route.abort());

const pages = {};
const faqPages = {};
const globalVotes = {};
for (const item of LANG_PAGES) {
  const histRel = HISTORY[item.esSlug];
  if (!histRel || !fs.existsSync(path.join(ROOT, histRel))) continue;
  const es = await extract(page, read(item.source));
  const en = await extract(page, read(histRel));
  const pairs = {};
  const accept = (source, target) => {
    target = sanitizeTarget(target);
    if (!target || source === target) return;
    if (looksSpanish(target) && !/Puerto Rico|Añasco|Juncos|San Juan/i.test(target)) return;
    if (source.length < 2) return;
    pairs[source] = target;
    const votes = globalVotes[source] || (globalVotes[source] = {});
    votes[target] = (votes[target] || 0) + 1;
  };
  for (const root of Object.keys(es.roots)) {
    if (!en.roots[root]) continue;
    const a = es.roots[root], b = en.roots[root];
    const byPath = new Map(b.slots.map((s) => [s.path, s.text]));
    for (const slot of a.slots) {
      const exact = byPath.get(slot.path);
      if (exact) accept(slot.text, exact);
    }
    for (const [left, right] of lcsPairs(a.slots, b.slots)) accept(left.text, right.text);
    const byAttrPath = new Map(b.attrs.map((s) => [s.path, s.text]));
    for (const slot of a.attrs) {
      const exact = byAttrPath.get(slot.path);
      if (exact) accept(slot.text, exact);
    }
    for (const [left, right] of lcsPairs(a.attrs, b.attrs)) accept(left.text, right.text);
  }
  pages[item.esSlug] = pairs;
  faqPages[item.esSlug] = es.faq.map((item, i) => {
    const old = en.faq[i];
    if (!old || !old.q || !old.a) return null;
    if (looksSpanish(old.q) || looksSpanish(old.a)) return null;
    return { q: sanitizeTarget(old.q), a: sanitizeTarget(old.a) };
  }).filter(Boolean);
  console.log(item.esSlug, Object.keys(pairs).length);
}
await browser.close();

const global = {};
for (const [source, votes] of Object.entries(globalVotes)) {
  const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  if (best) global[source] = best[0];
}
fs.writeFileSync(path.join(ROOT, 'src/i18n/en-auto.json'), JSON.stringify({ generatedFrom: 'copias EN históricas; solo memoria de traducción', pages, faq: faqPages, global }, null, 2) + '\n');
console.log('auto pages:', Object.keys(pages).length, 'faq:', Object.keys(faqPages).length, 'global:', Object.keys(global).length);
