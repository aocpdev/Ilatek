#!/usr/bin/env node
/**
 * Verifica en el sitio SERVIDO que el menú «Acerca de Nosotros» apunte a
 * /conocenos en todas las rutas indicadas.
 *
 *   node tools/verify-about-live.mjs
 *   node tools/verify-about-live.mjs --base http://127.0.0.1:8099 / /resenas
 *   node tools/verify-about-live.mjs --sitemap sitemap.xml
 *
 * Por ruta: HTTP 200, exactamente 2 enlaces con
 * data-ilatek-path="/conocenos" y 0 con el ancla vieja
 * (data-ilatek-path="/#ilatek-conocenos" o data-ilatek-anchor="ilatek-conocenos").
 *
 * Distingue:
 *   - PENDIENTE DE PUBLICAR: la ruta responde 200 y aún sirve el ancla vieja.
 *   - FALLO: no responde 200, no tiene los 2 enlaces nuevos o mezcla ambos.
 *
 * Sale con 1 si hay pendientes o fallos; con 0 solo si todo está publicado.
 */
import fs from 'node:fs';

const args = process.argv.slice(2);
let base = 'https://ilatekpr.com';
let archivoSitemap = null;
const rutas = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--base') { base = args[++i].replace(/\/$/, ''); continue; }
  if (a === '--sitemap') { archivoSitemap = args[++i]; continue; }
  if (a.startsWith('--')) { console.error(`opción desconocida: ${a}`); process.exit(2); }
  rutas.push(a);
}
if (archivoSitemap) {
  const xml = fs.readFileSync(archivoSitemap, 'utf8');
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) rutas.push(m[1].trim());
}
if (!rutas.length) {
  rutas.push('/', '/resenas', '/limpieza-residencial', '/techos', '/garantia', '/cotizacion-techos');
}

const urlDe = (r) => (r.startsWith('http') ? r : base + (r.startsWith('/') ? r : '/' + r));
const rutaDe = (u) => { try { const x = new URL(u); return x.pathname + x.search; } catch { return u; } };

const NUEVO = 'data-ilatek-path="/conocenos"';
const VIEJO_PATH = 'data-ilatek-path="/#ilatek-conocenos"';
const VIEJO_ANCHOR = 'data-ilatek-anchor="ilatek-conocenos"';
const cuenta = (html, s) => html.split(s).length - 1;

const resultados = [];
for (const ruta of rutas) {
  const url = urlDe(ruta);
  let status = 0;
  let html = '';
  let error = null;
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'ilatek-verify-about/1.0' } });
    status = res.status;
    html = await res.text();
  } catch (e) { error = e.message; }
  const nuevos = cuenta(html, NUEVO);
  const viejos = Math.max(cuenta(html, VIEJO_PATH), cuenta(html, VIEJO_ANCHOR));
  const ok = status === 200 && nuevos === 2 && viejos === 0;
  const pendiente = status === 200 && viejos > 0;
  resultados.push({ ruta: rutaDe(url), status, nuevos, viejos, ok, pendiente, error });
}

let destinoOk = false;
try {
  const res = await fetch(base + '/conocenos', { redirect: 'follow', headers: { 'user-agent': 'ilatek-verify-about/1.0' } });
  destinoOk = res.status === 200;
} catch { /* queda en false */ }

console.log(`Verificación en vivo: Acerca de Nosotros → /conocenos`);
console.log(`Base: ${base}`);
for (const r of resultados) {
  if (r.ok) {
    console.log(`✓ ${r.ruta} — 2 enlaces /conocenos`);
  } else if (r.pendiente) {
    console.log(`✗ ${r.ruta} — ${r.nuevos} /conocenos, ${r.viejos} al ancla vieja — PENDIENTE DE PUBLICAR`);
  } else {
    console.log(`✗ ${r.ruta} — HTTP ${r.status}, ${r.nuevos} /conocenos, ${r.viejos} al ancla vieja — FALLO${r.error ? ` (${r.error})` : ''}`);
  }
}
console.log(`Destino /conocenos: ${destinoOk ? '200' : 'NO responde 200'}`);

const publicadas = resultados.filter((r) => r.ok).length;
const pendientes = resultados.filter((r) => !r.ok && r.pendiente).length;
const fallos = resultados.length - publicadas - pendientes;
console.log(`Resumen: ${publicadas}/${resultados.length} publicadas · ${pendientes} pendientes de publicar · ${fallos} fallos`);
process.exit(publicadas === resultados.length && destinoOk ? 0 : 1);
