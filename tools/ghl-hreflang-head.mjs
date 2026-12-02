#!/usr/bin/env node
/**
 * Añade hreflang (es-PR / en-US / x-default) a TODAS las páginas del funnel
 * principal de Ilatek, sin duplicar lo que ya exista.
 *
 * Por qué un script y no etiquetas pegadas: GHL sirve el `tracking_code_head`
 * al final del documento (comprobado: el bloque ILATEK:EN-GLOBAL-FIX aparece
 * después de `</head>`), así que un `<link rel="alternate">` escrito ahí queda
 * en el body y los buscadores lo ignoran. Este bloque crea los `<link>` dentro
 * de `document.head` en tiempo de carga, con el par ES↔EN exacto de cada URL
 * (tools/lang-map.mjs) y sin tocar las páginas que ya traen hreflang.
 *
 * Uso:
 *   node tools/ghl-hreflang-head.mjs            # dry-run
 *   node tools/ghl-hreflang-head.mjs --apply    # aplica, respalda y comprueba
 *   node tools/ghl-hreflang-head.mjs --verify   # solo comprueba el head actual
 *
 * Requisitos: Chrome con CDP en 9222 y sesión iniciada en la subcuenta.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { LANG_PAGES } from './lang-map.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const LOCATION = process.env.GHL_LOCATION || '8OxUENFVM60EKzqsTcoD';
const FUNNEL = process.env.GHL_FUNNEL || 'XG0ggFh3pBPpA5s0Pe37';
const INTERNAL = 'https://backend.leadconnectorhq.com';
const ORIGIN = 'https://ilatekpr.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
const MARK = 'ILATEK:HREFLANG';
const APPLY = process.argv.includes('--apply');
const VERIFY = process.argv.includes('--verify');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Par ES → EN canónico, tal como lo publica el sitio.
const pairs = Object.fromEntries(LANG_PAGES.map((p) => [p.es, p.en]));
// Alias históricos que siguen resolviendo a la página canónica.
const aliases = {
  '/home': '/',
  '/politica-de-privacidad': '/politica',
  '/terminos-y-condiciones': '/terminos',
};

const BLOCK = `<!-- ${MARK}:START -->
<script>
(function () {
  function add() {
    try {
      var M = ${JSON.stringify(pairs)};
      var R = {};
      for (var k in M) R[M[k]] = k;
      var p = location.pathname.replace(/\\/+$/, '') || '/';
      if (${JSON.stringify(aliases)}[p]) p = ${JSON.stringify(aliases)}[p];
      var es = '', en = '';
      if (p.indexOf('/en/') === 0) { en = R[p] ? p : ''; es = R[p] || ''; }
      else { es = M[p] ? p : ''; en = M[p] || ''; }
      if (!es || !en) return;
      var ot = '${ORIGIN}';
      var busy = function (pre) {
        var l = document.querySelectorAll('link[rel~="alternate"][hreflang]');
        for (var i = 0; i < l.length; i++) {
          if ((l[i].getAttribute('hreflang') || '').toLowerCase().indexOf(pre) === 0) return true;
        }
        return false;
      };
      var put = function (code, href) {
        if (busy(code.toLowerCase().split('-')[0])) return;
        var l = document.createElement('link');
        l.rel = 'alternate';
        l.hreflang = code;
        l.href = ot + href;
        document.head.appendChild(l);
      };
      put('es-PR', es);
      put('en-US', en);
      put('x-default', es);
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add);
  else add();
})();
</script>
<!-- ${MARK}:END -->`;

let TOKEN = '';
const H = () => ({
  'token-id': TOKEN, channel: 'APP', source: 'WEB_USER', version: '2021-07-28',
  origin: 'https://app.gohighlevel.com', accept: 'application/json', 'user-agent': UA,
});

async function appToken() {
  if (process.env.GHL_TOKEN_ID) return process.env.GHL_TOKEN_ID;
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
  const ctx = browser.contexts()[0] || (await browser.newContext());
  const page = await ctx.newPage();
  await page.goto('https://app.gohighlevel.com/location/' + LOCATION + '/dashboard', { waitUntil: 'domcontentloaded', timeout: 40000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const t = await page.evaluate(async () => {
    const rows = await new Promise((res) => {
      const r = indexedDB.open('firebaseLocalStorageDb');
      r.onsuccess = () => {
        try {
          const all = r.result.transaction('firebaseLocalStorage', 'readonly').objectStore('firebaseLocalStorage').getAll();
          all.onsuccess = () => res(all.result || []);
          all.onerror = () => res([]);
        } catch { res([]); }
      };
      r.onerror = () => res([]);
    });
    const row = rows.find((x) => x?.value?.stsTokenManager?.accessToken);
    return row ? row.value.stsTokenManager.accessToken : '';
  });
  await page.close();
  if (!t) throw new Error('Sin token: la sesión GHL en Chrome 9222 no está disponible.');
  return t;
}

async function call(method, url, body) {
  const r = await fetch(INTERNAL + url, { method, headers: { ...H(), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* noop */ }
  return { ok: r.ok, status: r.status, json, text };
}

async function getFunnel() {
  const res = await call('GET', `/funnels/funnel/${FUNNEL}?locationId=${LOCATION}`);
  if (!res.ok) throw new Error(`get ${res.status}: ${res.text.slice(0, 240)}`);
  const j = res.json || {};
  const d = j._data || j;
  if (!d._id) d._id = j._id || j.id;
  return d;
}

