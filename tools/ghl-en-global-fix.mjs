#!/usr/bin/env node
/**
 * Aplica el bloque global EN (banner de cookies + aria-label del directorio de
 * pueblos) y el reemplazo de las imágenes viejas de limpieza en /servicios y
 * /en/services al head tracking del funnel principal de GHL. El bloque solo
 * actúa en rutas /en/ y en las dos rutas de servicios; el resto queda intacto.
 *
 * Uso:
 *   node tools/ghl-en-global-fix.mjs           # dry-run
 *   node tools/ghl-en-global-fix.mjs --apply   # aplica, respalda y verifica
 *
 * Requisitos: Chrome con CDP en 9222 y sesión iniciada en la subcuenta.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const LOCATION = process.env.GHL_LOCATION || '8OxUENFVM60EKzqsTcoD';
const FUNNEL = process.env.GHL_FUNNEL || 'XG0ggFh3pBPpA5s0Pe37';
const INTERNAL = 'https://backend.leadconnectorhq.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
const BLOCK = fs.readFileSync(path.join(ROOT, 'documentacion/activacion-municipios/en-global-fix.html'), 'utf8').replace(/\s+$/, '') + '\n';
const MARK = 'ILATEK:EN-GLOBAL-FIX';
const APPLY = process.argv.includes('--apply');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function appToken() {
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
  // El cierre de CDP en Windows puede lanzar una aserción nativa; el proceso
  // termina con process.exit() y el socket se libera con él.
  if (!t) throw new Error('Sin token: la sesión GHL en Chrome 9222 no está disponible.');
  return t;
}

let TOKEN = '';
const H = () => ({
  'token-id': TOKEN, channel: 'APP', source: 'WEB_USER', version: '2021-07-28',
  origin: 'https://app.gohighlevel.com', accept: 'application/json', 'user-agent': UA,
});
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
function withFix(head) {
  const h = head || '';
  const re = /<!--\s*ILATEK:EN-GLOBAL-FIX:START[\s\S]*?ILATEK:EN-GLOBAL-FIX:END\s*-->/;
  if (re.test(h)) return h.replace(re, BLOCK.trim());
  return (h ? h + '\n\n' : '') + BLOCK;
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

TOKEN = await appToken();
const before = await getFunnel();
const next = settingsFrom(before);
next.headTrackingCode = withFix(next.headTrackingCode);
console.log(JSON.stringify({
  funnel: before.name,
  url: before.url,
  steps: (before.steps || []).length,
  headBytesBefore: Buffer.byteLength(before.tracking_code_head || ''),
  headBytesAfter: Buffer.byteLength(next.headTrackingCode),
  alreadyHasFix: (before.tracking_code_head || '').includes(MARK),
  dryRun: !APPLY,
}, null, 2));

if (!APPLY) {
  console.log('dry-run: no se escribió nada. Ejecutar con --apply para publicar.');
  process.exit(0);
}
if ((before.tracking_code_head || '') === next.headTrackingCode) {
  console.log('sin cambios: el head ya está al día.');
  process.exit(0);
}

const backupDir = path.join(ROOT, 'documentacion/activacion-municipios/backups');
fs.mkdirSync(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 13);
const backup = path.join(backupDir, `en-global-fix-antes-${stamp}.json`);
fs.writeFileSync(backup, JSON.stringify({ savedAt: new Date().toISOString(), locationId: LOCATION, funnel: before }, null, 2));
console.log('respaldo:', path.relative(ROOT, backup));

const res = await call('POST', '/funnels/funnel/update-settings', next);
console.log('update:', res.status, res.ok ? 'ok' : res.text.slice(0, 300));
if (!res.ok) process.exit(1);
await sleep(1200);
const after = await getFunnel();
const same = WATCH(after) === WATCH(before);
const applied = (after.tracking_code_head || '').includes(MARK);
console.log(JSON.stringify({
  applied,
  settingsIntact: same,
  headBytes: Buffer.byteLength(after.tracking_code_head || ''),
}, null, 2));
if (!applied || !same) process.exit(1);

for (let i = 0; i < 4; i++) {
  const live = await fetch('https://ilatekpr.com/en/services?cb=' + Date.now(), { headers: { 'cache-control': 'no-cache' } });
  const html = await live.text();
  const ok = html.includes(MARK);
  console.log(`live /en/services: HTTP ${live.status} · ${html.length} B · ${MARK}=${ok ? 'presente' : 'ausente'}`);
  if (ok) break;
  await sleep(8000);
}
process.exit(0);
