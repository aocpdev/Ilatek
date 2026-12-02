// Ilatek · enlaces de la sección de municipios.
//
// Regla del propietario: cada tarjeta de municipio debe apuntar al subdominio
// de ese pueblo + el slug canónico de la página actual:
//
//   /servicios        → https://<pueblo>.ilatekpr.com/servicios
//   /techos           → https://<pueblo>.ilatekpr.com/techos
//   / (Home)          → https://<pueblo>.ilatekpr.com/
//
// El subdominio del pueblo se deriva de la lista de los 78 municipios que ya
// vive en cada sección; el slug canónico se estampa en `data-service-slug`.
// El menú y los enlaces internos siguen usando `{{custom_values.website_url}}`
// (idéntico a `business__county_domain` en cada subcuenta), de modo que al
// cambiar de pueblo el menú permanece en ese subdominio.
//
// Uso:
//   node tools/apply-town-links.mjs --plan    imprime el plan, no escribe
//   node tools/apply-town-links.mjs          aplica sobre las fuentes
//   node tools/apply-town-links.mjs --check   audita; sale 1 si hay drift
//
// Después de aplicar: node tools/sync-artifacts.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const LOTE = path.join(ROOT, 'GHL-PUBLICAR/lote-sitio/por-pagina');
const CHECK = process.argv.includes('--check');
const PLAN = process.argv.includes('--plan') || (!CHECK && process.argv.includes('--dry-run'));
const SECTION_RE = /<section\b[^>]*\bid\s*=\s*(["'])ilatek-cobertura-dir\1[^>]*>/i;
const VAR_RE = /\bvar\s+serviceSlug\s*=\s*clean\(root\.getAttribute\((["'])data-service-slug\1\)\)\s*;/;
const VAR_LINE = "var serviceSlug=clean(root.getAttribute('data-service-slug'));";
const ANCHOR = "var website=ilBV.attr(root.getAttribute('data-website-url'))||ilBV.slot(3)||'https://ilatekpr.com';";
// El Home tiene su propia variante del mismo resolvedor (sin ILATEK_BRIDGE).
const ANCHOR2 = "var website=clean(root.getAttribute('data-website-url'))||'https://ilatekpr.com';";
const PLAIN_RE = /a\.href\s*=\s*'https:\/\/'\+slug\(name\)\+'\.ilatekpr\.com'\s*;/;
const FULL_RE = /a\.href\s*=\s*'https:\/\/'\+slug\(name\)\+'\.ilatekpr\.com'\+\(serviceSlug\?'\/'\+serviceSlug:''\)\s*;/;
const FULL_LINE = "a.href='https://'+slug(name)+'.ilatekpr.com'+(serviceSlug?'/'+serviceSlug:'');";

const cleanText = (s) => String(s || '').replace(/\r\n?/g, '\n');
const routeOf = (raw) => {
  const v = String(raw || '').trim();
  if (!v || v === '(raíz)' || v === '/') return '/';
  return '/' + v.replace(/^\/+/, '').replace(/\/+$/, '');
};

const rows = [];
for (const name of fs.readdirSync(LOTE).sort()) {
  const dir = path.join(LOTE, name);
  if (!fs.statSync(dir).isDirectory()) continue;
  const infoPath = path.join(dir, '1-PAGINA.txt');
  if (!fs.existsSync(infoPath)) continue;
  const info = fs.readFileSync(infoPath, 'utf8');
  const slugRaw = (/^Slug:\s*(.*)$/m.exec(info) || [])[1] || '';
  const rel = ((/^Origen en el repo:\s*(\S+)/m.exec(info) || [])[1] || '').replace(/\\/g, '/');
  rows.push({ name, route: routeOf(slugRaw), rel });
}

const bySource = new Map();
for (const row of rows) {
  if (!row.rel) continue;
  if (!bySource.has(row.rel)) bySource.set(row.rel, []);
  bySource.get(row.rel).push(row);
}
const conflicts = [...bySource.entries()].filter(([, list]) => new Set(list.map((x) => x.route)).size > 1);
if (conflicts.length) {
  console.error('Fuentes compartidas con slugs distintos; no se puede aplicar sin separar los artefactos:');
  for (const [file, list] of conflicts) console.error(`  ${file}: ${list.map((x) => x.name + '=' + x.route).join(', ')}`);
  process.exit(2);
}

const issues = [];
const skipped = [];
const updates = [];

for (const row of rows) {
  if (!row.rel) {
    issues.push(`${row.name}: 1-PAGINA.txt sin "Origen en el repo"`);
    continue;
  }
  const file = path.join(ROOT, row.rel);
  if (!fs.existsSync(file)) {
    issues.push(`${row.name}: fuente ausente (${row.rel})`);
    continue;
  }
  const source = fs.readFileSync(file, 'utf8');
  const section = SECTION_RE.exec(source);
  if (!section) {
    skipped.push(row);
    continue;
  }

  const oldTag = section[0];
  const desiredSlug = row.route === '/' ? '' : row.route.slice(1);
  let newTag = oldTag.replace(/\s+data-service-slug\s*=\s*(["'])[^"']*\1/i, '');
  if (desiredSlug) {
    newTag = newTag.replace(/(\bid\s*=\s*(["'])ilatek-cobertura-dir\2)/i, `$1 data-service-slug="${desiredSlug}"`);
  }
  const attrChanged = newTag !== oldTag;
  if (attrChanged) {
    if ((newTag.match(/data-service-slug=/gi) || []).length > 1) {
      issues.push(`${row.name}: la sección quedaría con más de un data-service-slug`);
      continue;
    }
  }

  let next = attrChanged ? source.replace(oldTag, newTag) : source;
  // Todo el trabajo ocurre después de la sección de cobertura: la página puede
  // tener otros scripts con "var website" o listas de enlaces que no son este.
  const secStart = next.search(SECTION_RE);
  const afterSection = secStart >= 0 ? next.slice(secStart) : '';
  const varWasPresent = VAR_RE.test(afterSection);
  if (!varWasPresent) {
    let anchor = '', anchorAt = -1;
    for (const candidate of [ANCHOR, ANCHOR2]) {
      const at = next.indexOf(candidate, secStart);
      if (at >= 0 && (anchorAt < 0 || at < anchorAt)) { anchor = candidate; anchorAt = at; }
    }
    if (!anchor) {
      issues.push(`${row.name}: no se encontró el ancla "var website" de la sección`);
      continue;
    }
    const eol = source.includes('\r\n') ? '\r\n    ' : '\n    ';
    next = next.slice(0, anchorAt + anchor.length) + eol + VAR_LINE + next.slice(anchorAt + anchor.length);
  }

  const linkRe = new RegExp(PLAIN_RE.source, 'g');
  linkRe.lastIndex = secStart;
  const linkMatch = linkRe.exec(next);
  const linkWasPlain = !!linkMatch;
  if (linkMatch) {
    next = next.slice(0, linkMatch.index) + FULL_LINE + next.slice(linkMatch.index + linkMatch[0].length);
  } else if (!new RegExp(FULL_RE.source).test(next.slice(secStart))) {
    issues.push(`${row.name}: no se encontró el generador de enlaces de municipios`);
    continue;
  }

  const changed = next !== source;
  if (changed) {
    updates.push({
      ...row,
      file,
      attr: attrChanged,
      varAdded: !varWasPresent,
      linkChanged: linkWasPlain,
      oldSlug: (/(?:^|\s)data-service-slug\s*=\s*(["'])([^"']*)\1/i.exec(oldTag) || [])[2] ?? '',
      newSlug: desiredSlug,
    });
    if (!CHECK && !PLAN) fs.writeFileSync(file, next);
  }
}

for (const row of updates) {
  const flags = [
    row.attr ? `slug ${row.oldSlug || '(ninguno)'} → ${row.newSlug || '(raíz)'}` : '',
    row.varAdded ? 'agrega serviceSlug' : '',
    row.linkChanged ? 'agrega slug al enlace' : '',
  ].filter(Boolean).join(' · ');
  console.log(`${CHECK ? 'DRIFT' : PLAN ? 'PLAN' : 'OK'}  ${row.name} ${row.route}  ${flags}`);
}
for (const row of skipped) console.log(`SKIP  ${row.name}  sin sección de municipios`);

console.log(JSON.stringify({
  modo: CHECK ? 'auditoría' : PLAN ? 'plan' : 'aplicación',
  artefactos: rows.length,
  conSeccion: rows.length - skipped.length,
  conSlug: (rows.length - skipped.length) - 1,
  homeRaiz: 1,
  sinSeccion: skipped.length,
  cambios: updates.length,
  problemas: issues.length,
}, null, 2));

if (issues.length) {
  console.error('  ' + issues.join('\n  '));
  process.exit(1);
}
if (CHECK && updates.length) process.exit(1);
