// Ilatek · schema global contra el HTML servido por el Live Preview.
//
// Uso:
//   node tools/verify-schema-global.mjs [http://127.0.0.1:8790]
//
// No lee los archivos fuente: descubre las rutas en /__preview/, descarga cada
// página y valida el JSON-LD que realmente se sirve. Es determinista: ordena
// las rutas, no imprime fechas y devuelve el mismo resultado si el HTML no cambió.
import { checkHtml, faqItems } from '../src/faq/faq-core.mjs';

const BASE = (process.argv[2] || process.env.ILATEK_PREVIEW_URL || 'http://127.0.0.1:8790').replace(/\/+$/, '');
const ALLOWED_PRICES = new Set(['50', '250']);
const BUSINESS_TYPES = new Set([
  'Organization',
  'LocalBusiness',
  'RoofingContractor',
  'HouseCleaning',
  'HomeAndConstructionBusiness',
  'ProfessionalService',
  'Corporation',
]);
const PAGE_TYPES = new Set(['WebPage', 'Service', 'FAQPage', 'BreadcrumbList', 'ItemList', 'AboutPage']);

const failures = [];
const fail = (route, message) => failures.push({ route, message });
const normalizePath = (value) => {
  try {
    const path = new URL(value, BASE).pathname.replace(/\/+$/, '');
    return path || '/';
  } catch {
    return null;
  }
};
const typeOf = (node) => (Array.isArray(node?.['@type']) ? node['@type'].join('+') : node?.['@type']);
const isBusiness = (node) => BUSINESS_TYPES.has(typeOf(node));
const walk = (value, visit) => {
  if (Array.isArray(value)) {
    value.forEach((item) => walk(item, visit));
    return;
  }
  if (!value || typeof value !== 'object') return;
  visit(value);
  Object.values(value).forEach((child) => walk(child, visit));
};
const jsonLd = (html, route) => {
  const blocks = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const roots = [];
  const all = [];
  if (!blocks.length) fail(route, 'sin JSON-LD');
  for (const block of blocks) {
    let root;
    try {
      root = JSON.parse(block[1]);
    } catch {
      fail(route, 'JSON-LD no parseable');
      continue;
    }
    if (!root || typeof root !== 'object') {
      fail(route, 'JSON-LD raíz inválida');
      continue;
    }
    if (!root['@context']) fail(route, 'bloque JSON-LD sin @context');
    const graph = Array.isArray(root['@graph']) ? root['@graph'] : [root];
    graph.forEach((node) => {
      if (!node || typeof node !== 'object') {
        fail(route, 'nodo JSON-LD inválido');
        return;
      }
      if (!typeOf(node)) fail(route, 'nodo JSON-LD sin @type');
      roots.push(node);
      walk(node, (child) => {
        if (child && typeof child === 'object' && child['@type'] && !typeOf(child)) {
          fail(route, 'nodo anidado con @type vacío');
        }
        all.push(child);
      });
    });
  }
  return { roots, all };
};
const visibleAmounts = (html) => {
  const body = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  return [...new Set([...body.matchAll(/\$\s?(\d[\d,]*(?:\.\d+)?)/g)]
    .map((match) => match[1].replace(/,/g, '').replace(/\.00$/, '')))];
};
const validateBreadcrumb = (route, node) => {
  const items = node.itemListElement;
  if (!Array.isArray(items) || !items.length) {
    fail(route, 'BreadcrumbList sin itemListElement');
    return;
  }
  items.forEach((item, index) => {
    if (!item || item.position !== index + 1) fail(route, `breadcrumb posición inválida en ${index + 1}`);
    if (!item.name || !item.item) fail(route, `breadcrumb incompleto en posición ${index + 1}`);
  });
  const last = items[items.length - 1];
  if (last?.item && normalizePath(last.item) !== normalizePath(route)) {
    fail(route, `breadcrumb no termina en la ruta: ${last.item}`);
  }
};
const checkPage = async (route, cache) => {
  let response;
  try {
    response = await fetch(BASE + route);
  } catch (error) {
    fail(route, `no se pudo descargar: ${error.message}`);
    return;
  }
  if (response.status !== 200) {
    fail(route, `HTTP ${response.status}`);
    return;
  }
  const html = await response.text();
  const canonical = /<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)/i.exec(html)?.[1];
  if (!canonical) fail(route, 'sin canonical');
  else if (normalizePath(canonical) !== normalizePath(route)) fail(route, `canonical no corresponde: ${canonical}`);

  const { roots, all } = jsonLd(html, route);
  const breadcrumbs = all.filter((node) => typeOf(node) === 'BreadcrumbList');
  if (!breadcrumbs.length) fail(route, 'sin BreadcrumbList');
  breadcrumbs.forEach((node) => validateBreadcrumb(route, node));

  const entities = all.filter(isBusiness);
  if (!entities.length) fail(route, 'sin entidad de negocio/organización');

  const rootIds = new Set();
  roots.forEach((node) => {
    if (node['@id']) {
      if (rootIds.has(node['@id'])) fail(route, `@id duplicado: ${node['@id']}`);
      rootIds.add(node['@id']);
    }
  });
  roots.forEach((node) => {
    const type = typeOf(node);
    if (type && (PAGE_TYPES.has(type) || isBusiness(node)) && !node['@id']) {
      fail(route, `@id ausente en ${type}`);
    }
  });
  all.filter((node) => typeOf(node) === 'Organization').forEach((node) => {
    if (!node['@id']) fail(route, '@id ausente en Organization');
  });

  roots.forEach((node) => {
    if (!PAGE_TYPES.has(typeOf(node))) return;
    for (const key of ['@id', 'url']) {
      if (!node[key]) continue;
      if (String(node[key]).includes('{{')) {
        fail(route, `${typeOf(node)}.${key} sin resolver: ${node[key]}`);
        continue;
      }
      const path = normalizePath(node[key]);
      if (path !== normalizePath(route)) fail(route, `${typeOf(node)}.${key} no corresponde: ${node[key]}`);
    }
  });
  // Las entidades de sitio (Organization/LocalBusiness/proveedor) pueden usar
  // la raíz o la home; los nodos de página deben usar exactamente su ruta.
  entities.forEach((node) => {
    for (const key of ['@id', 'url']) {
      if (!node[key] || String(node[key]).includes('{{')) continue;
      const path = normalizePath(node[key]);
      if (path !== '/' && path !== '/en/home' && path !== normalizePath(route)) {
        fail(route, `entidad ${typeOf(node)}.${key} fuera de ruta: ${node[key]}`);
      }
    }
  });

  const faqPages = all.filter((node) => typeOf(node) === 'FAQPage');
  if (faqPages.length > 1) fail(route, `${faqPages.length} FAQPage en una sola URL`);
  const visibleFaq = faqItems(html).filter((item) => item.q);
  if (visibleFaq.length && !faqPages.length) fail(route, 'FAQ visible sin FAQPage');
  const faqErrors = checkHtml(html);
  faqErrors.forEach((error) => fail(route, `FAQ: ${error}`));
  if (JSON.stringify(all).includes('|||DV|||')) fail(route, 'carrier |||DV||| dentro del schema');

  const schemaPrices = [];
  all.forEach((node) => {
    if (node['@type'] === 'Offer' && 'price' in node) schemaPrices.push(String(node.price));
    if (node['@type'] === 'PriceSpecification' && 'price' in node) schemaPrices.push(String(node.price));
  });
  schemaPrices.filter((price) => !ALLOWED_PRICES.has(price)).forEach((price) => fail(route, `precio de schema fuera de norma: $${price}`));
  visibleAmounts(html).filter((price) => !ALLOWED_PRICES.has(price)).forEach((price) => fail(route, `precio visible fuera de norma: $${price}`));

  const links = new Set();
  all.forEach((node) => {
    for (const key of ['@id', 'url', 'item']) {
      const value = node?.[key];
      if (typeof value !== 'string' || value.startsWith('mailto:') || value.startsWith('tel:')) continue;
      if (value.startsWith('/') || /^https?:\/\//i.test(value)) links.add(value);
    }
  });
  for (const link of [...links].sort()) {
    if (link.includes('{{')) {
      fail(route, `enlace de schema sin resolver: ${link}`);
      continue;
    }
    let url;
    try { url = new URL(link, BASE); } catch { fail(route, `enlace de schema inválido: ${link}`); continue; }
    if (url.hostname !== new URL(BASE).hostname && !url.hostname.endsWith('ilatekpr.com')) continue;
    const target = url.pathname.replace(/\/+$/, '') || '/';
    if (!cache.has(target)) {
      try {
        const linked = await fetch(BASE + target);
        cache.set(target, linked.status);
      } catch {
        cache.set(target, 0);
      }
    }
    const status = cache.get(target);
    if (status !== 200) fail(route, `enlace de schema no resuelve (${status}): ${link}`);
  }
};

const panel = await fetch(BASE + '/__preview/');
if (!panel.ok) {
  console.error(`✗ No se pudo abrir el panel en ${BASE}/__preview/ (${panel.status})`);
  process.exit(1);
}
const panelHtml = await panel.text();
const routes = [...new Set([...panelHtml.matchAll(/<td><a href="([^"]+)"/g)].map((match) => match[1]))].sort();
if (!routes.length) {
  console.error('✗ El panel no expone rutas de página');
  process.exit(1);
}

const cache = new Map();
for (const route of routes) await checkPage(route, cache);

const failedRoutes = new Set(failures.map((item) => item.route));
for (const failure of failures) console.error(`✗ ${failure.route}: ${failure.message}`);
console.log(`\nSchema global · ${routes.length} páginas · ${routes.length - failedRoutes.size}/${routes.length} correctas · ${failures.length} fallos`);
if (failures.length) {
  console.error('✗ NO VERIFICADO');
  process.exit(1);
}
console.log('✓ VERIFICADO');
