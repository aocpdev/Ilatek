// Ilatek · generador del piloto inglés.
//
// Toma la página española ACTUAL (no la copia histórica), aplica la memoria de
// traducción y el overlay de copy, traduce el FAQ visible y su FAQPage, cambia
// slugs/enlaces y compone el menú/pie canónicos. Después escribe el artefacto
// del lote EN y su HEAD-TEMPLATE. El HTML histórico solo se usa como memoria:
// nunca se publica tal cual.
//
//   node tools/build-english-pages.mjs
//
// Requiere Chrome/Edge instalado y playwright-core (ya está en el proyecto).
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { ROOT } from './site-paths.mjs';
import { composeShell, shellPath } from './page-shell.mjs';
import { LANG_PAGES } from './lang-map.mjs';

const readJson = (file, fallback) => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')); } catch { return fallback; }
};
const PAGE_META = readJson('src/i18n/en-pages.json', {});
const PILOT_MEMORY_KEY = { home: 'home', 'reparacion-de-techos': 'roof', 'limpieza-residencial': 'clean' };
const ONLY = process.env.ONLY ? process.env.ONLY.split(',').map((s) => s.trim()).filter(Boolean) : null;
const PAGES = Object.values(PAGE_META)
  .filter((p) => !ONLY || ONLY.includes(p.key))
  .map((p) => ({ ...p, memKey: PILOT_MEMORY_KEY[p.key] || p.key }));
if (!PAGES.length) throw new Error('No hay páginas en src/i18n/en-pages.json');

const MEMORY = readJson('src/i18n/en-memory.json', {});
const OVERRIDES = readJson('src/i18n/en-overrides.json', {});
const FAQ = readJson('src/i18n/en-faq.json', {});
const FAQ_AUTO = readJson('src/i18n/en-faq-auto.json', {});
const SCHEMA = readJson('src/i18n/en-schema.json', {});
const AUTO = readJson('src/i18n/en-auto.json', { pages: {}, global: {} });
const FIXES = readJson('src/i18n/en-fixes.json', { pages: {}, schema: {} });

// El mapa que usa el runtime del menú para cada enlace interno.
const EN_PATHS = { '/': '/en/home', '/home': '/en/home' };
for (const p of LANG_PAGES) EN_PATHS[p.es] = p.en;
EN_PATHS['/politica-de-privacidad'] = '/en/privacy-policy';
EN_PATHS['/terminos-y-condiciones'] = '/en/terms-and-conditions';

const normalize = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const decode = (s) => String(s || '')
  .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
  .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>');
const textOf = (html) => normalize(decode(String(html || '').replace(/<[^>]+>/g, ' ')));

function parseDictionary(source) {
  const out = {};
  // El Home publica el diccionario como objeto JS (claves sin comillas y
  // comillas simples), no como JSON. Se evalúa el literal del propio repo para
  // recoger también procP1, finNote, airTitle, etc., no solo el bloque `add`.
  for (const m of source.matchAll(/window\.ILATEK_I18N\s*=\s*(\{[\s\S]*?\});/g)) {
    try { Object.assign(out, Function('return (' + m[1] + ')')()); } catch { /* bloque no evaluable */ }
  }
  const add = source.match(/var\s+add\s*=\s*(\{[\s\S]*?\})\s*;/);
  if (add) { try { Object.assign(out, JSON.parse(add[1])); } catch { /* sin bloque add */ } }
  return out;
}

