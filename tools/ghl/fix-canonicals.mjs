// Corrige el canonical nativo de cada página en las 78 subcuentas municipales.
//
// Problema: cada página clonada trae el canonical de la cuenta principal
// (`https://ilatekpr.com/<ruta>`), que GHL sirve en el <head>. Con eso el
// subdominio se declara duplicado del sitio principal.
//
// Arreglo: se reescribe el canonical conservando la ruta y cambiando solo el
// dominio por el del municipio (`https://<slug>.ilatekpr.com/<ruta>`), se
// guarda el borrador y se publica la página.
//
// Uso:
//   node tools/ghl/fix-canonicals.mjs --solo adjuntas
//   node tools/ghl/fix-canonicals.mjs --solo adjuntas,aguada,caguas   (varios, para paralelizar)
//   node tools/ghl/fix-canonicals.mjs --desde aguada --hasta caguas
//   node tools/ghl/fix-canonicals.mjs --todas
//   node tools/ghl/fix-canonicals.mjs --estado            (solo lectura)
//   node tools/ghl/fix-canonicals.mjs --solo pr --revertir  (devuelve el canonical original)
//
// Requiere Chrome con CDP en 127.0.0.1:9222 y sesión abierta en la app.
// El estado queda en documentacion/canonicals-78/<slug>.json (reanudable).
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const CDP = 'http://127.0.0.1:9222';
const COMPANY = 'bn0YNqVRj6SxjdugVmzc';
// La cuenta principal no es un municipio: su canonical correcto es ilatekpr.com.
const CUENTA_PRINCIPAL = '8OxUENFVM60EKzqsTcoD';
const BASE = 'https://backend.leadconnectorhq.com';
const OUT = 'documentacion/canonicals-78';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : null;
};
const only = arg('--solo');
const onlySlugs = (only || '').split(',').map((s) => s.trim()).filter(Boolean);
const desde = arg('--desde');
const hasta = arg('--hasta');
const todas = process.argv.includes('--todas');
const estado = process.argv.includes('--estado');
const revertir = process.argv.includes('--revertir');
if (!only && !desde && !hasta && !todas && !estado) {
  console.error('Indica --solo <slug>, --desde/--hasta, --todas o --estado.');
  process.exit(1);
}

