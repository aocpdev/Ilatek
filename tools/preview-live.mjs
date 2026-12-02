// Ilatek · Live Preview local de todo el lote de publicación.
//
// Uso:
//   node tools/preview-live.mjs            puerto libre, imprime la URL
//   node tools/preview-live.mjs 8787       puerto fijo
//
// Sirve cada artefacto de GHL-PUBLICAR/lote-sitio/por-pagina en su slug real,
// resuelve los Custom Values de GHL con datos de ejemplo (Juncos, Puerto Rico)
// y mantiene la navegación dentro del preview. En /__preview/ está el panel de
// aprobación con los criterios del propietario medidos página por página.
//
// Los envíos de formularios se desvían a /__preview/webhook: un preview nunca
// debe crear oportunidades reales en GoHighLevel.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { faqItems, schemaFaqs, flat } from '../src/faq/faq-core.mjs';
import { LANG_PAGES } from './lang-map.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOTE = path.join(ROOT, 'GHL-PUBLICAR/lote-sitio/por-pagina');
const LOTE_EN = path.join(ROOT, 'GHL-PUBLICAR/lote-en/por-pagina');
const SOCIAL_PLAN = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/social/plan.json'), 'utf8'));
const PAIRS = new Map();
for (const p of LANG_PAGES) {
  PAIRS.set(p.es, { es: p.es, en: p.en });
  PAIRS.set(p.en, { es: p.es, en: p.en });
}
const PORT = Number(process.argv[2] || process.env.PORT || 0);
const HOST = '127.0.0.1';
let boundPort = PORT;

const VALUES = {
  business__county_name: 'Juncos, Puerto Rico',
  county_name_and_state: 'Juncos, Puerto Rico',
  business__email: 'info@ilatekpr.com',
  business__phone: '787-561-7333',
  website_url: `${HOST}:${PORT}`,
  facebook_url: 'https://www.facebook.com/ilatek.pr/',
  instagram_url: 'https://www.instagram.com/ilatek.pr/',
  pixel_id: '2092249571384387',
};

const CLIMA_SKIP = new Set([
  '001-inicio', '005-comunidades', '006-conocenos', '010-garantia',
  '027-politica', '035-resenas', '053-terminos',
  'en-about', 'en-communities', 'en-warranty', 'en-privacy-policy',
  'en-reviews', 'en-terms-and-conditions',
]);

