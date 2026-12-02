// Ilatek · verificación real de las 55 gemelas EN en el Live Preview local.
//
// Comprueba, contra el servidor (no solo contra el HTML):
//  · que cada ruta EN responda 200;
//  · que todos los enlaces internos de menú, pie y cuerpo respondan (sin 404);
//  · que el toggle EN → ES → EN vuelva a la ruta equivalente;
//  · que el texto renderizado no conserve español visible.
//
// Uso: node tools/verify-english-live.mjs [http://127.0.0.1:8790]
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { ROOT } from './site-paths.mjs';
import { LANG_PAGES } from './lang-map.mjs';

const BASE = (process.argv[2] || 'http://127.0.0.1:8790').replace(/\/$/, '');
const OUT = path.join(ROOT, '.tmp-verify/english-live.json');
const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
].filter(Boolean).find((p) => fs.existsSync(p));
if (!chrome) throw new Error('Chrome/Edge no disponible');

const internal = (href, base = BASE) => {
  try {
    const u = new URL(String(href || '').replace(/&amp;/g, '&'), base);
    if (!/^https?:$/.test(u.protocol)) return null;
    if (u.origin !== new URL(base).origin) return null;
    if (u.pathname.startsWith('/__preview')) return null;
    return u.pathname.replace(/\/+$/, '') || '/';
  } catch { return null; }
};

const spanishText = (text) => {
  const hits = [];
  for (const raw of String(text).split(/\n+/)) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line || line.length > 500) continue;
    const strong = /\b(?:Nuestra|nuestro|nuestra|Pintura|Limpieza|Servicios|Cotización|Conócenos|Garantía|Depósito|Descontable|Municipios|Hogar|Cliente|Equipo|Trabajo|Seguro|Precio|Precios|Reserva|Solicita|Recibe|Inspección|Diagnóstico|Mantenimiento|Reparación|Sellado|Impermeabilización|Empozamiento|Goteras|Filtraciones|Grietas|Tragaluces|Ventanas|Alfombras|Electrodomésticos|Organización|Mudanza|Construcción|Lavado|Presión|Techado|Azotea|Superficie|Tamaño|Contrato|Factura|Propiedad|Edificio|Oficina|Empresa|Negocio)\b/;
    const accents = /[\u00c0-\u00ff\u00bf\u00a1]/.test(line);
    const funcs = (line.match(/\b(?:de|del|la|el|los|las|para|con|sin|desde|hasta|tu|tus|su|sus|por|que|en)\b/gi) || []).length;
    if (strong.test(line) || (accents && funcs >= 1) || funcs >= 2) {
      // Un topónimo acentuado (Añasco, Mayagüez) o una marca no son residuo.
      if (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+$/.test(line) && !strong.test(line)) continue;
      hits.push(line);
    }
  }
  return [...new Set(hits)];
};

const report = { base: BASE, pages: [], internal404: [], toggles: [], spanish: [] };

// 1. Todas las rutas y todos los enlaces internos, sin navegador (más rápido).
const routeStatus = new Map();
const checked = new Set();
async function status(route) {
  if (routeStatus.has(route)) return routeStatus.get(route);
  let res = await fetch(BASE + route, { redirect: 'manual', signal: AbortSignal.timeout(8000) });
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get('location');
    if (loc) res = await fetch(new URL(loc, BASE), { redirect: 'manual', signal: AbortSignal.timeout(8000) });
  }
  const code = res.status;
  routeStatus.set(route, code);
  return code;
}
for (const page of LANG_PAGES) {
  const en = page.en;
  let html = '';
  try { html = await (await fetch(BASE + en)).text(); } catch { /* se reporta abajo */ }
  const code = await status(en);
  if (code !== 200) report.pages.push({ route: en, code });
  const links = new Set();
  for (const m of html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)) {
    // Los enlaces compartidos con data-ilatek-path se reescriben en el navegador;
    // comprobarlos aquí mediría el href de la fuente, no el que ve el usuario.
    if (/data-ilatek-path=/i.test(m[0])) continue;
    const route = internal(m[1]);
    if (route && !checked.has(route)) { checked.add(route); links.add(route); }
  }
  for (const route of links) {
    const c = await status(route);
    if (c !== 200) report.internal404.push({ from: en, route, code: c });
  }
  report.pages.push({ route: en, code, links: links.size });
  if (report.pages.length % 5 === 0) console.log('rutas', report.pages.length, '404', report.internal404.length);
}

// 2. Toggle y texto renderizado, en un navegador real.
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.setDefaultNavigationTimeout(12000);
await page.route('**/*', (route) => {
  try { return new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(); }
  catch { return route.abort(); }
});
for (const item of LANG_PAGES) {
  const en = item.en;
  const es = item.es;
  try {
    console.log('toggle', en);
    await page.goto(BASE + en, { waitUntil: 'domcontentloaded', timeout: 12000 });
    await page.waitForTimeout(350);
    const esHref = await page.locator('#iln-lang a[data-ilatek-lang-link="es"]').first().getAttribute('href');
    const enHref = await page.locator('#iln-lang a[data-ilatek-lang-link="en"]').first().getAttribute('href');
    const norm = (value) => (new URL(value).pathname.replace(/\/+$/, '') || '/');
    if (!esHref || norm(esHref) !== es) {
      report.toggles.push({ route: en, step: 'en→es', got: esHref, expected: es });
    } else {
      await page.goto(esHref, { waitUntil: 'domcontentloaded', timeout: 12000 });
      await page.waitForTimeout(300);
      const back = await page.locator('#iln-lang a[data-ilatek-lang-link="en"]').first().getAttribute('href');
      if (!back || norm(back) !== en) {
        report.toggles.push({ route: en, step: 'es→en', got: back, expected: en });
      } else {
        await page.goto(back, { waitUntil: 'domcontentloaded', timeout: 12000 });
        await page.waitForTimeout(300);
        const final = norm(page.url());
        if (final !== en) report.toggles.push({ route: en, step: 'back', got: final, expected: en });
      }
    }
    await page.goto(BASE + en, { waitUntil: 'domcontentloaded', timeout: 12000 });
    await page.waitForTimeout(500);
    const renderedLinks = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')));
    for (const href of renderedLinks) {
      const route = internal(href);
      if (!route || checked.has(route)) continue;
      checked.add(route);
      const c = await status(route);
      if (c !== 200) report.internal404.push({ from: en, route, code: c, rendered: true });
    }
    const text = await page.evaluate(() => document.body.innerText);
    const hits = spanishText(text);
    if (hits.length) report.spanish.push({ route: en, hits });
  } catch (e) {
    report.toggles.push({ route: en, step: 'error', got: String(e.message || e) });
  }
  if (report.toggles.length % 5 === 0) console.log('toggle', report.toggles.length, 'página', en);
}
await browser.close();
fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({
  rutas: report.pages.length,
  rutasNo200: report.pages.filter((p) => p.code !== 200).length,
  enlacesInternos404: report.internal404.length,
  toggleFallos: report.toggles.length,
  paginasConTextoSpanish: report.spanish.length,
  archivo: path.relative(ROOT, OUT).replace(/\\/g, '/'),
}, null, 2));
if (report.internal404.length) console.log('404:', JSON.stringify(report.internal404.slice(0, 20), null, 2));
if (report.toggles.length) console.log('toggle:', JSON.stringify(report.toggles.slice(0, 10), null, 2));
if (report.spanish.length) console.log('español:', JSON.stringify(report.spanish.slice(0, 10), null, 2));
process.exit(report.pages.some((p) => p.code !== 200) || report.internal404.length || report.toggles.length || report.spanish.length ? 1 : 0);