// Traduce una URL interna conservando host, query y hash.
function mapUrl(value, enPaths) {
  const u = String(value || '');
  if (!u || u.startsWith('#') || /^(?:mailto|tel|javascript):/i.test(u)) return u;
  const host = u.match(/^(https?:\/\/)((?:\{\{custom_values\.website_url\}\}|(?:www\.)?ilatekpr\.com))([^?#]*)([?#].*)?$/i);
  if (host) {
    const p = host[3] || '/';
    return host[1] + host[2] + (enPaths[p] || p) + (host[4] || '');
  }
  if (u.startsWith('/')) {
    const m = u.match(/^([^?#]*)([?#].*)?$/);
    return (enPaths[m[1]] || m[1]) + (m[2] || '');
  }
  return u;
}

async function translateInBrowser(page, payload) {
  await page.evaluate(({ tm, overlay, fixes, faq, faqAuto, dict, enPaths, autoGlobal }) => {
    const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const decode = (s) => String(s || '')
      .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>');
    const untranslated = [];
    const seen = new Set();
    const ATTR_TR = {
      'Cobertura de limpieza de Ilatek en Puerto Rico': 'Ilatek cleaning coverage in Puerto Rico',
      'Buscar un municipio de Puerto Rico': 'Search a Puerto Rico municipality',
      'Busca tu pueblo': 'Search your town',
      'Limpiar búsqueda': 'Clear search',
      'Municipios de Puerto Rico con servicio de Ilatek': 'Puerto Rico municipalities served by Ilatek',
      'Unidad de temperatura': 'Temperature unit',
      'Pronóstico por día': 'Daily forecast',
      'Reparación y Sellado de Techos': 'Roof Repair and Sealing',
      'reparación y sellado de techos': 'roof repair and sealing',
    };
    const tr = (s) => (Object.prototype.hasOwnProperty.call(fixes, s) ? fixes[s]
      : (Object.prototype.hasOwnProperty.call(overlay, s) ? overlay[s]
      : (Object.prototype.hasOwnProperty.call(tm, s) ? tm[s]
        : (Object.prototype.hasOwnProperty.call(autoGlobal, s) ? autoGlobal[s]
          : (Object.prototype.hasOwnProperty.call(ATTR_TR, s) ? ATTR_TR[s] : null)))));
    const spanish = (s) => /[\u00c0-\u00ff]|\b(?:de|del|la|el|los|las|para|con|sin|desde|hasta|tu|su|servicio|servicios|techos|techo|limpieza|más|años|garantía|depósito|agendar|cotización|municipios|puertorriqueñ[oa]|casa|casas|agua|tiempo|nuestro|nuestra)\b/i.test(s);
    const record = (s, kind, ctx) => {
      if (!s || !spanish(s)) return;
      const k = kind + '|' + s;
      if (seen.has(k)) return;
      seen.add(k);
      untranslated.push({ s: s.slice(0, 320), kind, ctx: String(ctx || '').slice(0, 140) });
    };
    const put = (el, value, attr) => {
      if (attr) { if (el.getAttribute(attr) !== value) el.setAttribute(attr, value); return; }
      const leaves = [...el.childNodes].filter((n) => n.nodeType === 3 && norm(n.nodeValue));
      if (leaves.length === 1) { leaves[0].nodeValue = value; return; }
      if (!el.children.length) el.textContent = value;
    };

    // 1. El diccionario existente (Home) manda para los data-en-key.
    document.querySelectorAll('[data-en-key]').forEach((el) => {
      const item = dict[el.getAttribute('data-en-key')];
      if (item && item.en) el.innerHTML = item.en;
    });

    // 2. Los data-en ya escritos por el equipo, incluidos los de FAQ.
    document.querySelectorAll('[data-en]').forEach((el) => {
      const value = el.getAttribute('data-en');
      if (value == null) return;
      const attr = el.getAttribute('data-attr');
      put(el, value, attr);
      if (el.hasAttribute('data-en-alt')) el.setAttribute('alt', el.getAttribute('data-en-alt'));
      if (el.hasAttribute('data-en-title')) el.setAttribute('title', el.getAttribute('data-en-title'));
    });

    // 3. El FAQ actual de techos/limpieza y las tres preguntas del Home que no
    //    tenían data-en. Se aplica al H3 y a su respuesta visible.
    document.querySelectorAll('details').forEach((d) => {
      const h = d.querySelector('summary h3, h3');
      if (!h) return;
      const item = faq[norm(h.textContent)];
      if (!item) return;
      h.innerHTML = item.q;
      const p = d.querySelector('p');
      if (p) p.innerHTML = item.a;
      else {
        const next = document.createElement('p');
        next.innerHTML = item.a;
        d.appendChild(next);
      }
    });
    // Si no existe overlay manual (las 52 restantes), usa el FAQ histórico
    // emparejado por posición: pregunta y respuesta completas, con sus H3.
    if (!Object.keys(faq).length && Array.isArray(faqAuto) && faqAuto.length) {
      document.querySelectorAll('details').forEach((d, index) => {
        const item = faqAuto[index];
        if (!item) return;
        const h = d.querySelector('summary h3, h3');
        if (h) h.innerHTML = item.q;
        const p = d.querySelector('p');
        if (p) p.innerHTML = item.a;
      });
    }

    // 4. Nodos de texto restantes: memoria histórica + overlay actual.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) {
      const p = n.parentElement;
      if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|SVG)$/i.test(p.tagName)) continue;
      if (p.closest('[data-en-key]')) continue;
      const raw = n.nodeValue;
      const key = norm(raw);
      if (!key) continue;
      const value = tr(key);
      if (value != null) {
        const lead = (raw.match(/^\s*/) || [''])[0];
        const trail = (raw.match(/\s*$/) || [''])[0];
        n.nodeValue = lead + value + trail;
      } else {
        record(key, 'text', p.tagName + (p.className ? '.' + String(p.className).split(/\s+/)[0] : ''));
      }
    }

    // 5. Atributos visibles y de SEO local.
    document.querySelectorAll('*').forEach((el) => {
      for (const name of ['alt', 'title', 'aria-label', 'placeholder']) {
        const value = el.getAttribute(name);
        if (!value) continue;
        const key = norm(value);
        const translated = tr(key);
        if (translated != null) {
          el.setAttribute(name, translated);
          // El runtime localiza los alt desde data-ilatek-local-alt; si no queda
          // registrada la versión inglesa, volvería a escribir la española en /en.
          if (name === 'alt') el.setAttribute('data-en-alt', translated);
        } else record(key, name, el.tagName + (el.className ? '.' + String(el.className).split(/\s+/)[0] : ''));
      }
      for (const a of [...el.attributes]) {
        if (!/^data-clima-/.test(a.name)) continue;
        if (['data-clima-base', 'data-clima-webhook', 'data-clima-county', 'data-clima-family', 'data-clima-dest'].includes(a.name)) continue;
        const key = norm(a.value);
        const translated = tr(key);
        if (translated != null) el.setAttribute(a.name, translated);
        else record(key, a.name, el.tagName);
      }
    });

    // 6. Enlaces internos: misma regla que el runtime del menú.
    document.querySelectorAll('a[href]').forEach((a) => {
      const href = a.getAttribute('href');
      const mapped = (() => {
        const u = String(href || '');
        if (!u || u.startsWith('#') || /^(?:mailto|tel|javascript):/i.test(u)) return u;
        const absolute = u.match(/^(https?:\/\/)((?:\{\{custom_values\.website_url\}\}|(?:www\.)?ilatekpr\.com))([^?#]*)([?#].*)?$/i);
        if (absolute) return absolute[1] + absolute[2] + (enPaths[absolute[3]] || absolute[3]) + (absolute[4] || '');
        if (u.startsWith('/')) {
          const m = u.match(/^([^?#]*)([?#].*)?$/);
          return (enPaths[m[1]] || m[1]) + (m[2] || '');
        }
        return u;
      })();
      if (mapped !== href) a.setAttribute('href', mapped);
    });
    ['link[rel="canonical"]', 'meta[property="og:url"]'].forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        const attr = el.hasAttribute('href') ? 'href' : 'content';
        const value = el.getAttribute(attr);
        if (value) el.setAttribute(attr, mapLike(value));
      });
    });
    function mapLike(value) {
      const u = String(value || '');
      const absolute = u.match(/^(https?:\/\/)((?:\{\{custom_values\.website_url\}\}|(?:www\.)?ilatekpr\.com))([^?#]*)([?#].*)?$/i);
      if (absolute) return absolute[1] + absolute[2] + (enPaths[absolute[3]] || absolute[3]) + (absolute[4] || '');
      return u;
    }

    document.documentElement.lang = 'en';
    window.__UNTRANSLATED = untranslated;
  }, payload);
}

function faqFromHtml(html) {
  const items = [];
  const re = /<details\b[^>]*>([\s\S]*?)<\/details>/gi;
  let m;
  while ((m = re.exec(html))) {
    const inner = m[1];
    const h = inner.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i);
    const p = inner.match(/<\/summary>([\s\S]*)$/i);
    if (!h) continue;
    const name = textOf(h[1]);
    const answer = textOf((p && p[1]) || '');
    if (name && answer) items.push({ name, answer });
  }
  return items;
}

// Segunda pasada sobre el HTML ya compuesto: deja el menú y el pie canónicos en
// inglés ESTÁTICO (no solo al ejecutar JS), para que el alt, el aria-label y los
// hrefs que ve un crawler también sean ingleses. No toca data-es ni los scripts.
async function finalizeShell(html, enPaths, page) {
  const scripts = [];
  const prepared = html.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, (all, attrs) => {
    if (/application\/ld\+json/i.test(attrs)) return all;
    const i = scripts.push(all) - 1;
    return `<!--ILATEK_FINAL_SCRIPT_${i}-->`;
  });
  const p = await context.newPage();
  await p.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body>${prepared}</body></html>`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  await p.evaluate(({ enPaths, page }) => {
    const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const put = (el, value, attr) => {
      if (attr) { el.setAttribute(attr, value); return; }
      const leaves = [...el.childNodes].filter((n) => n.nodeType === 3 && norm(n.nodeValue));
      if (leaves.length === 1) leaves[0].nodeValue = value;
      else if (!el.children.length) el.textContent = value;
    };
    document.documentElement.lang = 'en';
    document.querySelectorAll('[data-es][data-en]').forEach((el) => {
      const value = el.getAttribute('data-en');
      if (value == null) return;
      put(el, value, el.getAttribute('data-attr'));
    });
    const encodeTemplate = (value) => encodeURIComponent(String(value || '')).replace(/'/g, '%27');
    document.querySelectorAll('img[alt]').forEach((el) => {
      const value = el.getAttribute('data-en-alt') || el.getAttribute('alt');
      if (value && value.trim()) el.setAttribute('data-ilatek-local-alt', encodeTemplate(value));
    });
    document.querySelectorAll('[data-en-alt]').forEach((el) => el.setAttribute('alt', el.getAttribute('data-en-alt')));
    document.querySelectorAll('[data-en-title]').forEach((el) => el.setAttribute('title', el.getAttribute('data-en-title')));
    document.querySelectorAll('img[title]').forEach((el) => {
      const value = el.getAttribute('data-en-title') || el.getAttribute('title');
      if (value && value.trim()) el.setAttribute('data-ilatek-local-title', encodeTemplate(value));
    });
    const map = (u) => {
      const value = String(u || '');
      if (!value || value.startsWith('#') || /^(?:mailto|tel|javascript):/i.test(value)) return value;
      const absolute = value.match(/^(https?:\/\/)((?:\{\{custom_values\.website_url\}\}|(?:www\.)?ilatekpr\.com))([^?#]*)([?#].*)?$/i);
      if (absolute) return absolute[1] + absolute[2] + (enPaths[absolute[3]] || absolute[3]) + (absolute[4] || '');
      if (value.startsWith('/')) {
        const m = value.match(/^([^?#]*)([?#].*)?$/);
        return (enPaths[m[1]] || m[1]) + (m[2] || '');
      }
      return value;
    };
    document.querySelectorAll('a[href]:not([data-ilatek-lang-link])').forEach((a) => a.setAttribute('href', map(a.getAttribute('href'))));
    // El clima usa el nombre del servicio también en el payload y en las
    // etiquetas de sección; el valor inglés debe viajar con el formulario.
    const h1 = norm((document.querySelector('h1') || {}).textContent || '');
    document.querySelectorAll('section[aria-label]').forEach((s) => {
      const label = s.getAttribute('aria-label') || '';
      if (/^Ilatek\s+/i.test(label) && /\{\{custom_values\.business__county_name\}\}/.test(label) && h1) {
        s.setAttribute('aria-label', 'Ilatek ' + h1);
      }
    });
    document.querySelectorAll('[data-clima-dest]').forEach((el) => el.setAttribute('data-clima-dest', map(el.getAttribute('data-clima-dest'))));
    document.querySelectorAll('[data-ilatek-lang-link]').forEach((a) => {
      const isEn = a.getAttribute('data-ilatek-lang-link') === 'en';
      a.setAttribute('href', `https://{{custom_values.website_url}}${isEn ? page.enPath : page.esPath}`);
      if (isEn) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
      const span = a.querySelector('span');
      if (span) span.setAttribute('aria-pressed', isEn ? 'true' : 'false');
    });
  }, { enPaths, page });
  let out = await p.evaluate(() => document.body.innerHTML);
  await p.close();
  out = out.replace(/<!--ILATEK_FINAL_SCRIPT_(\d+)-->/g, (_, i) => scripts[Number(i)] || '');
  return out;
}

function schemaReplace(body, page, translations, autoGlobal, schemaFixes = {}) {
  const map = SCHEMA[page.memKey] || {};
  const faqs = faqFromHtml(body);
  const replaceStrings = (value, key) => {
    if (Array.isArray(value)) return value.map((v) => replaceStrings(v, key));
    if (value && typeof value === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(value)) out[k] = replaceStrings(v, k);
      return out;
    }
    if (typeof value !== 'string') return value;
    if (key === 'inLanguage') return 'en-US';
    if (key === 'availableLanguage') return ['en', 'es'];
    let s = Object.prototype.hasOwnProperty.call(schemaFixes, value) ? schemaFixes[value]
      : (Object.prototype.hasOwnProperty.call(map, value) ? map[value]
        : (Object.prototype.hasOwnProperty.call(translations, value) ? translations[value]
          : (Object.prototype.hasOwnProperty.call(autoGlobal, value) ? autoGlobal[value] : value)));
    s = s.replace(/https?:\/\/(\{\{custom_values\.website_url\}\}|(?:www\.)?ilatekpr\.com)(\/[^"'\s,]*)?/g, (all, host, p) => {
      const path = p || '/';
      // @id lleva #service/#faq: el hash no forma parte del slug.
      const bits = path.split(/(?=[#?])/);
      const clean = (bits[0] || '/').replace(/\/+$/, '') || '/';
      return all.slice(0, all.indexOf(host)) + host + (EN_PATHS[clean] || bits[0] || '/') + (bits[1] || '');
    });
    return s;
  };
  const faqPath = page.enPath;
  const scriptRe = /<script\b([^>]*type=["']application\/ld\+json["'][^>]*)>([\s\S]*?)<\/script>/gi;
  return body.replace(scriptRe, (all, attrs, code) => {
    let data;
    try { data = JSON.parse(code); } catch { return all; }
    const visit = (node) => {
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          if (node[i] && typeof node[i] === 'object') visit(node[i]);
          else node[i] = replaceStrings(node[i], '');
        }
        return;
      }
      if (!node || typeof node !== 'object') return;
      if (node['@type'] === 'FAQPage') {
        node.inLanguage = 'en-US';
        if (node['@id']) node['@id'] = replaceStrings(node['@id'], '@id');
        else node['@id'] = 'https://{{custom_values.website_url}}' + faqPath + '#faq';
        if (!node.url) node.url = 'https://{{custom_values.website_url}}' + faqPath;
        if (faqs.length) {
          node.mainEntity = faqs.map((f) => ({
            '@type': 'Question',
            name: f.name,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          }));
        }
        return;
      }
      for (const [k, v] of Object.entries(node)) {
        if (v && typeof v === 'object') visit(v);
        else node[k] = replaceStrings(v, k);
      }
      // El pan de la reparación debe subir a /en/roofing, no repetir el Home.
      if (node['@type'] === 'BreadcrumbList' && Array.isArray(node.itemListElement)) {
        for (const item of node.itemListElement) {
          if (item && item.position === 2 && item.name === 'Roofing' && /\/en\/home$/.test(item.item || '')) {
            item.item = 'https://{{custom_values.website_url}}/en/roofing';
          }
        }
      }
      // El WebSite sigue siendo la raíz del sitio, no la portada inglesa.
      if (node['@type'] === 'WebSite') {
        if (node.url) node.url = 'https://ilatekpr.com/';
        if (node['@id']) node['@id'] = 'https://ilatekpr.com/#website';
      }
    };
    visit(data);
    return '<script' + attrs + '>' + JSON.stringify(data) + '</script>';
  });
}

function headTemplate(page) {
  const url = `https://{{custom_values.website_url}}${page.enPath}`;
  const esUrl = `https://{{custom_values.website_url}}${page.esPath}`;
  return `<!-- Referencia del HEAD inglés. Usar solo una configuración SEO por página en GHL. -->
<title>${page.title}</title>
<meta name="description" content="${page.description}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="es-PR" href="${esUrl}">
<link rel="alternate" hreflang="en-US" href="${url}">
<link rel="alternate" hreflang="x-default" href="${esUrl}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:locale" content="en_US">
<meta property="og:locale:alternate" content="es_PR">
<meta property="og:site_name" content="Ilatek Property Solution">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${page.image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${page.imageAlt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${page.title}">
<meta name="twitter:description" content="${page.description}">
<meta name="twitter:image" content="${page.image}">
<meta name="twitter:image:alt" content="${page.imageAlt}">
<meta name="geo.region" content="US-PR">
<meta name="geo.placename" content="{{custom_values.business__county_name}}">
`;
}

function seoJson(page) {
  return {
    source: page.enFile,
    language: 'en',
    status: 'plantilla-local-delta-system',
    metaTagTitle: page.title,
    metaTagDescription: page.description,
    metaTagImage: page.image,
    locationCustomValue: '{{custom_values.business__county_name}}',
    metaTagImageAlt: page.imageAlt,
    canonical: `https://{{custom_values.website_url}}${page.enPath}`,
    socialImageFile: page.image.replace(/^.*\/assets\//, 'assets/'),
    alternates: {
      'es-PR': `https://{{custom_values.website_url}}${page.esPath}`,
      'en-US': `https://{{custom_values.website_url}}${page.enPath}`,
      'x-default': `https://{{custom_values.website_url}}${page.esPath}`,
    },
    publication: 'Pendiente de publicar en GHL; no modifica la página española.',
  };
}

function writeLote(page, html) {
  const dir = path.join(ROOT, 'GHL-PUBLICAR/lote-en/por-pagina', page.lote);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '2-CODIGO-CUSTOM-HTML.html'), html);
  const info = `Nombre en GHL: Sitio - ${page.name}
Slug: ${page.enPath.replace(/^\//, '')}
URL: https://ilatekpr.com${page.enPath}
Acción: CREAR
Idioma: EN
Idioma del artefacto: en
Origen en el repo: ${page.enFile}
Archivo a pegar: 2-CODIGO-CUSTOM-HTML.html
Par español: ${page.esPath}
hreflang: es-PR ${page.esPath} · en-US ${page.enPath} · x-default ${page.esPath}
Notas: Página inglesa nueva, generada desde la española actual. Mismos custom values, clima y footer del Home. No publicar todavía.
`;
  fs.writeFileSync(path.join(dir, '1-PAGINA.txt'), info);
}

const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean).find((p) => fs.existsSync(p));

if (!chrome) throw new Error('No encontré Chrome/Edge para ejecutar la traducción DOM.');

const browser = await chromium.launch({ executablePath: chrome, headless: true });
const context = await browser.newContext({ javaScriptEnabled: true });
await context.route('**/*', (route) => route.abort());

for (const page of PAGES) {
  const sourcePath = path.join(ROOT, page.esFile);
  const source = fs.readFileSync(sourcePath, 'utf8');
  const dict = parseDictionary(source);
  const scripts = [];
  // Los scripts no deben alterar el DOM antes de traducir; se guardan y se
  // reinsertan después. Los JSON-LD se conservan para poder reescribir el FAQ.
  const prepared = source.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, (all, attrs) => {
    if (/application\/ld\+json/i.test(attrs)) return all;
    const i = scripts.push(all) - 1;
    return `<!--ILATEK_SCRIPT_${i}-->`;
  });
  const pageObj = await context.newPage();
  await pageObj.setContent(`<!doctype html><html lang="es"><head><meta charset="utf-8"></head><body>${prepared}</body></html>`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  const autoPage = (AUTO.pages && AUTO.pages[page.key]) || {};
  const pilotMemory = MEMORY[page.memKey] || {};
  await translateInBrowser(pageObj, {
    tm: { ...autoPage, ...pilotMemory },
    overlay: OVERRIDES[page.memKey] || {},
    fixes: FIXES.pages[page.key] || {},
    faq: FAQ[page.memKey] || {},
    faqAuto: FAQ_AUTO[page.key] || [],
    dict,
    enPaths: EN_PATHS,
    autoGlobal: AUTO.global || {},
  });
  let body = await pageObj.evaluate(() => document.body.innerHTML);
  // El navegador puede mover el <style> que vive dentro de <main> fuera del
  // fragmento serializado. La regla de aprobación (hero móvil + 100vh) se
  // reinserta tal cual desde la página española para que la gemela la conserve.
  const approval = source.match(/<style>\s*\/\* ILATEK:APPROVAL:START[\s\S]*?<\/style>/i);
  if (approval && !body.includes('ILATEK:APPROVAL:START')) body = approval[0] + '\n' + body;
  const untranslated = await pageObj.evaluate(() => window.__UNTRANSLATED || []);
  body = body.replace(/<!--ILATEK_SCRIPT_(\d+)-->/g, (_, i) => scripts[Number(i)] || '');
  body = schemaReplace(body, page, { ...autoPage, ...pilotMemory, ...(OVERRIDES[page.memKey] || {}) }, AUTO.global || {}, FIXES.schema || {});
  // El HEAD inglés (canonical/hreflang/OG) vive en HEAD-TEMPLATE. El cuerpo de
  // GHL no debe repetir el título/meta español del archivo fuente.
  body = body
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>\s*/gi, '')
    .replace(/<meta\b[^>]*\b(?:name|property)=["'](?:description|title|robots|og:[^"']+|twitter:[^"']+)["'][^>]*>\s*/gi, '')
    .replace(/<link\b[^>]*\brel=["'](?:canonical|alternate)["'][^>]*>\s*/gi, '');
  const composed = composeShell(body, shellPath(page.enFile));
  let html = await finalizeShell(composed, EN_PATHS, page);
  // El serializador del navegador expande los booleanos a hidden="". El resto
  // del proyecto (y verify-page-shell) usa la forma compacta; normalizarla aquí
  // mantiene la idempotencia del shell sin cambiar el significado del atributo.
  html = html.replace(/\bhidden=""/g, 'hidden').replace(/\bdata-ilatek-header-space=""/g, 'data-ilatek-header-space');
  html = html.replace(/(<!-- ILATEK:INTERNAL-LINKS:END -->)\s*\n\s*/g, '$1\n');
  // La segunda pasada vuelve a serializar solo <body>; el <style> de aprobación
  // se inserta al final para que no se pierda y aplique al fragmento completo.
  if (page.key !== 'home') console.log('APPROVAL', page.key, !!approval, body.includes('ILATEK:APPROVAL:START'), html.includes('ILATEK:APPROVAL:START'), html.length);
  if (approval && !html.includes('ILATEK:APPROVAL:START')) html = approval[0] + '\n' + html;
  await pageObj.close();
  const target = path.join(ROOT, page.enFile);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html);
  const enDir = path.join(path.dirname(page.enFile), '..');
  fs.writeFileSync(path.join(ROOT, enDir, 'HEAD-TEMPLATE.html'), headTemplate(page));
  fs.writeFileSync(path.join(ROOT, enDir, 'seo.json'), JSON.stringify(seoJson(page), null, 2) + '\n');
  const esAssets = readJson(path.join(path.dirname(page.esFile), '..', 'ASSETS.json'), null);
  if (esAssets) {
    fs.writeFileSync(path.join(ROOT, enDir, 'ASSETS.json'), JSON.stringify({
      ...esAssets,
      page: page.key,
      source: page.enFile,
      language: 'en',
      canonical: `https://{{custom_values.website_url}}${page.enPath}`,
      note: 'Assets compartidos con la página española; el HTML inglés vive en ' + page.enFile + '.',
    }, null, 2) + '\n');
  }
  writeLote(page, html);
  const report = path.join(ROOT, '.tmp-lang', `untranslated-${page.key}.json`);
  fs.mkdirSync(path.dirname(report), { recursive: true });
  fs.writeFileSync(report, JSON.stringify(untranslated, null, 2) + '\n');
  console.log(`${page.key}: ${html.length} bytes · ${untranslated.length} textos por revisar · ${page.enFile}`);
}

await browser.close();
console.log('Listo. Revisa .tmp-lang/untranslated-*.json antes de aprobar el piloto.');