function settingsFrom(d) {
  return {
    locationId: LOCATION,
    funnelId: d._id || d.id,
    funnelPath: d.url || '',
    funnelName: d.name || '',
    domainId: d.domain_id || '',
    faviconUrl: d.favicon_url || '',
    headTrackingCode: d.tracking_code_head || '',
    bodyTrackingCode: d.tracking_code_body || '',
    allowPaymentModeOption: true,
    paymentMode: true,
    imageOptimization: d.image_optimization !== false,
    isGdprCompliant: d.is_gdpr_compliant === true,
    isOptimisePageLoad: d.is_optimise_page_load !== false,
    stopAllSplitTestsAndReset: null,
    requireCreditCard: d.require_credit_card !== false,
    storeCurrencyFormatting: false,
    autoGenerateSchema: d.auto_generate_schema !== false,
  };
}

function withBlock(head) {
  const h = head || '';
  const re = new RegExp(`<!--\\s*${MARK}:START[\\s\\S]*?${MARK}:END\\s*-->`);
  if (re.test(h)) return h.replace(re, BLOCK);
  return (h ? h + '\n\n' : '') + BLOCK + '\n';
}

const WATCH = (d) => JSON.stringify({
  name: d.name, url: d.url, domain_id: d.domain_id, favicon_url: d.favicon_url,
  chat_widget_id: d.chat_widget_id, tracking_code_body: d.tracking_code_body,
  is_gdpr_compliant: d.is_gdpr_compliant, is_optimise_page_load: d.is_optimise_page_load,
  require_credit_card: d.require_credit_card, image_optimization: d.image_optimization,
  auto_generate_schema: d.auto_generate_schema,
  is_live_payment_mode: d.is_live_payment_mode, order_form_version: d.order_form_version,
  steps: (d.steps || []).map((s) => s.id),
});

/** Abre la página real en Chrome headless del sistema y lee el head renderizado. */
async function headOf(browser, url) {
  const page = await browser.newPage();
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    await page.waitForTimeout(1200);
    return await page.evaluate(() => ({
      lang: document.documentElement.lang || '',
      canonical: (document.querySelector('link[rel="canonical"]') || {}).href || '',
      links: [...document.head.querySelectorAll('link[rel~="alternate"][hreflang]')]
        .map((l) => l.getAttribute('hreflang') + ' -> ' + l.href),
    }));
  } finally {
    await page.close();
  }
}

TOKEN = await appToken();
const before = await getFunnel();
const next = settingsFrom(before);
next.headTrackingCode = withBlock(next.headTrackingCode);

console.log(JSON.stringify({
  funnel: before.name,
  url: before.url,
  steps: (before.steps || []).length,
  pares: Object.keys(pairs).length,
  headBytesBefore: Buffer.byteLength(before.tracking_code_head || ''),
  headBytesAfter: Buffer.byteLength(next.headTrackingCode),
  alreadyHasBlock: (before.tracking_code_head || '').includes(MARK + ':START'),
  blockBytes: Buffer.byteLength(BLOCK),
  dryRun: !APPLY,
}, null, 2));

const SAMPLE = ['/', '/en/home', '/reparacion-de-techos', '/en/roof-repair', '/alfombras', '/en/services'];

if (VERIFY) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const p of SAMPLE) {
      const h = await headOf(browser, ORIGIN + p + '?cb=' + Date.now());
      console.log(`${p} lang=${h.lang || '-'} hreflang=${h.links.length} :: ${h.links.join(' | ') || 'NINGUNO'}`);
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}

if (!APPLY) {
  console.log('dry-run: no se escribió nada. Ejecutar con --apply para publicar.');
  process.exit(0);
}
if ((before.tracking_code_head || '') === next.headTrackingCode) {
  console.log('sin cambios: el head ya está al día.');
  process.exit(0);
}

const backupDir = path.join(ROOT, 'documentacion/ghl-hreflang/backups');
fs.mkdirSync(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 13);
const backup = path.join(backupDir, `head-antes-${stamp}.json`);
fs.writeFileSync(backup, JSON.stringify({ savedAt: new Date().toISOString(), locationId: LOCATION, funnel: before }, null, 2));
console.log('respaldo:', path.relative(ROOT, backup));

const res = await call('POST', '/funnels/funnel/update-settings', next);
console.log('update:', res.status, res.ok ? 'ok' : res.text.slice(0, 300));
if (!res.ok) process.exit(1);
await sleep(1500);
const after = await getFunnel();
const applied = (after.tracking_code_head || '').includes(MARK + ':START');
const same = WATCH(after) === WATCH(before);
console.log(JSON.stringify({ applied, settingsIntact: same, headBytes: Buffer.byteLength(after.tracking_code_head || '') }, null, 2));
if (!applied || !same) process.exit(1);

// El bloque se sirve en el HTML; los <link> se crean en el head al cargar.
for (let i = 0; i < 5; i++) {
  const live = await fetch(ORIGIN + '/?cb=' + Date.now(), { headers: { 'cache-control': 'no-cache' } });
  const html = await live.text();
  const ok = html.includes(MARK + ':START');
  console.log(`live /: HTTP ${live.status} · ${html.length} B · bloque=${ok ? 'servido' : 'aún no'}`);
  if (ok) break;
  await sleep(8000);
}
process.exit(0);