const md5 = (s) => crypto.createHash('md5').update(s).digest('hex').slice(0, 8);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function unit(html, startRe, endTag) {
  const m = startRe.exec(html);
  if (!m) return '';
  const start = m.index;
  const end = html.indexOf(endTag, start);
  return end < 0 ? '' : html.slice(start, end + endTag.length);
}
const navUnit = (h) => unit(h, /<section\b[^>]*\bid=["']ilatek-nav["']/i, '</section>');
const footerUnit = (h) => unit(h, /<footer\b[^>]*\bid=["']ilatek-footer["']/i, '</footer>');

const CANONICAL_FOOTER = fs.readFileSync(path.join(ROOT, 'ghl-footer-embed.html'), 'utf8');
const FOOTER_HASH = md5(footerUnit(CANONICAL_FOOTER));

// ── Rutas del lote ──────────────────────────────────────────────────────────
function readInfo(dir) {
  const file = path.join(dir, '1-PAGINA.txt');
  if (!fs.existsSync(file)) return null;
  const info = fs.readFileSync(file, 'utf8');
  const one = (re) => { const m = re.exec(info); return m ? m[1].trim() : ''; };
  const slug = one(/^Slug:\s*(.*)$/m);
  return {
    folder: path.basename(dir),
    slug,
    route: slug === '(raíz)' || slug === '/' ? '/' : '/' + slug.replace(/^\/+/, ''),
    name: one(/^Nombre en GHL:\s*(.*)$/m) || path.basename(dir),
    action: one(/^Acción:\s*(.*)$/m),
    url: one(/^URL:\s*(.*)$/m),
    source: one(/^Origen en el repo:\s*(.*)$/m),
    lang: one(/^Idioma del artefacto:\s*(.*)$/m) || 'es',
    artifact: path.join(dir, '2-CODIGO-CUSTOM-HTML.html'),
  };
}

function loadPages(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => readInfo(path.join(dir, d.name)))
    .filter((p) => p && fs.existsSync(p.artifact));
}

const pages = [...loadPages(LOTE), ...loadPages(LOTE_EN)]
  .sort((a, b) => a.folder.localeCompare(b.folder) || a.route.localeCompare(b.route));

const routes = new Map();
for (const page of pages) routes.set(page.route, page);

const alias = (from, to) => { const p = routes.get(to); if (p) routes.set(from, p); };
alias('/politica-de-privacidad', '/politica');
alias('/terminos-y-condiciones', '/terminos');
alias('/home', '/');

// Alias de compatibilidad solicitado por el propietario: /servico es una
// variante ortográfica del hub real. No se sirve una copia: se responde con
// un 308 permanente hacia /servicios, que sigue siendo la URL canónica.
const PERMANENT_REDIRECTS = new Map([
  ['/servico', '/servicios'],
]);

const extras = new Map();
const extra = (route, file, name) => {
  if (fs.existsSync(file)) extras.set(route, { route, name, file });
};
extra('/cotizacion', path.join(ROOT, 'ghl-custom-code-embedded.html'), 'Cotizador de limpieza');
extra('/cotizacion-techos', path.join(ROOT, 'cotizacion-techos/ghl-cotizacion-techos-embed.html'), 'Cotizador de techos');

const placeholders = new Map([
  ['/cotizacion-pintura', 'Cotizador de pintura'],
  ['/reclutamiento-empleo', 'Reclutamiento (limpieza)'],
  ['/reclutamiento-empleo-techos', 'Reclutamiento (techos)'],
]);

// ── Resolución de Custom Values ─────────────────────────────────────────────
function resolveValues(html) {
  return html
    .replace(/https?:\/\/\{\{\s*custom_values\.website_url\s*\}\}/gi, `http://${HOST}:${boundPort}`)
    .replace(/\{\{\s*custom_values\.website_url\s*\}\}/gi, `${HOST}:${boundPort}`)
    .replace(/\{\{\s*custom_values\.([a-zA-Z0-9_]+)\s*\}\}/g, (_, k) => VALUES[k] ?? '')
    .replace(/https:\/\/www\.ilatekpr\.com/gi, `http://${HOST}:${boundPort}`)
    .replace(/https:\/\/ilatekpr\.com/gi, `http://${HOST}:${boundPort}`)
    // Las fotos nuevas viven en el repo y todavía no en el CDN remoto: el preview
    // las sirve localmente para que se puedan aprobar antes de publicar.
    .replace(/https?:\/\/cdn\.jsdelivr\.net\/gh\/aocpdev\/Ilatek@main\/(assets\/optimized\/(?:techos\/reemplazos|svc-[a-z0-9-]+|social\/servicios\.jpg)[^"'\s<>]*)/gi, `http://${HOST}:${boundPort}/__preview/local/$1`)
    .replace(/https:\/\/services\.leadconnectorhq\.com\/hooks\//gi, '/__preview/webhook/')
    .replace(/(https?:\/\/)\1+/gi, '$1');
}

// ── Criterios de aprobación ─────────────────────────────────────────────────
function jsonLd(html) {
  const blocks = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  let valid = 0;
  for (const raw of blocks) {
    try { JSON.parse(raw); valid++; } catch { /* se reporta abajo */ }
  }
  return { blocks: blocks.length, valid };
}

function visiblePrices(html) {
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const amounts = [...new Set([...body.matchAll(/\$\s?(\d[\d,]*(?:\.\d+)?)/g)]
    .map((m) => m[1].replace(/,+$/, '').replace(/,/g, '')))];
  return amounts;
}

function criteriaFor(page, html) {
  const out = {};
  const folder = page.folder;
  const nav = navUnit(html);
  const foot = footerUnit(html);
  const tokens = (html.match(/\{\{\s*custom_values\./g) || []).length;
  const bridge = /puente de custom values: versión de Axel Castro/.test(html);
  const linkRuntime = /ILATEK:INTERNAL-LINKS:START/.test(html);

  out['Custom Values'] = (bridge && linkRuntime && tokens >= 20)
    ? { s: 'pass', d: `${tokens} tokens · puente Axel Castro` }
    : { s: 'fail', d: !bridge ? 'sin puente Axel Castro' : !linkRuntime ? 'sin runtime de enlaces' : `${tokens} tokens` };

  const ld = jsonLd(html);
  // Mismo modelo que src/faq/faq-core.mjs: todo <details> con H3 y respuesta
  // cuenta, también las cláusulas legales que la página muestra desplegables.
  const faqV = faqItems(html).filter((x) => x.q);
  const faqS = schemaFaqs(html);
  const hasFaqPage = /"@type"\s*:\s*"FAQPage"/.test(html);
  out['Schema'] = (ld.blocks > 0 && ld.valid === ld.blocks && (!faqV.length || hasFaqPage))
    ? { s: 'pass', d: `${ld.valid} JSON-LD válidos${hasFaqPage ? ' · FAQPage' : ''}` }
    : { s: 'fail', d: `${ld.valid}/${ld.blocks} JSON-LD válidos${faqV.length && !hasFaqPage ? ' · falta FAQPage' : ''}` };

  const visNames = faqV.map((x) => flat(x.q));
  const schNames = faqS.map((x) => flat(x.q));
  const faqMissing = faqV.filter((x) => !schNames.includes(flat(x.q)));
  const schemaExtra = faqS.filter((x) => !visNames.includes(flat(x.q)));
  const faqTokens = faqS.filter((x) => /\{\{\s*custom_values\./.test(x.q)).length;
  const literal = faqV.filter((x) => /\bPuerto Rico\b|\bPR\b/.test(x.q));
  if (!faqV.length && !faqS.length) {
    out['FAQ'] = { s: 'na', d: 'sin FAQ en esta página' };
  } else if (faqMissing.length || schemaExtra.length) {
    out['FAQ'] = { s: 'fail', d: `${faqMissing.length} H3 sin schema · ${schemaExtra.length} schema sin H3` };
  } else if (literal.length) {
    out['FAQ'] = { s: 'fail', d: `${literal.length} pregunta(s) con Puerto Rico literal: usa el Custom Value` };
  } else {
    out['FAQ'] = { s: 'pass', d: `${faqV.length} H3 = ${faqS.length} schema · ${faqTokens} pregunta(s) con Custom Values` };
  }

  const prices = visiblePrices(html);
  const bad = prices.filter((p) => !['50', '250'].includes(p));
  out['Precios'] = bad.length
    ? { s: 'fail', d: `importes fuera de norma: ${bad.map((p) => '$' + p).join(', ')}` }
    : { s: 'pass', d: prices.length ? prices.map((p) => '$' + p).join(' · ') : 'sin importes visibles' };

  const clima = /id="ilatek-clima"/.test(html);
  if (CLIMA_SKIP.has(folder) && !clima) out['Clima'] = { s: 'na', d: 'no aplica a esta página' };
  else out['Clima'] = clima
    ? { s: 'pass', d: /data-clima-county/.test(html) ? 'sección + datos por municipio' : 'sección sin data-clima-county' }
    : { s: 'fail', d: 'sin sección de clima' };

  const footCss = /\.ilf-social a\{flex:1 1 0/.test(html) && /flex-wrap:nowrap/.test(html);
  const footEsOk = foot && md5(foot) === FOOTER_HASH && footCss;
  // La gemela inglesa traduce el texto, pero debe conservar la misma estructura
  // canónica y la regla social móvil del Home.
  const footEnOk = foot && /\.ilf-bleed/.test(foot) && /class="ilf-top"/.test(foot) && (foot.match(/class="ilf-list"/g) || []).length === 2 && /class="ilf-social"/.test(foot) && footCss;
  const footOk = page.lang === 'en' ? footEnOk : footEsOk;
  out['Footer'] = footOk
    ? { s: 'pass', d: page.lang === 'en' ? 'footer canónico EN · estructura + regla móvil' : `canónico ${FOOTER_HASH} · regla móvil` }
    : { s: 'fail', d: !foot ? 'sin footer' : page.lang === 'en' ? 'footer EN sin estructura canónica' : md5(foot) !== FOOTER_HASH ? `footer ${md5(foot)} ≠ ${FOOTER_HASH}` : 'sin regla social móvil' };

  const conocenos = (html.match(/id="ilatek-conocenos"/g) || []).length;
  const aboutLink = /data-ilatek-path="\/conocenos"/.test(nav) || /data-ilatek-path="\/conocenos"/.test(html);
  const dedicatedAbout = page.route === '/conocenos' || page.route === '/en/about';
  out['Conócenos'] = ((dedicatedAbout ? conocenos === 1 : conocenos === 0) && aboutLink)
    ? { s: 'pass', d: 'sin residuo · menú a /conocenos' }
    : { s: 'fail', d: conocenos && !dedicatedAbout ? 'residuo de sección en la página' : 'menú sin /conocenos' };

  const langGroup = /id="iln-lang"/.test(nav);
  const langLinks = (nav.match(/data-ilatek-lang-link=/g) || []).length;
  out['Menú'] = /data-ilatek-path="\/pintura-residencial"/.test(nav) && langGroup && langLinks === 2
    ? { s: 'pass', d: 'Pintura Residencial + toggle ES/EN' }
    : { s: 'fail', d: !/data-ilatek-path="\/pintura-residencial"/.test(nav) ? 'falta Pintura Residencial' : 'falta el toggle ES/EN único' };

  const heroCard = /class="[^"]*hero-card/.test(html);
  out['Hero móvil'] = !heroCard
    ? { s: 'na', d: 'sin foto de hero' }
    : (/\[class\*="-hero-copy"\]\{display:contents\}/.test(html) && /\[class\*="-hero-card"\]\{order:3/.test(html))
      ? { s: 'pass', d: 'foto debajo del H1' }
      : { s: 'fail', d: 'falta el orden móvil de pintura' };

  out['100vh'] = folder === '001-inicio'
    ? { s: 'pass', d: 'Home: secciones a 100vh' }
    : (/ILATEK:APPROVAL:START/.test(html) && /min-height:100vh/.test(html))
      ? { s: 'pass', d: 'secciones a pantalla completa' }
      : { s: 'fail', d: 'falta min-height:100vh' };

  // Cambios globales aplicados a todo el lote: las imágenes de servicio usan
  // las URLs nuevas (no los marcadores svc-*-800), cada imagen con alt visible
  // lleva sus metadatos localizados ES/EN y las reseñas conservan el runtime de
  // autoajuste. Una página no puede quedar en verde sin esto.
  const legacySvc = (html.match(/svc-(?:regular|ventanas)-800\.webp/g) || []).length;
  const imgTags = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const contentImgs = imgTags.filter((t) => /\balt\s*=\s*["']\s*[^"'\s]/.test(t));
  const unlocalized = contentImgs.filter((t) => !/data-ilatek-local-alt/.test(t) || !/data-ilatek-local-title/.test(t));
  const hasReviews = /reputationhub\.site\/reputation/.test(html);
  const reviewsRuntime = /ILATEK:REVIEWS-AUTOSIZE/.test(html);
  const globalProblems = [];
  if (legacySvc) globalProblems.push(`${legacySvc} imagen(es) antiguas svc-*-800`);
  if (unlocalized.length) globalProblems.push(`${unlocalized.length}/${contentImgs.length} imágenes con alt sin localizar`);
  if (hasReviews && !reviewsRuntime) globalProblems.push('reseñas sin runtime de autoajuste');
  out['Actualización global'] = globalProblems.length
    ? { s: 'fail', d: globalProblems.join(' · ') }
    : { s: 'pass', d: `${contentImgs.length} imágenes localizadas${hasReviews ? ' · reseñas con autoajuste' : ' · sin widget de reseñas'}` };

  return out;
}

function evaluate(page) {
  const html = fs.readFileSync(page.artifact, 'utf8');
  const c = criteriaFor(page, html);
  const vals = Object.values(c);
  const pass = vals.filter((v) => v.s === 'pass').length;
  const fail = vals.filter((v) => v.s === 'fail').length;
  const na = vals.filter((v) => v.s === 'na').length;
  return { page, c, pass, fail, na, total: vals.length - na, html };
}

// ── Inventario de imágenes del panel ───────────────────────────────────────
// Se lee del artefacto real que se sirve en el preview. No se inventan rutas
// ni se consultan catálogos externos: cada miniatura es el mismo src del HTML.
const imageCache = new Map();
const decodeAttr = (value) => String(value || '')
  .replace(/&amp;/gi, '&').replace(/&#0*38;/g, '&')
  .replace(/&quot;/gi, '"').replace(/&#0*39;/g, "'")
  .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>');
function attrOf(tag, name) {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return decodeAttr(m ? (m[1] ?? m[2] ?? m[3] ?? '') : '');
}
function imagesFor(page) {
  if (imageCache.has(page.artifact)) return imageCache.get(page.artifact);
  const html = fs.readFileSync(page.artifact, 'utf8');
  const found = new Map();
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    let src = attrOf(tag, 'src').trim();
    if (!src && attrOf(tag, 'srcset')) src = attrOf(tag, 'srcset').split(',')[0].trim().split(/\s+/)[0];
    // El artefacto contiene una plantilla JS con src="'+esc(src)+'"; no es una
    // imagen real y no debe aparecer en el inventario.
    if (!src || src === '#' || src.startsWith('data:') || src.includes("'+esc(")) continue;
    const alt = attrOf(tag, 'alt');
    const item = found.get(src) || { src, alt, count: 0 };
    item.count += 1;
    if (!item.alt && alt) item.alt = alt;
    found.set(src, item);
  }
  const result = [...found.values()];
  imageCache.set(page.artifact, result);
  return result;
}
function imageOrigin(src) {
  let u;
  try { u = new URL(resolveValues(src), `http://${HOST}:${boundPort || 80}`); } catch { return { key: 'other', label: 'Origen desconocido', host: '' }; }
  if (u.hostname === 'raw.githubusercontent.com') return { key: 'github', label: 'GitHub raw', host: u.hostname };
  if (u.hostname === 'cdn.jsdelivr.net') return { key: 'jsdelivr', label: 'jsDelivr CDN', host: u.hostname };
  if (u.hostname.endsWith('leadconnectorhq.com')) return { key: 'leadconnector', label: 'LeadConnector CDN', host: u.hostname };
  if (u.hostname === HOST || u.hostname === 'localhost') return { key: 'local', label: 'Local / repo', host: u.hostname };
  return { key: 'other', label: u.hostname || 'Otro origen', host: u.hostname };
}
function imageReport() {
  const usage = new Map();
  const pagesWithImages = [];
  let totalTags = 0;
  for (const page of pages) {
    const images = imagesFor(page);
    pagesWithImages.push({ page, images });
    for (const image of images) {
      totalTags += image.count;
      if (!usage.has(image.src)) usage.set(image.src, new Set());
      usage.get(image.src).add(page.route);
    }
  }
  const unique = [...usage.keys()];
  const byOrigin = {};
  for (const src of unique) {
    const source = imageOrigin(src);
    byOrigin[source.key] ||= { label: source.label, count: 0 };
    byOrigin[source.key].count += 1;
  }
  return { pagesWithImages, usage, unique, totalTags, byOrigin };
}

// ── HTML del panel ──────────────────────────────────────────────────────────
function dashboard() {
  const rows = pages.map(evaluate);
  const criteriaNames = Object.keys(rows[0].c);
  const totals = Object.fromEntries(criteriaNames.map((n) => {
    const all = rows.map((r) => r.c[n]);
    return [n, { pass: all.filter((x) => x.s === 'pass').length, fail: all.filter((x) => x.s === 'fail').length, na: all.filter((x) => x.s === 'na').length }];
  }));
  const approved = rows.filter((r) => r.fail === 0).length;
  const pending = rows.length - approved;

  const chip = (v) => `<span class="chip ${v.s}" title="${esc(v.d)}">${v.s === 'pass' ? '✓' : v.s === 'fail' ? '✗' : '–'}</span>`;
  const row = (r) => `<tr>
    <td><a href="${esc(r.page.route)}">${esc(r.page.name.replace(/^Sitio - /, ''))}</a><small>${esc(r.page.route)}</small></td>
    <td class="score ${r.fail ? 'pending' : 'ok'}">${r.pass}/${r.total}</td>
    <td class="chips">${criteriaNames.map((n) => `<span class="crit"><b>${esc(n)}</b>${chip(r.c[n])}</span>`).join('')}</td>
  </tr>`;

  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Live Preview · Ilatek</title>
<style>
  :root{--ink:#11164b;--deep:#0b103d;--blue:#213d8e;--green:#00a34a;--red:#c62828;--line:#dbe2f1;--mist:#f4f7fc}
  *{box-sizing:border-box}body{margin:0;background:var(--mist);color:#1a2140;font:15px/1.5 Inter,Segoe UI,system-ui,sans-serif}
  header{background:linear-gradient(135deg,var(--deep),var(--blue));color:#fff;padding:34px clamp(20px,4vw,54px)}
  header h1{margin:0;font-size:clamp(25px,3vw,36px);letter-spacing:-.03em}
  header p{margin:10px 0 0;max-width:900px;color:rgba(255,255,255,.86)}
  .actions{margin-top:20px;display:flex;gap:10px;flex-wrap:wrap}
  .btn{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:9px 18px;border-radius:10px;background:#fff;color:var(--ink);font-weight:800;text-decoration:none}
  .btn.ghost{background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.35)}
  main{padding:26px clamp(14px,3vw,40px) 60px;max-width:1500px;margin:auto}
  .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:22px}
  .stat{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px}
  .stat b{display:block;font-size:30px;line-height:1;color:var(--ink)}
  .stat span{display:block;margin-top:6px;color:#5b6380;font-size:12.5px;font-weight:700;text-transform:uppercase;letter-spacing:.08em}
  .panel{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px 20px;margin-bottom:18px}
  .panel h2{margin:0 0 12px;font-size:18px;color:var(--ink)}
  .legend{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px 18px;padding:0;margin:0;list-style:none}
  .legend li{display:flex;gap:10px;align-items:baseline;font-size:13.5px;color:#39405e}
  .legend b{color:var(--ink)}
  .legend em{margin-left:auto;white-space:nowrap;font-style:normal;font-weight:700;color:#5b6380}
  table{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line);border-radius:16px;overflow:hidden}
  th,td{padding:11px 12px;text-align:left;border-bottom:1px solid #edf1f8;vertical-align:middle}
  th{background:#eef3ff;color:var(--ink);font-size:12px;text-transform:uppercase;letter-spacing:.07em}
  td a{color:var(--blue);font-weight:800;text-decoration:none}td a:hover{text-decoration:underline}
  td small{display:block;color:#7a819b;font-size:11.5px;margin-top:2px}
  .score{font-weight:800;white-space:nowrap}.score.ok{color:var(--green)}.score.pending{color:var(--red)}
  .chips{display:flex;flex-wrap:wrap;gap:5px}
  .crit{display:inline-flex;align-items:center;gap:4px;padding:3px 6px;border:1px solid var(--line);border-radius:7px;font-size:10.5px;color:#5b6380;background:#fbfcff}
  .crit b{font-weight:700}
  .chip{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;font-size:10px;font-weight:900;color:#fff}
  .chip.pass{background:var(--green)}.chip.fail{background:var(--red)}.chip.na{background:#9aa2b8}
  .note{margin:18px 0 0;color:#5b6380;font-size:13px}
  @media(max-width:900px){.chips{display:none}th:nth-child(3){display:none}td:nth-child(3){display:none}}
</style></head><body>
<header>
  <h1>Live Preview local · Ilatek</h1>
  <p>Las ${rows.length} páginas del lote servidas en su slug real, con los Custom Values resueltos como en GHL. Datos de ejemplo: <b>Juncos, Puerto Rico</b>. Los formularios están desviados: no crean oportunidades reales.</p>
  <div class="actions"><a class="btn" href="/">Abrir el Home</a><a class="btn ghost" href="/servicios">Servicios</a><a class="btn ghost" href="/pintura-residencial">Pintura Residencial</a><a class="btn ghost" href="/__preview/images">Imágenes</a></div>
</header>
<main>
  <div class="stats">
    <div class="stat"><b>${approved}</b><span>Aprobadas</span></div>
    <div class="stat"><b>${pending}</b><span>Pendientes</span></div>
    <div class="stat"><b>${rows.length}</b><span>Páginas del lote</span></div>
    <div class="stat"><b>${criteriaNames.length}</b><span>Criterios</span></div>
  </div>
  <section class="panel">
    <h2>Qué hará que queden aprobadas</h2>
    <ul class="legend">
      ${criteriaNames.map((n) => `<li><b>${esc(n)}</b><em>${totals[n].pass} ✓ · ${totals[n].fail} ✗${totals[n].na ? ` · ${totals[n].na} n/a` : ''}</em></li>`).join('')}
    </ul>
    <p class="note">Custom Values del puente de Axel Castro · Schema y SEO programático con enlaces <code>https://{{custom_values.website_url}}/ruta</code> · FAQ H3 = FAQPage con tokens · solo $50 descontable y servicios desde $250 · clima con datos como el Home · footer canónico con su regla móvil · sin residuo de Conócenos · menú con Pintura Residencial · foto del hero bajo el H1 en móvil · secciones a 100vh en escritorio · imágenes de servicio actualizadas con alt/title localizados y reseñas con autoajuste (cambios globales aplicados al lote).</p>
  </section>
  <table>
    <thead><tr><th>Página</th><th>Aprueba</th><th>Criterios</th></tr></thead>
    <tbody>${rows.map(row).join('')}</tbody>
  </table>
  <p class="note">Cada ✓ se calcula sobre el artefacto que se pegaría en GHL, no sobre el sitio en vivo. Pasa el cursor sobre un chip para ver el detalle.</p>
</main></body></html>`;
}

function imagesDashboard() {
  const report = imageReport();
  const pageEntries = report.pagesWithImages.map(({ page }) => page).sort((a, b) => a.route.localeCompare(b.route));
  const pageName = new Map(pageEntries.map((page) => [page.route, page.name.replace(/^Sitio - /, '')]));
  const meta = new Map();
  for (const { page, images } of report.pagesWithImages) {
    for (const image of images) {
      const item = meta.get(image.src) || { src: image.src, alt: image.alt, occurrences: 0 };
      item.occurrences += image.count;
      if (!item.alt && image.alt) item.alt = image.alt;
      meta.set(image.src, item);
    }
  }
  const imageRows = [...meta.values()].sort((a, b) => a.src.localeCompare(b.src));
  const details = new Map();
  for (const { page, images } of report.pagesWithImages) {
    for (const image of images) {
      const list = details.get(image.src) || [];
      list.push({ route: page.route, name: pageName.get(page.route) || page.route, alt: image.alt || '', count: image.count });
      details.set(image.src, list);
    }
  }
  const copyData = imageRows.map((image) => {
    const source = imageOrigin(image.src);
    return {
      src: image.src,
      resolved: resolveValues(image.src),
      origin: source.label,
      alt: image.alt || '',
      occurrences: image.occurrences,
      pages: (details.get(image.src) || []).slice().sort((a, b) => a.route.localeCompare(b.route)),
    };
  });
  const originCounts = {};
  for (const image of imageRows) {
    const source = imageOrigin(image.src);
    originCounts[source.key] ||= { label: source.label, count: 0 };
    originCounts[source.key].count += 1;
  }
  const origins = Object.entries(originCounts).sort((a, b) => b[1].count - a[1].count);
  const pageOptions = pageEntries.map((page) => `<option value="${esc(page.route)}">${esc(page.name.replace(/^Sitio - /, ''))} · ${esc(page.route)}</option>`).join('');
  const imageCard = (image) => {
    const source = imageOrigin(image.src);
    const resolved = resolveValues(image.src);
    const used = [...(report.usage.get(image.src) || [])];
    const visiblePages = used.slice(0, 5).map((route) => `<a href="${esc(route)}" title="${esc(pageName.get(route) || route)}">${esc(route)}</a>`).join(' · ');
    const allPages = used.map((route) => `<a href="${esc(route)}" title="${esc(pageName.get(route) || route)}">${esc(route)}</a>`).join(' · ');
    const more = used.length > 5 ? `<details class="more-pages"><summary>Ver las ${used.length}</summary><div>${allPages}</div></details>` : '';
    return `<article class="img-card" data-src="${esc(image.src)}" data-pages="|${esc(used.join('|'))}|" data-search="${esc(`${image.src} ${source.label} ${image.alt || ''} ${used.join(' ')}`.toLowerCase())}">
      <label class="pick" title="Seleccionar esta imagen">
        <input class="img-check" type="checkbox" value="${esc(image.src)}" aria-label="Seleccionar ${esc(image.alt || image.src)}">
        <span aria-hidden="true"></span>
      </label>
      <a class="thumb-wrap" href="${esc(resolved)}" target="_blank" rel="noopener" title="Abrir imagen">
        <img src="${esc(resolved)}" alt="${esc(image.alt || 'Imagen sin alt')}" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('.img-card').classList.add('broken')">
        <span class="broken-note">NO CARGA</span>
      </a>
      <div class="img-meta">
        <div class="img-top"><span class="badge ${esc(source.key)}">${esc(source.label)}</span><span class="uses">${image.occurrences} uso${image.occurrences === 1 ? '' : 's'} · ${used.length} página${used.length === 1 ? '' : 's'}</span></div>
        <a class="img-url" href="${esc(resolved)}" target="_blank" rel="noopener">${esc(image.src)}</a>
        <p class="img-alt">${esc(image.alt || 'Sin texto alternativo')}</p>
        <p class="img-pages"><b>Usada en:</b> ${visiblePages || '—'}</p>
        ${more}
      </div>
    </article>`;
  };
  const totalPages = report.pagesWithImages.length;
  const totalUses = report.totalTags;

  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Imágenes por página · Live Preview Ilatek</title>
<style>
  :root{--ink:#11164b;--deep:#0b103d;--blue:#213d8e;--green:#00a34a;--red:#c62828;--line:#dbe2f1;--mist:#f4f7fc}
  *{box-sizing:border-box}body{margin:0;background:var(--mist);color:#1a2140;font:15px/1.5 Inter,Segoe UI,system-ui,sans-serif}
  header{background:linear-gradient(135deg,var(--deep),var(--blue));color:#fff;padding:30px clamp(18px,4vw,54px)}
  header h1{margin:0;font-size:clamp(24px,3vw,34px);letter-spacing:-.03em}header p{margin:9px 0 0;max-width:950px;color:rgba(255,255,255,.86)}
  .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-top:18px}.tab{display:inline-flex;align-items:center;min-height:40px;padding:8px 15px;border-radius:9px;color:#fff;text-decoration:none;font-weight:800;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25)}.tab.active{background:#fff;color:var(--ink)}
  main{padding:24px clamp(14px,3vw,40px) 60px;max-width:1500px;margin:auto}
  .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:18px}.stat{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px}.stat b{display:block;font-size:30px;line-height:1;color:var(--ink)}.stat span{display:block;margin-top:6px;color:#5b6380;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em}
  .panel{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px 20px;margin-bottom:18px}.panel h2{margin:0 0 8px;font-size:18px;color:var(--ink)}.panel p{margin:0;color:#5b6380;font-size:13.5px}.origins{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.origin{display:inline-flex;align-items:center;gap:7px;padding:5px 9px;border:1px solid var(--line);border-radius:999px;background:#fbfcff;font-size:12px;color:#39405e}.origin b{color:var(--ink)}
  .filter{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 16px;margin-bottom:10px}.filter label{color:#39405e;font-size:12.5px;font-weight:800}.filter select,.filter input{min-height:40px;padding:8px 12px;border:1px solid #c8d3e8;border-radius:9px;font:inherit;color:var(--ink);background:#fff}.filter input{flex:1 1 260px}.filter span{color:#5b6380;font-size:12.5px;font-weight:700;margin-left:auto}
  .select-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#fff;border:1px solid var(--line);border-radius:14px;padding:10px 16px;margin-bottom:18px}.select-btn{min-height:38px;padding:7px 13px;border:1px solid #c8d3e8;border-radius:9px;background:#fff;color:var(--ink);font:800 12.5px/1.2 Inter,Segoe UI,system-ui,sans-serif;cursor:pointer}.select-btn:hover:not(:disabled){border-color:var(--blue);background:#f7f9ff}.select-btn.primary{background:var(--blue);border-color:var(--blue);color:#fff}.select-btn.primary:hover:not(:disabled){background:var(--ink);border-color:var(--ink)}.select-btn:disabled{opacity:.45;cursor:not-allowed}.sel-count{margin-left:auto;color:#5b6380;font-size:12.5px;font-weight:800;white-space:nowrap}.copy-status{color:var(--green);font-size:12.5px;font-weight:800;white-space:nowrap}.copy-status.err{color:var(--red)}
  .copy-modal{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:20px;background:rgba(11,16,61,.55)}.copy-modal[hidden]{display:none}.copy-box{width:min(820px,100%);max-height:90vh;overflow:auto;padding:20px;border:1px solid var(--line);border-radius:16px;background:#fff;box-shadow:0 24px 70px rgba(0,0,0,.28)}.copy-box h2{margin:0 0 6px;font-size:20px;color:var(--ink)}.copy-box p{margin:0 0 12px;color:#5b6380;font-size:13.5px}.copy-box textarea{display:block;width:100%;height:48vh;min-height:260px;padding:12px;border:1px solid #c8d3e8;border-radius:10px;background:#fbfcff;color:#1a2140;font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;resize:vertical}.copy-box .select-btn{margin-top:12px}
  .img-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px}.img-card{position:relative;display:flex;gap:11px;padding:10px;border:1px solid #e4eaf5;border-radius:11px;background:#fff;min-width:0}.img-card[hidden]{display:none}.img-card.broken{border-color:var(--red);background:#fff5f5}.img-card.is-selected{border-color:var(--blue);box-shadow:0 0 0 2px rgba(33,61,142,.14)}.pick{position:absolute;top:8px;left:8px;z-index:3;display:grid;place-items:center;width:28px;height:28px;border:1px solid #c8d3e8;border-radius:8px;background:#fff;cursor:pointer;box-shadow:0 2px 8px rgba(12,22,55,.16)}.pick input{width:17px;height:17px;margin:0;accent-color:var(--blue);cursor:pointer}.pick span{position:absolute;inset:0;border-radius:7px;pointer-events:none}.pick input:focus-visible+span{outline:2px solid var(--blue);outline-offset:2px}.thumb-wrap{position:relative;flex:0 0 104px;width:104px;height:78px;border-radius:7px;overflow:hidden;background:#e9eef8}.thumb-wrap img{display:block;width:100%;height:100%;object-fit:cover}.broken-note{display:none;position:absolute;inset:0;place-items:center;background:#fff0f0;color:var(--red);font:800 9px/1.2 Inter,sans-serif;text-align:center;padding:5px}.img-card.broken .thumb-wrap img{visibility:hidden}.img-card.broken .broken-note{display:grid}
  .img-meta{min-width:0;flex:1}.img-top{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.badge{display:inline-flex;align-items:center;padding:2px 6px;border-radius:5px;font-size:10px;font-weight:800;letter-spacing:.02em}.badge.github{background:#e8f5ec;color:#176b38}.badge.jsdelivr{background:#fff0dc;color:#8a4b00}.badge.leadconnector{background:#e9edff;color:#2f3b9b}.badge.local{background:#eef1f5;color:#4d566b}.badge.other{background:#f3e9ff;color:#5d328b}.uses{color:#6a7390;font-size:10.5px}.img-url{display:block;margin-top:5px;color:var(--blue);font:10.5px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace;text-decoration:none;overflow-wrap:anywhere}.img-url:hover{text-decoration:underline}.img-alt{margin:6px 0 0;color:#39405e;font-size:11.5px;line-height:1.35}.img-pages{margin:5px 0 0;color:#7a819b;font-size:10.5px;line-height:1.4}.img-pages a,.more-pages a{color:#4f5d87;text-decoration:none}.img-pages a:hover,.more-pages a:hover{text-decoration:underline}.more-pages{margin-top:4px;color:#4f5d87;font-size:10.5px}.more-pages summary{cursor:pointer;font-weight:800}.more-pages div{margin-top:3px;line-height:1.55}
  .no-results{display:none;background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px;color:#5b6380}.no-results.show{display:block}
  @media(max-width:520px){.filter span{margin-left:0}.img-grid{grid-template-columns:1fr}}
</style></head><body>
<header>
  <h1>Imágenes por página · Live Preview Ilatek</h1>
  <p>Inventario leído directamente del HTML real de los artefactos: cada URL es la que carga la página en el preview. Elige una página para ver solo sus imágenes o revisa todas las URLs por origen.</p>
  <nav class="tabs" aria-label="Secciones del preview"><a class="tab" href="/__preview/">Aprobación</a><a class="tab active" href="/__preview/images">Imágenes</a><a class="tab" href="/">Home</a><a class="tab" href="/servicios">Servicios</a><a class="tab" href="/pintura-residencial">Pintura Residencial</a></nav>
</header>
<main>
  <div class="stats">
    <div class="stat"><b>${imageRows.length}</b><span>Imágenes únicas</span></div>
    <div class="stat"><b>${totalUses}</b><span>Usos en páginas</span></div>
    <div class="stat"><b>${totalPages}</b><span>Páginas del lote</span></div>
    <div class="stat"><b>${origins.length}</b><span>Orígenes</span></div>
  </div>
  <section class="panel">
    <h2>De dónde se toman</h2>
    <p>Cada imagen aparece una sola vez y enumera las páginas que la usan. GitHub raw y jsDelivr apuntan al repositorio <code>aocpdev/Ilatek</code>; LeadConnector es el CDN de GHL. Las miniaturas que no cargan quedan marcadas en rojo.</p>
    <div class="origins">${origins.map(([, value]) => `<span class="origin"><b>${esc(value.label)}</b>${value.count} imagen${value.count === 1 ? '' : 'es'}</span>`).join('')}</div>
  </section>
  <div class="filter">
    <label for="page-filter">Página</label>
    <select id="page-filter"><option value="">Todas las páginas (${totalPages})</option>${pageOptions}</select>
    <input id="img-search" type="search" placeholder="Filtrar por URL, origen o alt…" aria-label="Filtrar imágenes">
    <span id="filter-count">${imageRows.length} imágenes</span>
  </div>
  <div class="select-bar" aria-label="Selección de imágenes">
    <button type="button" class="select-btn" id="select-visible">Seleccionar visibles</button>
    <button type="button" class="select-btn" id="select-all">Seleccionar todas</button>
    <button type="button" class="select-btn" id="clear-selection" disabled>Limpiar</button>
    <button type="button" class="select-btn primary" id="copy-selected" disabled>Copiar info para IA</button>
    <span class="sel-count" id="selected-count">0 seleccionadas</span>
    <span class="copy-status" id="copy-status" role="status" aria-live="polite"></span>
  </div>
  <div id="no-results" class="no-results">No hay imágenes que coincidan con el filtro.</div>
  <div id="image-grid" class="img-grid">${imageRows.map(imageCard).join('')}</div>
</main>
<div class="copy-modal" id="copy-modal" hidden>
  <div class="copy-box" role="dialog" aria-modal="true" aria-labelledby="copy-title">
    <h2 id="copy-title">Copia la información</h2>
    <p id="copy-help">El navegador no permitió copiar automáticamente. Selecciona el texto y usa Ctrl+C (o ⌘+C).</p>
    <textarea id="copy-text" readonly aria-label="Información de las imágenes seleccionadas"></textarea>
    <button type="button" class="select-btn" id="copy-close">Cerrar</button>
  </div>
</div>
<script>window.__ILK_IMAGE_DATA=${JSON.stringify(copyData).replace(/</g, '\\u003c')};</script>
<script>
(function(){
  var pageSelect=document.getElementById('page-filter'), input=document.getElementById('img-search'), count=document.getElementById('filter-count'), empty=document.getElementById('no-results');
  var cards=[].slice.call(document.querySelectorAll('.img-card'));
  var selectedCount=document.getElementById('selected-count'), copyButton=document.getElementById('copy-selected'), clearButton=document.getElementById('clear-selection');
  var status=document.getElementById('copy-status'), modal=document.getElementById('copy-modal');
  var data=window.__ILK_IMAGE_DATA||[], bySrc={};
  data.forEach(function(item){bySrc[item.src]=item});
  function checks(){return [].slice.call(document.querySelectorAll('.img-check'))}
  function allSelectedSources(){return cards.filter(function(card){return card.querySelector('.img-check').checked}).map(function(card){return card.getAttribute('data-src')})}
  function sync(){
    var all=allSelectedSources();
    cards.forEach(function(card){var box=card.querySelector('.img-check');card.classList.toggle('is-selected',!!(box&&box.checked))});
    selectedCount.textContent=all.length+' seleccionada'+(all.length===1?'':'s');
    copyButton.disabled=all.length===0; clearButton.disabled=all.length===0;
    copyButton.textContent=all.length?'Copiar info para IA ('+all.length+')':'Copiar info para IA';
    status.textContent=''; status.classList.remove('err');
  }
  function apply(){
    var page=pageSelect.value, q=(input.value||'').trim().toLowerCase(), shown=0;
    cards.forEach(function(card){
      var pageOk=!page||card.getAttribute('data-pages').indexOf('|'+page+'|')>=0;
      var searchOk=!q||card.getAttribute('data-search').indexOf(q)>=0;
      var ok=pageOk&&searchOk; card.hidden=!ok; if(ok)shown++;
    });
    count.textContent=shown+(shown===1?' imagen':' imágenes');
    empty.classList.toggle('show',shown===0);
    sync();
  }
  function promptFor(src,index){
    var item=bySrc[src];
    if(!item) return (index+1)+'. '+src;
    var lines=[(index+1)+'. '+item.src];
    lines.push('   Origen: '+item.origin);
    lines.push('   Alt: '+(item.alt||'(sin alt)'));
    lines.push('   Usos: '+item.occurrences+' · Páginas: '+item.pages.length);
    if(item.resolved && item.resolved!==item.src) lines.push('   URL resuelta en preview: '+item.resolved);
    lines.push('   Páginas:');
    if(!item.pages.length) lines.push('   - (sin páginas registradas)');
    item.pages.forEach(function(page){
      var suffix=' ('+page.count+' uso'+(page.count===1?'':'s')+(page.alt&&page.alt!==item.alt?'; alt: '+page.alt:'')+')';
      lines.push('   - '+page.route+' — '+page.name+suffix);
    });
    return lines.join(String.fromCharCode(10));
  }
  function buildPrompt(sources){
    return 'INFORMACIÓN DE IMÁGENES SELECCIONADAS ('+sources.length+')'+String.fromCharCode(10,10)+sources.map(promptFor).join(String.fromCharCode(10,10));
  }
  function fallbackCopy(text){
    var area=document.getElementById('copy-text');
    area.value=text; modal.hidden=false; area.focus(); area.select();
    try{return document.execCommand('copy')}catch(e){return false}
  }
  function done(text,ok){
    status.textContent=ok?'✓ Información copiada':'Copia manual: usa Ctrl+C en el cuadro';
    status.classList.toggle('err',!ok);
    if(!ok) fallbackCopy(text);
  }
  copyButton.addEventListener('click',function(){
    var sources=allSelectedSources(); if(!sources.length) return;
    var text=buildPrompt(sources);
    if(navigator.clipboard&&window.isSecureContext){
      navigator.clipboard.writeText(text).then(function(){done(text,true)}).catch(function(){
        var ok=false;try{ok=document.execCommand('copy')}catch(e){}
        done(text,ok);
      });
    }else{
      var ok=false;try{ok=document.execCommand('copy')}catch(e){}
      done(text,ok);
    }
  });
  document.getElementById('copy-close').addEventListener('click',function(){modal.hidden=true});
  document.getElementById('select-visible').addEventListener('click',function(){
    cards.forEach(function(card){if(!card.hidden) card.querySelector('.img-check').checked=true});sync();
  });
  document.getElementById('select-all').addEventListener('click',function(){
    cards.forEach(function(card){card.querySelector('.img-check').checked=true});sync();
  });
  clearButton.addEventListener('click',function(){checks().forEach(function(box){box.checked=false});sync()});
  checks().forEach(function(box){box.addEventListener('change',sync)});
  pageSelect.addEventListener('change',apply); input.addEventListener('input',apply);
  apply();
})();
</script>
</body></html>`;
}

function shell(title, body) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>body{margin:0;font:16px/1.6 Inter,Segoe UI,system-ui,sans-serif;background:#f4f7fc;color:#11164b}main{max-width:760px;margin:10vh auto;padding:32px;background:#fff;border:1px solid #dbe2f1;border-radius:18px}h1{margin:0 0 12px;font-size:30px;letter-spacing:-.03em}p{color:#5b6380}a{color:#213d8e;font-weight:800}</style></head><body><main>${body}</main></body></html>`;
}

// Los artefactos de GHL son fragmentos: GHL los sirve dentro de una página con
// doctype. Sin ese envoltorio el navegador entra en quirks mode y 100vh se
// resuelve contra el alto del documento, no del viewport. Los documentos
// completos (Home, legales) se sirven tal cual.
// El HEAD SEO de GHL vive fuera del fragmento que se pega en el cuerpo. Para
// que el preview se vea como la página publicada, se inyecta el bloque real
// del plan social (título, description, canonical, OG/Twitter). Si la página
// no tiene tarjeta en el plan, se usa su HEAD-TEMPLATE/seo.json local.
function headBlock(text, slug) {
  if (!slug) return '';
  const escaped = String(slug).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`<!-- ▼▼ ${escaped}(?: ·[^\\n]*)? ▼▼ -->`).exec(text);
  if (!m) return '';
  const endMark = `<!-- ▲▲ fin ${slug} ▲▲ -->`;
  const end = text.indexOf(endMark, m.index);
  return text.slice(m.index, end < 0 ? undefined : end + endMark.length);
}

function seoHead(seo) {
  if (!seo) return '';
  const title = seo.metaTagTitle || '';
  const description = seo.metaTagDescription || '';
  const canonical = seo.canonical || '';
  const image = seo.metaTagImage || '';
  const imageAlt = seo.metaTagImageAlt || title;
  const lines = [];
  if (title) lines.push(`<title>${esc(title)}</title>`);
  if (description) lines.push(`<meta name="description" content="${esc(description)}">`);
  if (canonical) lines.push(`<link rel="canonical" href="${esc(canonical)}">`);
  if (title) lines.push(`<meta property="og:title" content="${esc(title)}">`);
  if (description) lines.push(`<meta property="og:description" content="${esc(description)}">`);
  if (canonical) lines.push(`<meta property="og:url" content="${esc(canonical)}">`);
  if (image) {
    lines.push(`<meta property="og:image" content="${esc(image)}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">');
    lines.push(`<meta property="og:image:alt" content="${esc(imageAlt)}">`);
  }
  lines.push('<meta name="twitter:card" content="summary_large_image">');
  if (image) {
    lines.push(`<meta name="twitter:image" content="${esc(image)}">`);
    lines.push(`<meta name="twitter:image:alt" content="${esc(imageAlt)}">`);
  }
  if (title) lines.push(`<meta name="twitter:title" content="${esc(title)}">`);
  if (description) lines.push(`<meta name="twitter:description" content="${esc(description)}">`);
  return lines.join('\n');
}

// Páginas legacy del lote cuyo HEAD no vive en el repo: /servicios-techos se
// publicó desde el panel SEO de GHL. El preview usa este HEAD propio para que
// el canonical sea el de la ruta y no herede el del hub (/home o /techos).
const PAGE_HEADS = {
  '/servicios-techos': {
    metaTagTitle: 'Servicios de Techos en {{custom_values.business__county_name}} | Ilatek Techos',
    metaTagDescription: 'Servicios de techos en {{custom_values.business__county_name}}: reparación, sellado, impermeabilización y mantenimiento. Precios desde $250, agenda con $50 descontables del total y cobertura en 78 municipios.',
    canonical: 'https://{{custom_values.website_url}}/servicios-techos',
    metaTagImage: 'https://cdn.jsdelivr.net/gh/aocpdev/Ilatek@main/assets/social/techos-1200.webp',
    metaTagImageAlt: 'Servicios de Techos en {{custom_values.business__county_name}} — Ilatek Techos',
  },
};

function headFor(page) {
  if (!page) return '';
  if (page.route === '/en/roofing-services') {
    const own = path.join(ROOT, 'categorias/techos/en/roofing-services.HEAD-TEMPLATE.html');
    if (fs.existsSync(own)) return fs.readFileSync(own, 'utf8');
  }
  if (PAGE_HEADS[page.route]) return seoHead(PAGE_HEADS[page.route]);
  const card = SOCIAL_PLAN.cards.find((c) => c.path === page.route);
  if (card && card.head) {
    const headPath = path.join(ROOT, card.head);
    if (fs.existsSync(headPath)) {
      const text = fs.readFileSync(headPath, 'utf8');
      const block = headBlock(text, card.headBlock);
      if (block) return block;
    }
  }
  if (!page.source) return '';
  let dir = path.dirname(path.join(ROOT, page.source));
  for (let i = 0; i < 4; i++) {
    const template = path.join(dir, 'HEAD-TEMPLATE.html');
    if (fs.existsSync(template)) return fs.readFileSync(template, 'utf8');
    const seoPath = path.join(dir, 'seo.json');
    if (fs.existsSync(seoPath)) {
      try { return seoHead(JSON.parse(fs.readFileSync(seoPath, 'utf8'))); } catch { /* sigue subiendo */ }
    }
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return '';
}

// El runtime de enlaces compartido normaliza el Website URL a https:// (correcto
// en producción, donde GHL vive en HTTPS). En este preview HTTP, el href queda
// https://127.0.0.1 y el clic fallaría. Este interceptor es solo del preview:
// conserva el path y navega por el mismo host en HTTP.
function previewRuntime() {
  const secureOrigin = `https://${HOST}:${boundPort}`;
  return `<script>(function(){var secure=${JSON.stringify(secureOrigin)};document.addEventListener('click',function(e){var t=e.target;if(!t||!t.closest)return;var a=t.closest('a[href]');if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target==='_blank')return;var href=a.getAttribute('href')||'';if(href.indexOf(secure)!==0)return;e.preventDefault();location.href='http://'+href.slice(8);},true);})();</script>`;
}

function withPreviewRuntime(html) {
  const runtime = previewRuntime();
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, runtime + '</body>') : html + runtime;
}

// Vista móvil del preview local. Se inyecta solo en las respuestas del servidor
// de preview, nunca en los artefactos que se pegan en GHL. El iframe reproduce
// la ruta actual con un viewport real de 390 × 700 px; la guarda
// window.self !== window.top evita que el iframe vuelva a inyectar el panel.
// Debajo va el recuadro de validaciones de la página: solo el título de cada
// criterio y su semáforo (verde pasa, rojo falla, gris no aplica).
function mobilePreview(validations) {
  const css = `
#ilk-mobile-preview{position:fixed!important;left:18px!important;top:200px!important;transform:none!important;z-index:2147483000!important;width:262px!important;margin:0!important;padding:8px!important;border:1px solid rgba(17,22,75,.14)!important;border-radius:24px!important;background:rgba(255,255,255,.96)!important;box-shadow:0 20px 55px rgba(11,16,61,.30)!important;color:#11164b!important;font-family:Inter,"Segoe UI",system-ui,sans-serif!important;font-size:12px!important;line-height:1.2!important;text-align:left!important;box-sizing:border-box!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
#ilk-mobile-preview *{box-sizing:border-box!important}
#ilk-mobile-preview .ilk-mp-head{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;padding:1px 3px 7px!important;font-size:10px!important;font-weight:800!important;letter-spacing:.08em!important;text-transform:uppercase!important;color:#5b6380!important}
#ilk-mobile-preview .ilk-mp-live{display:inline-flex!important;align-items:center!important;gap:6px!important;color:#11164b!important}
#ilk-mobile-preview .ilk-mp-dot{display:inline-block!important;width:7px!important;height:7px!important;border-radius:50%!important;background:#00a34a!important;box-shadow:0 0 0 3px rgba(0,163,74,.14)!important;animation:ilk-mp-pulse 2s ease-in-out infinite!important}
#ilk-mobile-preview .ilk-mp-size{font-size:9px!important;letter-spacing:.04em!important;color:#7a819b!important;white-space:nowrap!important}
#ilk-mobile-preview .ilk-mp-phone{width:242px!important;padding:6px!important;margin:0 auto!important;border-radius:26px!important;background:#11164b!important;box-shadow:0 8px 18px rgba(11,16,61,.22)!important}
#ilk-mobile-preview .ilk-mp-screen{position:relative!important;width:230px!important;height:413px!important;overflow:hidden!important;border-radius:20px!important;background:#fff!important}
#ilk-mobile-preview iframe{display:block!important;width:390px!important;height:700px!important;margin:0!important;padding:0!important;border:0!important;background:#fff!important;transform:scale(.59)!important;transform-origin:top left!important}
#ilk-mobile-preview .ilk-mp-route{margin:7px 2px 0!important;overflow:hidden!important;color:#5b6380!important;font-size:10px!important;font-weight:700!important;text-overflow:ellipsis!important;white-space:nowrap!important}
#ilk-validation-preview{position:fixed!important;left:18px!important;top:690px!important;z-index:2147483000!important;width:262px!important;max-height:calc(100vh - 698px)!important;overflow:auto!important;margin:0!important;padding:8px 9px!important;border:1px solid rgba(17,22,75,.14)!important;border-radius:18px!important;background:rgba(255,255,255,.96)!important;box-shadow:0 16px 40px rgba(11,16,61,.24)!important;color:#11164b!important;font-family:Inter,"Segoe UI",system-ui,sans-serif!important;font-size:10px!important;line-height:1.2!important;text-align:left!important;box-sizing:border-box!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
#ilk-validation-preview *{box-sizing:border-box!important}
#ilk-validation-preview .ilk-vp-head{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;margin:0!important;padding:0 2px 5px!important;font-size:9px!important;font-weight:800!important;letter-spacing:.09em!important;text-transform:uppercase!important;color:#5b6380!important}
#ilk-validation-preview .ilk-vp-list{display:grid!important;grid-template-columns:1fr 1fr!important;gap:3px 8px!important;margin:0!important;padding:0!important;list-style:none!important}
#ilk-validation-preview .ilk-vp-item{display:flex!important;align-items:center!important;gap:5px!important;min-width:0!important;margin:0!important;padding:0!important;font-size:10px!important;font-weight:700!important;color:#1a2140!important;line-height:1.25!important}
#ilk-validation-preview .ilk-vp-dot{flex:0 0 auto!important;display:inline-block!important;width:7px!important;height:7px!important;border-radius:50%!important;background:#9aa2b8!important}
#ilk-validation-preview .ilk-vp-item.pass .ilk-vp-dot{background:#00a34a!important;box-shadow:0 0 0 2px rgba(0,163,74,.16)!important}
#ilk-validation-preview .ilk-vp-item.fail{color:#a01f1f!important}
#ilk-validation-preview .ilk-vp-item.fail .ilk-vp-dot{background:#c62828!important;box-shadow:0 0 0 2px rgba(198,40,40,.16)!important}
#ilk-validation-preview .ilk-vp-item.na .ilk-vp-name{color:#7a819b!important}
#ilk-validation-preview .ilk-vp-name{overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}
@keyframes ilk-mp-pulse{0%,100%{opacity:1}50%{opacity:.45}}
@media (max-height:780px){#ilk-mobile-preview{top:168px!important;width:233px!important}#ilk-mobile-preview .ilk-mp-phone{width:211px!important}#ilk-mobile-preview .ilk-mp-screen{width:199px!important;height:357px!important}#ilk-mobile-preview iframe{transform:scale(.51)!important}#ilk-validation-preview{top:602px!important;width:233px!important;max-height:calc(100vh - 610px)!important;padding:7px 8px!important;border-radius:16px!important}#ilk-validation-preview .ilk-vp-list{gap:2px 6px!important}#ilk-validation-preview .ilk-vp-item{font-size:9px!important;gap:4px!important}}
@media (max-width:1199px),(max-height:680px){#ilk-mobile-preview,#ilk-validation-preview{display:none!important}}
@media (prefers-reduced-motion:reduce){#ilk-mobile-preview .ilk-mp-dot{animation:none!important}}
@media print{#ilk-mobile-preview,#ilk-validation-preview{display:none!important}}
`;
  const payload = JSON.stringify(validations || null).replace(/</g, '\\u003c');
  const js = `
(function(){
  try { if (window.self !== window.top) return; } catch (e) { return; }
  if (document.getElementById('ilk-mobile-preview') || !document.body) return;
  var checks = ${payload};
  var path = location.pathname || '/';
  var route = path + (location.search || '');
  var label = path === '/' ? 'Home' : path;
  var host = document.createElement('aside');
  host.id = 'ilk-mobile-preview';
  host.setAttribute('aria-label', 'Vista móvil de la página actual');
  host.setAttribute('data-route', label);
  host.innerHTML = '<div class="ilk-mp-head"><span class="ilk-mp-live"><i class="ilk-mp-dot"></i>Vista móvil</span><span class="ilk-mp-size">390 px</span></div><div class="ilk-mp-phone"><div class="ilk-mp-screen"><iframe title="Vista móvil"></iframe></div></div><div class="ilk-mp-route"></div>';
  var frame = host.querySelector('iframe');
  frame.src = route;
  frame.title = 'Vista móvil de ' + label;
  host.querySelector('.ilk-mp-route').textContent = label;
  document.body.appendChild(host);
  if (!checks || !checks.length) return;
  var box = document.createElement('aside');
  box.id = 'ilk-validation-preview';
  box.setAttribute('aria-label', 'Validaciones de la página actual');
  box.innerHTML = '<div class="ilk-vp-head"><span>Validaciones</span></div><ul class="ilk-vp-list"></ul>';
  var list = box.querySelector('.ilk-vp-list');
  checks.forEach(function (c) {
    var item = document.createElement('li');
    item.className = 'ilk-vp-item ' + (c.s === 'pass' ? 'pass' : c.s === 'fail' ? 'fail' : 'na');
    var dot = document.createElement('i');
    dot.className = 'ilk-vp-dot';
    var name = document.createElement('span');
    name.className = 'ilk-vp-name';
    name.textContent = c.t;
    item.appendChild(dot);
    item.appendChild(name);
    list.appendChild(item);
  });
  document.body.appendChild(box);
})();
`;
  return `<style>${css}</style><script>${js}</script>`;
}

function withMobilePreview(html, validations) {
  const panel = mobilePreview(validations);
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, panel + '</body>') : html + panel;
}

function isFullDocument(html) {
  // Un fragmento puede contener la cadena <html> dentro de un comentario o un
  // script (las legales documentan su propio <head>). Solo es documento
  // completo si el marcado real empieza con doctype o <html>.
  const lead = html.trimStart().replace(/^(?:<!--[\s\S]*?-->\s*)+/, '');
  return /^<!doctype\s+html/i.test(lead) || /^<html\b/i.test(lead);
}

function seoLinksFor(route) {
  const pair = route && PAIRS.get(route);
  if (!pair) return '';
  const origin = `http://${HOST}:${boundPort}`;
  const u = (p) => origin + (p === '/' ? '/' : p);
  return `<link rel="canonical" href="${u(route)}">\n<link rel="alternate" hreflang="es-PR" href="${u(pair.es)}">\n<link rel="alternate" hreflang="en-US" href="${u(pair.en)}">\n<link rel="alternate" hreflang="x-default" href="${u(pair.es)}">`;
}

function previewDocument(html, label, head = '', lang = 'es', route = '') {
  // La fuente puede llevar el bloque SEO al inicio del fragmento (para los
  // verificadores); el runtime lo reemplaza por el HEAD autoritativo de la ruta.
  html = html
    .replace(/<link\b[^>]*\brel=["']canonical["'][^>]*>\s*/gi, '')
    .replace(/<link\b[^>]*\brel=["']alternate["'][^>]*\bhreflang=["'][^"']+["'][^>]*>\s*/gi, '');
  if (isFullDocument(html)) {
    let out = withPreviewRuntime(html);
    const headRe = /<head\b([^>]*)>([\s\S]*?)<\/head>/i;
    const hm = headRe.exec(out);
    // Los scripts del HEAD contienen literales como "<title>"; no son títulos.
    const headBody = (hm ? hm[2] : '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<script\b[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[\s\S]*?<\/style>/gi, '');
    const titleM = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(headBody);
    // Un documento completo puede traer su propio <head> sin canonical/hreflang
    // (o con una copia vieja). La ruta y el par ES/EN del repo son la fuente.
    const seoLinks = seoLinksFor(route) || [...(head.matchAll(/<link\b[^>]*\brel=["'](?:canonical|alternate)["'][^>]*>/gi) || [])]
      .map((m) => m[0]).join('\n');
    if (hm && titleM && titleM[1].trim()) {
      let newHead = hm[2]
        .replace(/<link\b[^>]*\brel=["']canonical["'][^>]*>\s*/gi, '')
        .replace(/<link\b[^>]*\brel=["']alternate["'][^>]*\bhreflang=["'][^"']+["'][^>]*>\s*/gi, '');
      if (seoLinks) newHead = newHead.trimEnd() + '\n' + seoLinks + '\n';
      return out.slice(0, hm.index) + `<head${hm[1]}>${newHead}</head>` + out.slice(hm.index + hm[0].length);
    }
    // Documento completo sin <title> (las legales lo toman del panel SEO de GHL).
    // El preview usa el og:title de su HEAD-TEMPLATE para que se vea publicado.
    const cleanHead = head.replace(/<!--[\s\S]*?-->/g, '');
    const og = /<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i.exec(cleanHead)
      || /<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i.exec(headBody);
    const title = og ? og[1] : esc(String(label || 'Ilatek').replace(/^Sitio - /, '').trim() + ' · Ilatek');
    const extra = cleanHead.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, '').trim();
    if (hm) {
      let newHead = hm[2];
      newHead = titleM
        ? newHead.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, `<title>${title}</title>`)
        : `<title>${title}</title>${newHead}`;
      if (extra) newHead += `\n${extra}`;
      if (seoLinks) newHead += `\n${seoLinks}`;
      out = out.slice(0, hm.index) + `<head${hm[1]}>${newHead}</head>` + out.slice(hm.index + hm[0].length);
    } else {
      out = out.replace(/<html\b([^>]*)>/i, `<html$1><head><title>${title}</title>${extra}</head>`);
    }
    return out;
  }
  // El HEAD-TEMPLATE de las páginas legales menciona <title> dentro de un
  // comentario. Hay que ignorar comentarios para no suprimir el título real.
  const cleanHead = head
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<link\b[^>]*\brel=["']canonical["'][^>]*>\s*/gi, '')
    .replace(/<link\b[^>]*\brel=["']alternate["'][^>]*\bhreflang=["'][^"']+["'][^>]*>\s*/gi, '');
  const seoLinks = seoLinksFor(route);
  const ogTitle = /<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i.exec(cleanHead);
  const title = ogTitle ? ogTitle[1] : esc(String(label || 'Ilatek').replace(/^Sitio - /, '').trim() + ' · Ilatek');
  const titleTag = /<title\b[^>]*>[\s\S]*?<\/title>/i.test(cleanHead) ? '' : `<title>${title}</title>`;
  return `<!doctype html><html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${titleTag}${cleanHead}${seoLinks}<style>html,body{margin:0;padding:0}</style></head><body>${html}${previewRuntime()}</body></html>`;
}

// ── Servidor ────────────────────────────────────────────────────────────────
const server = http.createServer((req, res) => {
  const u = new URL(req.url, `http://${HOST}:${boundPort || 80}`);
  const pathname = u.pathname.replace(/\/+$/, '') || '/';

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' });
    return res.end('Método no permitido');
  }

  const redirectTarget = PERMANENT_REDIRECTS.get(pathname);
  if (redirectTarget) {
    const location = redirectTarget + (u.search || '');
    res.writeHead(308, { location, 'cache-control': 'public, max-age=3600' });
    return res.end(req.method === 'HEAD' ? undefined : `Redirigido a ${location}`);
  }

  if (pathname === '/__preview' || pathname === '/__preview/') {
    const html = dashboard();
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(req.method === 'HEAD' ? undefined : html);
  }

  if (pathname === '/__preview/images' || pathname === '/__preview/imagenes') {
    const html = imagesDashboard();
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(req.method === 'HEAD' ? undefined : html);
  }

  if (pathname.startsWith('/__preview/webhook')) {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ ok: true, preview: true, note: 'Formulario desviado: no se envió a GHL.' }));
  }

  if (pathname === '/favicon.ico') {
    res.writeHead(204);
    return res.end();
  }

  if (pathname.startsWith('/__preview/local/assets/')) {
    const rel = decodeURIComponent(pathname.slice('/__preview/local/'.length));
    const file = path.resolve(ROOT, rel);
    const allowed = path.join(ROOT, 'assets') + path.sep;
    if (!file.startsWith(allowed) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end('Asset local no encontrado');
    }
    const ext = path.extname(file).toLowerCase();
    const type = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' }[ext] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': type, 'cache-control': 'public, max-age=3600' });
    return res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(file));
  }

  const page = routes.get(pathname);
  const extraPage = extras.get(pathname);
  if (page || extraPage) {
    const file = page ? page.artifact : extraPage.file;
    const raw = fs.readFileSync(file, 'utf8');
    // Los criterios se miden sobre el artefacto original (con sus tokens
    // {{custom_values.*}}), no sobre el HTML ya resuelto para el preview.
    const validations = page
      ? Object.entries(criteriaFor(page, raw)).map(([t, v]) => ({ t, s: v.s }))
      : null;
    const html = withMobilePreview(previewDocument(resolveValues(raw), page ? page.name : pathname, page ? resolveValues(headFor(page)) : '', page ? page.lang : 'es', page ? page.route : pathname), validations);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(req.method === 'HEAD' ? undefined : html);
  }

  if (placeholders.has(pathname)) {
    const html = shell(placeholders.get(pathname), `<h1>${esc(placeholders.get(pathname))}</h1><p>Esta ruta está enlazada desde el sitio pero todavía no tiene artefacto en el lote. En el preview se muestra este aviso para que la navegación no se rompa.</p><p><a href="/__preview/">← Volver al panel</a> · <a href="/">Home</a></p>`);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(html);
  }

  const html = shell('Página no encontrada', `<h1>Esta ruta no está en el lote</h1><p><code>${esc(pathname)}</code> no forma parte de las ${pages.length} páginas del preview. No es un fallo del artefacto.</p><p><a href="/__preview/">← Volver al panel</a> · <a href="/">Home</a></p>`);
  res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
  res.end(req.method === 'HEAD' ? undefined : html);
});

server.listen(PORT, HOST, () => {
  const port = server.address().port;
  boundPort = port;
  VALUES.website_url = `${HOST}:${port}`;
  console.log(`ILATEK_PREVIEW_URL=http://${HOST}:${port}/__preview/`);
  console.log(`ILATEK_PREVIEW_HOME=http://${HOST}:${port}/`);
  console.log(`páginas=${pages.length} extras=${extras.size} puerto=${port}`);
});