const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- credenciales ----------
async function credenciales() {
  const browser = await chromium.connectOverCDP(CDP);
  const ctx = browser.contexts()[0];
  const p = await ctx.newPage();
  let token = null, auth = null;
  p.on('request', async (r) => {
    if (token && auth) return;
    if (!/backend\.leadconnectorhq\.com\//.test(r.url())) return;
    try { const h = await r.allHeaders(); if (h['token-id'] && h.authorization) { token = h['token-id']; auth = h.authorization; } } catch {}
  });
  await p.goto('https://app.gohighlevel.com/location/8OxUENFVM60EKzqsTcoD/dashboard', { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 30 && !(token && auth); i++) await sleep(500);
  await p.close();
  if (!token || !auth) throw new Error('no se pudo leer token/authorization de la sesión');
  return { 'token-id': token, authorization: auth, channel: 'APP', source: 'WEB_USER', version: '2021-07-28', origin: 'https://app.gohighlevel.com', accept: 'application/json', 'content-type': 'application/json', 'user-agent': UA };
}

let H = await credenciales();
const api = async (ruta, init = {}) => {
  let r = await fetch(BASE + ruta, { ...init, headers: { ...H, ...(init.headers || {}) } });
  if (r.status === 401 || r.status === 403) { H = await credenciales(); r = await fetch(BASE + ruta, { ...init, headers: { ...H, ...(init.headers || {}) } }); }
  return r;
};

// ---------- municipios ----------
const locs = await (async () => {
  const r = await api(`/locations/search?deleted=false&companyId=${COMPANY}&limit=100&query=Ilatek`);
  const j = await r.json();
  return (j.locations || [])
    .filter((l) => /^Ilatek\s*-\s*\S/.test(l.name || '') && !/^Ilatek\s*-\s*PR$/i.test(l.name))
    .map((l) => ({ id: l._id, name: l.name, municipio: l.name.replace(/^Ilatek\s*-\s*/i, '').trim() }))
    .map((l) => ({ ...l, slug: slugify(l.municipio) }))
    .sort((a, b) => a.municipio.localeCompare(b.municipio, 'es'));
})();
log('subcuentas:', locs.length);

fs.mkdirSync(OUT, { recursive: true });
const estadoPath = (slug) => path.join(OUT, `${slug}.json`);
const leerEstado = (slug) => (fs.existsSync(estadoPath(slug)) ? JSON.parse(fs.readFileSync(estadoPath(slug), 'utf8')) : null);
const guardarEstado = (slug, obj) => fs.writeFileSync(estadoPath(slug), JSON.stringify(obj, null, 1));

if (estado) {
  for (const l of locs) {
    const e = leerEstado(l.slug);
    const r = e?.resumen;
    console.log(l.slug.padEnd(18), r ? `${r.ok}/${r.total} ok, ${r.fallos} fallos, ${r.sinCanonical} sin canonical, ${r.yaCorrectos} ya correctos` : 'pendiente');
  }
  process.exit(0);
}

const rutaCanon = (u, fallback) => {
  try { return new URL(u).pathname || fallback; } catch { return fallback; }
};

async function trabajar(loc) {
  const st = leerEstado(loc.slug) || { slug: loc.slug, municipio: loc.municipio, locationId: loc.id, paginas: {}, resumen: null };
  const fun = await (await api(`/funnels/funnel/list?locationId=${loc.id}&limit=100`)).json();
  // Solo el sitio del municipio. Los funnels "Comunidad · …" se generan por su
  // propio proceso y llevan otra regla de canonical.
  // Ojo: la lista se pagina de a 100 y las subcuentas con muchos funnels de
  // comunidad empujan el sitio fuera de la primera página, así que se pide por tipo.
  const delSitio = (arr) => (arr || []).filter((f) => f.type === 'website' || /^Ilatek$/i.test((f.name || '').trim()));
  let funnels = delSitio((await (await api(`/funnels/funnel/list?locationId=${loc.id}&limit=100&type=website`)).json()).funnels);
  if (!funnels.length) {
    const todos = [];
    for (let offset = 0; offset < 1000; offset += 100) {
      const lote = (await (await api(`/funnels/funnel/list?locationId=${loc.id}&limit=100&offset=${offset}`)).json()).funnels || [];
      todos.push(...lote);
      if (lote.length < 100) break;
    }
    funnels = delSitio(todos);
  }
  if (!funnels.length) { log(loc.slug, 'sin funnel'); return; }
  let ok = 0, fallos = 0, sin = 0, ya = 0, total = 0;
  for (const funnel of funnels) {
  const pages = await (await api(`/funnels/page/list?funnelId=${funnel._id}&locationId=${loc.id}`)).json();
  const list = Array.isArray(pages) ? pages : (pages.pages || []);
  if (!list.length) continue;
  log(loc.slug, 'funnel', funnel.name || funnel._id, '· páginas:', list.length);
  total += list.length;
  for (const pg of list) {
    const id = pg._id;
    const ruta = pg.url || '/';
    if (st.paginas[id]?.estado === 'ok') { ok++; continue; }
    const canon = (pg.meta?.canonicalMeta || [])[0]?.content || '';
    if (!canon) { sin++; st.paginas[id] = { estado: 'sin-canonical', ruta }; guardarEstado(loc.slug, st); continue; }
    const esperado = `https://${loc.slug}.ilatekpr.com${rutaCanon(canon, ruta)}`;
    if (canon.replace(/\/$/, '') === esperado.replace(/\/$/, '')) { ya++; st.paginas[id] = { estado: 'ya-correcto', ruta, canon }; guardarEstado(loc.slug, st); continue; }
    try {
      const page = await (await api(`/funnels/page/${id}?locationId=${loc.id}`)).json();
      const pd = await (await fetch(page.pageDataDownloadUrl)).json();
      const meta = { ...(page.meta || {}), canonicalMeta: [{ content: esperado }] };
      const body = { funnelId: funnel._id, pageData: pd, pageVersion: page.pageVersion, pageType: 'live', integrations: page.integrations || {}, meta };
      const r = await api(`/funnels/builder/autosave/${id}`, { method: 'POST', body: JSON.stringify(body) });
      if (!r.ok) throw new Error('autosave ' + r.status);
      const lk = await (await api(`/funnels/lookup/type/${id}`)).json();
      const lookupId = lk?.data?._id;
      if (lookupId) {
        const pr = await api('/funnels/lookup/multiple', { method: 'PUT', body: JSON.stringify({ lookups: [{ lookupId, target: '', action: null, type: 'page', publishStatus: 'live' }] }) });
        if (!pr.ok) throw new Error('publish ' + pr.status);
      }
      ok++;
      st.paginas[id] = { estado: 'ok', ruta, canonAntes: canon, canon: esperado };
      log(loc.slug, 'ok', ruta, '→', esperado);
    } catch (e) {
      fallos++;
      st.paginas[id] = { estado: 'falla', ruta, canon, error: String(e.message).slice(0, 120) };
      log(loc.slug, 'FALLA', ruta, e.message.slice(0, 90));
    }
    guardarEstado(loc.slug, st);
  }
  }
  st.resumen = { total, ok, fallos, sinCanonical: sin, yaCorrectos: ya, at: new Date().toISOString() };
  guardarEstado(loc.slug, st);
  log(loc.slug, 'RESUMEN', JSON.stringify(st.resumen));
}

let objetivo = locs;
if (onlySlugs.length) objetivo = locs.filter((l) => onlySlugs.includes(l.slug));
else {
  if (desde) objetivo = objetivo.filter((l) => l.municipio.localeCompare(desde, 'es') >= 0);
  if (hasta) objetivo = objetivo.filter((l) => l.municipio.localeCompare(hasta, 'es') <= 0);
}
if (!revertir) objetivo = objetivo.filter((l) => l.id !== CUENTA_PRINCIPAL);
if (!objetivo.length) { console.error('ningún municipio coincide'); process.exit(1); }

// Devuelve las páginas de un municipio al canonical que tenían antes del cambio.
async function revertirMunicipio(loc) {
  const st = leerEstado(loc.slug);
  if (!st?.resumen) { log(loc.slug, 'sin estado previo'); return; }
  const fun = await (await api(`/funnels/funnel/list?locationId=${loc.id}&limit=100&type=website`)).json();
  let n = 0, fallos = 0;
  for (const funnel of (fun.funnels || []).filter((f) => /^Ilatek$/i.test((f.name || '').trim()))) {
    const pages = await (await api(`/funnels/page/list?funnelId=${funnel._id}&locationId=${loc.id}`)).json();
    const list = Array.isArray(pages) ? pages : (pages.pages || []);
    for (const pg of list) {
      const prev = st.paginas[pg._id];
      if (!prev?.canonAntes || prev.estado === 'revertido') continue;
      try {
        const page = await (await api(`/funnels/page/${pg._id}?locationId=${loc.id}`)).json();
        const pd = await (await fetch(page.pageDataDownloadUrl)).json();
        const meta = { ...(page.meta || {}), canonicalMeta: [{ content: prev.canonAntes }] };
        const body = { funnelId: funnel._id, pageData: pd, pageVersion: page.pageVersion, pageType: 'live', integrations: page.integrations || {}, meta };
        const r = await api(`/funnels/builder/autosave/${pg._id}`, { method: 'POST', body: JSON.stringify(body) });
        if (!r.ok) throw new Error('autosave ' + r.status);
        const lk = await (await api(`/funnels/lookup/type/${pg._id}`)).json();
        const lookupId = lk?.data?._id;
        if (lookupId) {
          const pr = await api('/funnels/lookup/multiple', { method: 'PUT', body: JSON.stringify({ lookups: [{ lookupId, target: '', action: null, type: 'page', publishStatus: 'live' }] }) });
          if (!pr.ok) throw new Error('publish ' + pr.status);
        }
        n++;
        st.paginas[pg._id] = { estado: 'revertido', ruta: prev.ruta, canon: prev.canonAntes };
        log(loc.slug, 'revertido', prev.ruta, '→', prev.canonAntes);
      } catch (e) {
        fallos++;
        log(loc.slug, 'FALLA revertir', prev.ruta, e.message.slice(0, 90));
      }
      guardarEstado(loc.slug, st);
    }
  }
  st.resumen = { ...(st.resumen || {}), revertidos: n, fallosReversion: fallos, at: new Date().toISOString() };
  guardarEstado(loc.slug, st);
  log(loc.slug, 'RESUMEN REVERSION', JSON.stringify(st.resumen));
}

if (revertir) {
  for (const loc of objetivo) await revertirMunicipio(loc);
  log('FIN reversión · municipios:', objetivo.length);
  process.exit(0);
}

for (const loc of objetivo) await trabajar(loc);
log('FIN · municipios:', objetivo.length);
process.exit(0);
