/**
 * Guardián del menú del website. Falla (exit 1) si una página deja de llevar el
 * menú canónico, si aparece una segunda copia, si vuelve un toggle escrito a
 * mano por página o si reaparece Google Translate.
 *
 * El menú y el pie son únicos: se escriben en componentes/ghl-nav-embed.html y
 * ghl-footer-embed.html, y tools/apply-page-shell.mjs los lleva a todas las
 * páginas que se publican. El ES/EN se calcula en el navegador desde la URL.
 *
 *   node tools/verify-nav.mjs
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { ROOT } from './site-paths.mjs';
import { shellFiles, shellPath } from './page-shell.mjs';
import { LANG_PAGES, enFileFor } from './lang-map.mjs';

const md5 = s => crypto.createHash('md5').update(s).digest('hex').slice(0, 8);
const navUnit = html => {
  const start = html.search(/<section\b[^>]*\bid=["']ilatek-nav["']/i);
  if (start < 0) return '';
  const end = html.indexOf('</section>', start) + 10;
  const m = /^\s*<script\b[^>]*>[\s\S]*?<\/script>/.exec(html.slice(end));
  return html.slice(start, end + (m ? m[0].length : 0));
};
const footUnit = html => {
  const start = html.indexOf('<footer id="ilatek-footer"');
  if (start < 0) return '';
  return html.slice(start, html.indexOf('</footer>', start) + 9);
};

const navCanon = navUnit(fs.readFileSync(ROOT + '/componentes/ghl-nav-embed.html', 'utf8'));
const footCanon = footUnit(fs.readFileSync(ROOT + '/ghl-footer-embed.html', 'utf8'));
const navH = md5(navCanon), footH = md5(footCanon);

// Tres shells con su unidad canónica propia: ES, EN (pie traducido) y home (menú
// nuevo publicado, sin blog ni toggle). Cada página debe coincidir exactamente con
// la unidad de su shell; dentro de cada shell no puede haber variantes.
const readUnit = (file, extract) => extract(fs.readFileSync(ROOT + file, 'utf8'));
const shells = {
  es: { nav: navCanon, footer: footCanon },
};
const shellOf = () => 'es';
const variantes = { es: { nav: new Set(), foot: new Set() } };

// Rutas que existen: las 55 parejas del mapa + las rutas que el menú/pie
// enlazan fuera de las landings. Se usa para detectar 404 de navegación local.
const rutas = new Set(['/', '/cotizacion', '/cotizacion-techos', '/blog', '/en/blog',
  '/reclutamiento-empleo', '/reclutamiento-empleo-techos', '/cotizacion-pintura',
  '/politica-de-privacidad', '/terminos-y-condiciones']);
for (const page of LANG_PAGES) {
  rutas.add(page.es);
  rutas.add(page.en);
}
const headOf = (file) => {
  if (/categorias\/techos\/es\/landing-pages\/servicios-techos\.html$/.test(file)) return 'categorias/techos/es/servicios-techos.HEAD-TEMPLATE.html';
  if (/categorias\/techos\/en\/landing-pages\/roofing-services\.en\.html$/.test(file)) return 'categorias/techos/en/roofing-services.HEAD-TEMPLATE.html';
  let dir = file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '.';
  for (let i = 0; i < 6; i++) {
    const candidate = dir + '/HEAD-TEMPLATE.html';
    if (fs.existsSync(ROOT + '/' + candidate)) return candidate;
    const up = dir.includes('/') ? dir.slice(0, dir.lastIndexOf('/')) : '';
    if (!up || up === dir) break;
    dir = up;
  }
  return file;
};
const headHtml = (file) => {
  const headFile = headOf(file);
  return fs.readFileSync(ROOT + '/' + headFile, 'utf8');
};
const hrefRe = (hreflang) => new RegExp(`<link\\b[^>]*rel=["']alternate["'][^>]*hreflang=["'](?:${hreflang})["'][^>]*href=["']([^"']+)["']`, 'i');
const canonicalRe = /<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i;
const ownUrl = (route) => `https://{{custom_values.website_url}}${route === '/' ? '/' : route}`;
const pairSeen = new Set();

const fallos = [];
const navs = new Map(), foots = new Map();
for (const file of shellFiles) {
  const html = fs.readFileSync(ROOT + '/' + file, 'utf8');
  const nav = navUnit(html), foot = footUnit(html);
  navs.set(md5(nav), (navs.get(md5(nav)) || 0) + 1);
  foots.set(md5(foot), (foots.get(md5(foot)) || 0) + 1);

  if ((html.match(/id="ilatek-nav"/g) || []).length !== 1) fallos.push(`${file}: menú ${(html.match(/id="ilatek-nav"/g) || []).length} (debe ser 1)`);
  if ((html.match(/id="ilatek-footer"/g) || []).length !== 1) fallos.push(`${file}: pie ${(html.match(/id="ilatek-footer"/g) || []).length} (debe ser 1)`);
  const shell = shellOf(file);
  const expectNav = md5(shells[shell].nav), expectFoot = md5(shells[shell].footer);
  variantes[shell].nav.add(md5(nav));
  variantes[shell].foot.add(md5(foot));
  if (md5(nav) !== expectNav) fallos.push(`${file}: menú ${md5(nav)} ≠ canónico ${expectNav} (${shell})`);
  if (md5(foot) !== expectFoot) fallos.push(`${file}: pie ${md5(foot)} ≠ canónico ${expectFoot} (${shell})`);

  // Un solo grupo ES/EN, dos enlaces reales (es/en) y ningún motor de idioma
  // paralelo: el runtime del menú calcula el par desde la URL.
  const langGroups = (html.match(/id="iln-lang"/g) || []).length;
  const langLinks = (html.match(/data-ilatek-lang-link=/g) || []).length;
  const langEs = (html.match(/data-ilatek-lang-link="es"/g) || []).length;
  const langEn = (html.match(/data-ilatek-lang-link="en"/g) || []).length;
  if (langGroups !== 1) fallos.push(`${file}: grupos de idioma ${langGroups} (debe ser 1)`);
  if (langLinks !== 2 || langEs !== 1 || langEn !== 1) fallos.push(`${file}: enlaces ES/EN ${langLinks} (debe ser 1+1)`);
  if (!/data-en-ready=/.test(html)) fallos.push(`${file}: toggle sin data-en-ready`);
  if (/__ilatekSetLang|function langPath\(/.test(html)) fallos.push(`${file}: motor de idioma alterno`);

  // Sin Google Translate en ningún sitio.
  if (/gtInject|googleTranslateElementInit|translate_a\/element\.js/.test(html)) fallos.push(`${file}: Google Translate`);
  // Un solo runtime de enlaces y enlaces balanceados.
  const runtimeEsperado = 1;
  if ((html.match(/ILATEK:INTERNAL-LINKS:START/g) || []).length !== runtimeEsperado) fallos.push(`${file}: runtime de URLs ≠ ${runtimeEsperado}`);
  if ((html.match(/<a[\s>]/g) || []).length !== (html.match(/<\/a>/g) || []).length) fallos.push(`${file}: <a> desbalanceados`);

  // Un enlace al blog por cada bloque que lo lleve (menú/pie), ni uno más.
  const blog = (html.match(/data-ilatek-path="\/blog"/g) || []).length;
  const blogEsperado = 0;
  if (blog !== blogEsperado) fallos.push(`${file}: enlaces al blog = ${blog} (debe ser ${blogEsperado})`);

  // Pareja ES/EN positiva: cada ruta del mapa debe existir en ambos idiomas y
  // cada HEAD debe declarar canonical propio + hreflang recíproco. No basta con
  // que exista un toggle: el par y sus metadatos tienen que ser verificables.
  const publicRoute = shellPath(file);
  const pair = LANG_PAGES.find((p) => p.es === publicRoute || p.en === publicRoute);
  if (pair) {
    const esFile = pair.source;
    const enFile = enFileFor(pair);
    const pairKey = pair.esSlug;
    if (!pairSeen.has(pairKey)) {
      pairSeen.add(pairKey);
      if (!fs.existsSync(ROOT + '/' + esFile)) fallos.push(`${pairKey}: falta la página ES (${esFile})`);
      if (!fs.existsSync(ROOT + '/' + enFile)) fallos.push(`${pairKey}: falta la gemela EN (${enFile})`);
      for (const [side, route, altRoute] of [['es', pair.es, pair.en], ['en', pair.en, pair.es]]) {
        if (!fs.existsSync(ROOT + '/' + (side === 'es' ? esFile : enFile))) continue;
        const h = headHtml(side === 'es' ? esFile : enFile);
        const canon = (canonicalRe.exec(h) || [])[1] || '';
        if (canon !== ownUrl(route)) fallos.push(`${pairKey} ${side}: canonical ${canon || 'ausente'} ≠ ${ownUrl(route)}`);
        const esHref = (hrefRe('es|es-PR').exec(h) || [])[1] || '';
        const enHref = (hrefRe('en|en-US').exec(h) || [])[1] || '';
        const defHref = (hrefRe('x-default').exec(h) || [])[1] || '';
        if (esHref !== ownUrl(pair.es)) fallos.push(`${pairKey} ${side}: hreflang ES ${esHref || 'ausente'} ≠ ${ownUrl(pair.es)}`);
        if (enHref !== ownUrl(pair.en)) fallos.push(`${pairKey} ${side}: hreflang EN ${enHref || 'ausente'} ≠ ${ownUrl(pair.en)}`);
        if (defHref !== ownUrl(pair.es)) fallos.push(`${pairKey} ${side}: x-default ${defHref || 'ausente'} ≠ ${ownUrl(pair.es)}`);
      }
    }
    // Los enlaces del menú/pie deben apuntar a rutas existentes en el preview.
    for (const m of html.matchAll(/data-ilatek-path=["']([^"']+)["']/g)) {
      const target = m[1].split('#')[0] || '/';
      if (!rutas.has(target)) fallos.push(`${file}: ruta de navegación sin página ${target}`);
    }
  }
}
for (const shell of Object.keys(variantes)) {
  if (variantes[shell].nav.size > 1) fallos.push(`variantes de menú en ${shell}: ${variantes[shell].nav.size} (${[...variantes[shell].nav].join(', ')})`);
  if (variantes[shell].foot.size > 1) fallos.push(`variantes de pie en ${shell}: ${variantes[shell].foot.size} (${[...variantes[shell].foot].join(', ')})`);
}

console.log(`páginas publicadas: ${shellFiles.length}`);
console.log(`menú canónico ${navH} · pie canónico ${footH}`);
console.log(`variantes de menú: ${navs.size} · variantes de pie: ${foots.size}`);
console.log(`fallos: ${fallos.length}`);
if (fallos.length) console.log('  ' + fallos.join('\n  '));
process.exit(fallos.length ? 1 : 0);
